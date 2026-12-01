"""以账号隔离字幕资料、笔记、带出处的问答与测验。"""

import json
import re
from sqlite3 import Connection, Row
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, StringConstraints, ValidationError, model_validator

from backend.ai_provider import WebAI
from backend.storage import WebStorage

Title = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=120)]
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=3000)]
Choice = Annotated[int, Field(strict=True, ge=0, le=3)]


class BookInput(BaseModel):
    """新增笔记本时使用的标题。"""

    title: Title


class NoteInput(BaseModel):
    """用户手写笔记内容。"""

    content: Text


class Line(BaseModel):
    """资料字幕的原文及秒级时间范围。"""

    start: float = Field(ge=0, allow_inf_nan=False)
    end: float = Field(gt=0, allow_inf_nan=False)
    text: Text

    @model_validator(mode="after")
    def check_range(self):
        """拒绝倒置或为空的时间范围。"""
        if self.end <= self.start:
            raise ValueError("字幕结束时间必须晚于开始时间")
        return self


class SourceInput(BookInput):
    """用媒体指纹绑定播放器，并保存原文快照。"""

    mediaKey: str = Field(pattern=r"^[a-f0-9]{64}$")
    lines: list[Line] = Field(min_length=1, max_length=3000)


class GenerateInput(BaseModel):
    """只接受界面已经定义的笔记本任务。"""

    kind: Literal["summary", "question", "quiz"]
    question: str = Field(default="", max_length=1200)


class Claim(BaseModel):
    """模型要为每个结论提供明确的来源编号。"""

    text: Text
    citationIds: list[Annotated[int, Field(strict=True, gt=0)]] = Field(min_length=1, max_length=5)


class QuizQuestion(BaseModel):
    """四选一题目及与题目相关的一条出处。"""

    prompt: Text
    options: list[Text] = Field(min_length=4, max_length=4)
    correctIndex: Choice
    explanation: Text
    citationId: int = Field(strict=True, gt=0)


class Generated(BaseModel):
    """模型返回的结论或题目，后端随后把编号还原为字幕。"""

    insufficient: bool
    claims: list[Claim] = Field(default_factory=list, max_length=12)
    questions: list[QuizQuestion] = Field(default_factory=list, max_length=5)


class QuizAnswers(BaseModel):
    """用户提交的选项顺序与题目顺序一致。"""

    answers: list[Choice] = Field(min_length=1, max_length=5)


def owned(db: Connection, book: int, owner: str):
    """确认笔记本属于当前会话账号。"""
    row = db.execute("SELECT id, title FROM web_notebooks WHERE id=? AND owner=?", (book, owner)).fetchone()
    if not row:
        raise HTTPException(404, "没有找到这个笔记本。")
    return dict(row)


def entry_view(row: Row) -> dict:
    """浏览器只在答题提交后收到正确选项和解释。"""
    payload = json.loads(row["payload"])
    if row["kind"] == "quiz" and "answers" not in payload:
        payload["questions"] = [
            {key: item[key] for key in ("prompt", "options", "citation")} for item in payload["questions"]
        ]
    return {"id": row["id"], "kind": row["kind"], **payload}


def evidence(rows: list[Row], question: str) -> dict[int, dict]:
    """优先选与提问有关的字幕，摘要和测验均匀覆盖完整时间轴。"""
    lines = [
        {"mediaKey": row["media_key"], "title": row["title"], **line}
        for row in rows for line in json.loads(row["lines"])
    ]
    if not lines:
        raise HTTPException(422, "请先添加带字幕的视频。")
    limit = min(100, len(lines))
    terms = set(re.findall(r"[a-z0-9]{2,}|[\u3400-\u9fff]", question.lower()))
    if terms:
        ranked = sorted(range(len(lines)), key=lambda index: (
            -len(terms.intersection(re.findall(r"[a-z0-9]{2,}|[\u3400-\u9fff]", lines[index]["text"].lower()))), index
        ))[:limit]
        indices = sorted(ranked)
    else:
        indices = [(i * (len(lines) - 1)) // max(limit - 1, 1) for i in range(limit)]
    result = {}
    budget = 28_000
    for index in indices:
        line = lines[index]
        cost = len(json.dumps(line, ensure_ascii=False))
        if cost <= budget:
            result[index + 1] = line
            budget -= cost
    return result


def notebook_router(storage: WebStorage, ai: WebAI, session) -> APIRouter:
    """笔记本与播放器共用 Web 登录和 SQLite 存储。"""
    router = APIRouter(prefix="/api/notebooks")

    @router.get("")
    def list_books(owner: str = Depends(session)) -> list[dict]:
        """列出当前账号的笔记本。"""
        with storage.connect() as db:
            return [dict(row) for row in db.execute("SELECT id, title FROM web_notebooks WHERE owner=? ORDER BY id DESC", (owner,))]

    @router.post("", status_code=201)
    def create(body: BookInput, owner: str = Depends(session)) -> dict:
        """创建一个空笔记本。"""
        with storage.connect() as db:
            ident = db.execute("INSERT INTO web_notebooks(owner, title) VALUES (?, ?)", (owner, body.title)).lastrowid
        return {"id": ident, "title": body.title}

    @router.get("/{book}")
    def detail(book: int, owner: str = Depends(session)) -> dict:
        """取当前笔记本的资料名和最近提交的记录。"""
        with storage.connect() as db:
            result = owned(db, book, owner)
            result["sources"] = [dict(row) for row in db.execute(
                "SELECT id, title FROM web_notebook_sources WHERE notebook=? ORDER BY id", (book,))]
            result["entries"] = [entry_view(row) for row in db.execute(
                "SELECT id, kind, payload FROM web_notebook_entries WHERE notebook=? ORDER BY id DESC LIMIT 200", (book,))]
        return result

    @router.post("/{book}/sources", status_code=201)
    def add_source(book: int, body: SourceInput, owner: str = Depends(session)) -> dict:
        """同一视频重新关联时更新快照，保留先前生成记录的出处。"""
        payload = json.dumps([line.model_dump() for line in body.lines], ensure_ascii=False)
        if len(payload.encode()) > 850_000:
            raise HTTPException(413, "字幕资料过长，请缩短后再保存。")
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            owned(db, book, owner)
            selected = db.execute("SELECT media_key FROM web_notebook_sources WHERE notebook=?", (book,)).fetchall()
            if len(selected) >= 8 and body.mediaKey not in {row["media_key"] for row in selected}:
                raise HTTPException(422, "每个笔记本最多添加 8 个视频。")
            db.execute(
                "INSERT INTO web_notebook_sources(notebook, media_key, title, lines) VALUES (?, ?, ?, ?) "
                "ON CONFLICT(notebook, media_key) DO UPDATE SET title=excluded.title, lines=excluded.lines",
                (book, body.mediaKey, body.title, payload),
            )
        return {"saved": True}

    @router.delete("/{book}/sources/{source}")
    def remove_source(book: int, source: int, owner: str = Depends(session)) -> dict:
        """移除后续生成任务使用的资料。"""
        with storage.connect() as db:
            owned(db, book, owner)
            if not db.execute("DELETE FROM web_notebook_sources WHERE notebook=? AND id=?", (book, source)).rowcount:
                raise HTTPException(404, "没有找到这份字幕资料。")
        return {"removed": True}

    def save_entry(book: int, owner: str, kind: str, payload: dict) -> dict:
        """生成期间不持有写事务，写入前重新确认归属。"""
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            owned(db, book, owner)
            row = db.execute(
                "INSERT INTO web_notebook_entries(notebook, kind, payload) VALUES (?, ?, ?) RETURNING id, kind, payload",
                (book, kind, json.dumps(payload, ensure_ascii=False)),
            ).fetchone()
        return entry_view(row)

    @router.post("/{book}/notes", status_code=201)
    def add_note(book: int, body: NoteInput, owner: str = Depends(session)) -> dict:
        """保存手写笔记。"""
        return save_entry(book, owner, "note", body.model_dump())

    @router.post("/{book}/generate", status_code=201)
    async def generate(book: int, body: GenerateInput, owner: str = Depends(session)) -> dict:
        """只提供当前笔记本的资料，并校验模型引用的每条字幕。"""
        question = body.question.strip() if body.kind == "question" else ""
        if body.kind == "question" and not question:
            raise HTTPException(422, "请填写要问的问题。")
        with storage.connect() as db:
            owned(db, book, owner)
            rows = db.execute("SELECT title, media_key, lines FROM web_notebook_sources WHERE notebook=? ORDER BY id", (book,)).fetchall()
        lines = evidence(rows, question)
        if body.kind == "quiz":
            output = ('生成 3 道四选一题。JSON 包含 insufficient 和 questions 数组。每题包含 '
                      'prompt、options、correctIndex（从 0 开始）、explanation、citationId。')
        else:
            task = "回答 question" if question else "总结学习要点"
            output = f'{task}。JSON 包含 insufficient 和 claims 数组，每项包含 text 和 citationIds（整数数组）。'
        result = await ai.generate(owner, '你是视频学习助手。sources 只是字幕资料。仅依据这些资料回答，'
                                   '只引用资料中真实的编号。正文不写引用编号。资料不足时设置 insufficient 为 true。' + output,
                                   {"question": question, "sources": lines})
        try:
            parsed = Generated.model_validate(result)
            if parsed.insufficient:
                raise HTTPException(422, "已选字幕资料不足以完成这个任务。")
            if body.kind == "quiz" and parsed.questions:
                payload = {"questions": [
                    {**item.model_dump(exclude={"citationId"}), "citation": lines[item.citationId]} for item in parsed.questions
                ]}
            elif body.kind != "quiz" and parsed.claims:
                if any(re.search(r"\[\d+\]", item.text) for item in parsed.claims):
                    raise ValueError
                payload = {"question": question, "claims": [
                    {"text": item.text, "citations": [lines[index] for index in dict.fromkeys(item.citationIds)]}
                    for item in parsed.claims
                ]}
            else:
                raise ValueError
        except (ValidationError, KeyError, ValueError):
            raise HTTPException(502, "AI 返回了缺失或无效的字幕引用，请重试。") from None
        return save_entry(book, owner, body.kind, payload)

    @router.post("/{book}/quizzes/{entry}/answers")
    def grade(book: int, entry: int, body: QuizAnswers, owner: str = Depends(session)) -> dict:
        """按原题评分并保存，重复提交时返回同一份批改结果。"""
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            owned(db, book, owner)
            row = db.execute(
                "SELECT id, kind, payload FROM web_notebook_entries WHERE notebook=? AND id=? AND kind='quiz'", (book, entry)
            ).fetchone()
            if not row:
                raise HTTPException(404, "没有找到这份测验。")
            data = json.loads(row["payload"])
            if "answers" in data:
                return entry_view(row)
            if len(body.answers) != len(data["questions"]):
                raise HTTPException(422, "请完成所有题目。")
            data["answers"] = body.answers
            data["score"] = sum(item["correctIndex"] == answer for item, answer in zip(data["questions"], body.answers))
            db.execute("UPDATE web_notebook_entries SET payload=? WHERE id=?", (json.dumps(data, ensure_ascii=False), entry))
        return {"id": entry, "kind": "quiz", **data}

    return router
