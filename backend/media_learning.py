"""从本地 ECDICT 查词，并按网页账号保存原句与片段。"""

import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, ConfigDict, Field, model_validator

from backend.storage import WebStorage

EntryKind = Literal["moment", "word"]
Word = Annotated[str, Field(max_length=80, pattern=r"^[a-z]+(?:['-][a-z]+)*$")]


class MediaEntry(BaseModel):
    """可定位的本机学习语境，只保存媒体指纹和必要的字幕片段。"""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    kind: EntryKind
    media_key: str = Field(pattern=r"^[0-9a-f]{64}$")
    title: str = Field(min_length=1, max_length=250)
    start: float = Field(ge=0, le=604800)
    end: float = Field(gt=0, le=604800)
    english: str = Field(max_length=4000)
    chinese: str = Field(max_length=4000)
    word: Word | None = None

    @model_validator(mode="after")
    def validate_context(self):
        """片段和词条都需有有效时间和非空字幕。"""
        if self.end <= self.start or not (self.english or self.chinese):
            raise ValueError("Invalid subtitle context")
        if (self.kind == "word") != bool(self.word):
            raise ValueError("Invalid word context")
        return self


class WordBatch(BaseModel):
    """播放器当前句子中的多个词只需一次查词请求。"""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    words: list[Word] = Field(min_length=1, max_length=64)


class VocabularyMerge(BaseModel):
    """手机端只提交单词，不上传原句或媒体路径。"""

    model_config = ConfigDict(extra="forbid")
    words: list[Word] = Field(max_length=5000)


class WordReview(BaseModel):
    """浏览器只提交评分和重试标识，复习时间由服务端记录。"""

    model_config = ConfigDict(extra="forbid")
    request_id: UUID
    rating: Literal["forgot", "unsure", "remembered"]


def media_router(storage: WebStorage, session, dictionary: Path) -> APIRouter:
    """注册网页播放工作台的学习接口，与课程固定任务共用登录。"""
    router = APIRouter(prefix="/api/media")
    fields = "id, kind, media_key, title, start, end, english, chinese, word, created_at"

    dictionary_uri = dictionary.resolve().as_uri() + "?mode=ro&immutable=1"

    @lru_cache(maxsize=1)
    def inflections() -> dict[str, str]:
        """按常用程度反查 ECDICT 的变形词。0、1 是原形和关系标记，不是变形。"""
        forms = {
            "were": "be", "gotten": "get", "learnt": "learn", "dreamt": "dream",
            "spelt": "spell", "burnt": "burn", "travelling": "travel", "travelled": "travel",
        }
        with closing(sqlite3.connect(dictionary_uri, uri=True)) as db:
            rows = db.execute(
                "SELECT word_key, exchange FROM entries WHERE exchange != '' "
                "ORDER BY coalesce(nullif(frq, 0), nullif(bnc, 0), 999999), word_key"
            )
            for base, exchange in rows:
                for pair in exchange.split("/"):
                    kind, _, form = pair.partition(":")
                    if kind in {"s", "p", "d", "i", "3", "r", "t"} and form:
                        forms.setdefault(form.lower(), base)
        return forms

    @router.get("/dictionary")
    def lookup(word: Annotated[str, Query(max_length=80, pattern=r"^[A-Za-z]+(?:['‘’-][A-Za-z]+)*$")],
               _owner: str = Depends(session)) -> dict:
        """优先保留独立释义，缺词时再查询属格或变形对应的词条。"""
        key = word.lower().replace("’", "'").replace("‘", "'")
        results = definitions([key])
        if key not in results:
            raise HTTPException(404, "内置词典没有收录这个词。")
        return results[key]

    @router.post("/dictionary/batch")
    def lookup_batch(body: WordBatch, _owner: str = Depends(session)) -> dict[str, dict]:
        """在一个 SQLite 连接中查询当前句子里的词和词形。"""
        return definitions(body.words)

    def definitions(words: list[str]) -> dict[str, dict]:
        query = "SELECT word, phonetic, translation FROM entries WHERE word_key = ?"
        try:
            with closing(sqlite3.connect(dictionary_uri, uri=True)) as db:
                results = {}
                for word in dict.fromkeys(item.lower().replace("’", "'").replace("‘", "'") for item in words):
                    row = db.execute(query, (word,)).fetchone()
                    if row is None and word.endswith("'s"):
                        base = word[:-2]
                        row = db.execute(query, (base,)).fetchone()
                    if row is None and (base := inflections().get(word.removesuffix("'s"))):
                        row = db.execute(query, (base,)).fetchone()
                    if row is not None:
                        results[word] = {"word": row[0], "phonetic": row[1], "meanings": row[2].splitlines()}
        except sqlite3.Error as exc:
            raise HTTPException(503, "内置词典暂不可用。") from exc
        return results

    @router.post("/vocabulary/merge")
    def merge_words(body: VocabularyMerge, owner: str = Depends(session)) -> dict:
        """按词做增量合并，没有视频来源的词不提供回放。"""
        incoming = set(body.words)
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            existing = {row[0] for row in db.execute(
                "SELECT DISTINCT word FROM web_media_items WHERE owner=? AND kind='word'", (owner,),
            )}
            added = incoming - existing
            db.executemany(
                "INSERT INTO web_media_items(owner,kind,media_key,title,start,end,english,chinese,word) "
                "VALUES (?,'word','android','安卓词本',0,0,'','',?)",
                [(owner, word) for word in sorted(added)],
            )
        outgoing = sorted(existing - incoming)
        entries = definitions(outgoing) if outgoing else {}
        return {"added": len(added), "missing": [
            {"word": word, "meaning": "；".join(entries.get(word, {}).get("meanings", []))[:250]}
            for word in outgoing
        ]}

    @router.get("/items")
    def list_items(kind: EntryKind, owner: str = Depends(session), before: int | None = Query(None, gt=0)) -> dict:
        """返回本账号最近保存的条目，支持按主键向前分页。"""
        with storage.connect() as db:
            cursor = db.execute(
                f"SELECT {fields} FROM web_media_items WHERE owner = ? AND kind = ? AND (? IS NULL OR id < ?) "
                "ORDER BY id DESC LIMIT 101", (owner, kind, before, before),
            )
            rows = cursor.fetchall()
            items = [dict(row) for row in rows[:100]]
            if kind == "word" and items:
                indices = {item["id"]: item for item in items}
                for item in items:
                    item["reviews"] = []
                placeholders = ", ".join("?" for _ in indices)
                reviews = db.execute(
                    f"SELECT item_id, rating, reviewed_at FROM web_media_reviews WHERE item_id IN ({placeholders}) "
                    "ORDER BY reviewed_at", tuple(indices),
                )
                for review in reviews:
                    indices[review["item_id"]]["reviews"].append({
                        "rating": review["rating"], "reviewedAt": review["reviewed_at"],
                    })
        return {"items": items, "next": rows[99]["id"] if len(rows) > 100 else None}

    @router.post("/items", status_code=201)
    def save_item(item: MediaEntry, owner: str = Depends(session)) -> dict:
        """重复收藏同一句同一个词时返回原有条目。"""
        key = (owner, item.kind, item.media_key, item.start, item.end, item.word or "")
        with storage.connect() as db:
            db.execute(
                "INSERT INTO web_media_items(owner, kind, media_key, start, end, word, title, english, chinese) "
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(owner, kind, media_key, start, end, word) DO NOTHING",
                (*key, item.title, item.english, item.chinese),
            )
            row = db.execute(
                f"SELECT {fields} FROM web_media_items WHERE owner=? AND kind=? AND media_key=? AND start=? AND end=? AND word=?",
                key,
            ).fetchone()
        return dict(row)

    @router.delete("/items/{item_id}")
    def delete_item(item_id: int, owner: str = Depends(session)) -> dict[str, bool]:
        """按账号和条目 ID 一起删除，避免越权访问。"""
        with storage.connect() as db:
            removed = db.execute("DELETE FROM web_media_items WHERE id = ? AND owner = ?", (item_id, owner)).rowcount > 0
        return {"removed": removed}

    @router.post("/items/{item_id}/reviews", status_code=201)
    def add_review(item_id: int, answer: WordReview, owner: str = Depends(session)) -> dict[str, str]:
        """为本账号的生词添加作答事件，允许网络重试。"""
        now = datetime.now(timezone.utc).isoformat(timespec="milliseconds")
        request_id = str(answer.request_id)
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            item = db.execute("SELECT id FROM web_media_items WHERE id = ? AND owner = ? AND kind = 'word'",
                              (item_id, owner)).fetchone()
            if item is None:
                raise HTTPException(404, "这个生词条目不存在。")
            db.execute(
                "INSERT INTO web_media_reviews VALUES (?, ?, ?, ?) ON CONFLICT(item_id, request_id) DO NOTHING",
                (item_id, request_id, answer.rating, now),
            )
            review = db.execute("SELECT rating, reviewed_at FROM web_media_reviews WHERE item_id = ? AND request_id = ?",
                                (item_id, request_id)).fetchone()
            if review["rating"] != answer.rating:
                raise HTTPException(409, "这个复习编号已用于另一项评分。")
        return {"rating": review["rating"], "reviewedAt": review["reviewed_at"]}

    return router
