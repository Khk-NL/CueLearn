"""从本地 ECDICT 查词，并按网页账号保存原句与片段。"""

import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Annotated, Literal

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


def media_router(storage: WebStorage, session, dictionary: Path) -> APIRouter:
    """注册网页播放工作台的学习接口，与课程固定任务共用登录。"""
    router = APIRouter(prefix="/api/media")
    fields = "id, kind, media_key, title, start, end, english, chinese, word, created_at"

    @router.get("/dictionary")
    def lookup(word: Annotated[Word, Query()], _owner: str = Depends(session)) -> dict:
        """查询仓库随附的只读 ECDICT 词条。"""
        try:
            with closing(sqlite3.connect(dictionary.as_uri() + "?mode=ro&immutable=1", uri=True)) as db:
                row = db.execute("SELECT word, phonetic, translation FROM entries WHERE word_key = ?", (word,)).fetchone()
        except sqlite3.Error as exc:
            raise HTTPException(503, "内置词典暂不可用。") from exc
        if row is None:
            raise HTTPException(404, "内置词典没有收录这个词。")
        return {"word": row[0], "phonetic": row[1], "meanings": row[2].splitlines()}

    @router.get("/items")
    def list_items(kind: EntryKind, owner: str = Depends(session), before: int | None = Query(None, gt=0)) -> dict:
        """返回本账号最近保存的条目，支持按主键向前分页。"""
        with storage.connect() as db:
            cursor = db.execute(
                f"SELECT {fields} FROM web_media_items WHERE owner = ? AND kind = ? AND (? IS NULL OR id < ?) "
                "ORDER BY id DESC LIMIT 101", (owner, kind, before, before),
            )
            rows = cursor.fetchall()
        return {"items": [dict(row) for row in rows[:100]], "next": rows[99]["id"] if len(rows) > 100 else None}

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

    return router
