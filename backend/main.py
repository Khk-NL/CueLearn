"""只公开面向登录学习者的网页接口。"""

import json
import hashlib
import os
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal
from urllib.error import HTTPError, URLError
from urllib.parse import urlsplit
from urllib.request import Request as HttpRequest, urlopen
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field

from backend.lesson import LESSON, QUESTIONS, public_question
from backend.storage import WebStorage

ROOT = Path(__file__).resolve().parents[1]
COOKIE = "cuelearn_w9"
SESSION_SECONDS = 8 * 60 * 60


class Login(BaseModel):
    """登录请求由 PocketBase 普通用户集合验证。"""

    identity: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=256)


class Event(BaseModel):
    """为一次用户操作提供稳定的重传标识。"""

    model_config = ConfigDict(extra="forbid")
    request_id: UUID


class SaveWord(Event):
    kind: Literal["save"]


class Review(Event):
    kind: Literal["review"]
    rating: Literal["forgot", "unsure", "remembered"]
    duration_ms: int = Field(strict=True, ge=0, le=3_600_000)


class Answer(Event):
    kind: Literal["answer"]
    question_id: str = Field(min_length=1, max_length=60)
    choice: int = Field(strict=True, ge=0, le=2)


class Source(Event):
    kind: Literal["source"]
    cue_id: str = Field(min_length=1, max_length=60)
    question_id: str | None = Field(default=None, max_length=60)


Action = Annotated[SaveWord | Review | Answer | Source, Field(discriminator="kind")]


def authenticate(base: str, login: Login) -> str:
    """登录普通 PocketBase 用户，只取账号标识并丢弃上游令牌。"""
    req = HttpRequest(
        base + "/api/collections/users/auth-with-password",
        method="POST",
        headers={"Content-Type": "application/json"},
        data=json.dumps(login.model_dump()).encode(),
    )
    try:
        with urlopen(req, timeout=5) as response:
            data = json.load(response)
        account = data["record"]["id"]
        if not isinstance(account, str) or not account:
            raise ValueError("Missing account identifier")
        return hashlib.sha256(f"{base}\0{account}".encode()).hexdigest()
    except HTTPError as exc:
        if exc.code in (400, 401, 403):
            raise HTTPException(401, "账号或密码不正确。") from exc
        raise HTTPException(502, "账号服务暂不可用。") from exc
    except (URLError, TimeoutError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(502, "账号服务暂不可用。") from exc


def lesson_state(events: list[dict]) -> dict:
    """从本人记录计算任务进度、下一题与建议。"""
    saved = any(e["kind"] == "save" for e in events)
    reviews = [e for e in events if e["kind"] == "review"]
    answers = [e for e in events if e["kind"] == "answer"]
    sources = [e for e in events if e["kind"] == "source"]
    first = answers[0] if answers else None
    can_retry = bool(first and not first["correct"] and any(
        e.get("questionId") == first["questionId"] for e in sources
    ))
    question = None
    if not first:
        question = public_question(0)
    elif can_retry and len(answers) == 1:
        question = public_question(1)
    if not reviews:
        next_step = "先听原句并完成一次词义回忆。"
    elif not first:
        next_step = "用一道测验检查自己是否选对了词义。"
    elif not first["correct"] and not can_retry:
        next_step = "从错题反馈回到字幕出处，再做一道新语境题。"
    elif question:
        next_step = "完成新语境题，看看换一句话还能否选对。"
    elif not sources:
        next_step = "打开字幕出处，核对这道题所依据的原句。"
    elif not answers[-1]["correct"] or reviews[-1]["rating"] != "remembered":
        next_step = "下次先关闭提示，再听原句回忆一次词义。"
    else:
        next_step = "试着用 context 写一个新句子。"
    return {"saved": saved, "reviews": reviews, "answers": answers, "sources": sources,
            "question": question, "nextStep": next_step}


def event_result(action: Action, state: dict) -> dict:
    """按已保存状态校验步骤并对当次题目判分。"""
    match action:
        case SaveWord():
            if state["saved"]:
                raise HTTPException(409, "这条语境已收藏，请刷新记录。")
            return {"word": LESSON["word"]}
        case Review():
            if not state["saved"]:
                raise HTTPException(409, "请先收藏本句。")
            return {"rating": action.rating, "durationMs": action.duration_ms}
        case Answer():
            question = state["question"]
            if not state["reviews"] or not question or action.question_id != question["id"]:
                raise HTTPException(409, "这道题暂不可提交，请刷新任务。")
            definition = next(item for item in QUESTIONS if item["id"] == question["id"])
            return {"questionId": question["id"], "choice": action.choice,
                    "correct": action.choice == definition["correct"], "cueId": definition["cueId"],
                    "explanation": definition["explanations"][action.choice]}
        case Source():
            if not any(cue["id"] == action.cue_id for cue in LESSON["cues"]):
                raise HTTPException(422, "该出处不属于本任务。")
            if action.question_id and not any(
                answer["questionId"] == action.question_id and answer["cueId"] == action.cue_id
                for answer in state["answers"]
            ):
                raise HTTPException(409, "请先提交对应题目，再打开反馈中的出处。")
            return {"cueId": action.cue_id, "questionId": action.question_id}


def create_app(
    db_path: Path | None = None, *, pocketbase_url: str | None = None,
    static_dir: Path | None = None, secure_cookie: bool | None = None,
) -> FastAPI:
    """装配可独立启动的 Web 服务，便于临时库验收。"""
    storage = WebStorage(db_path or Path(os.environ.get("CUELEARN_WEB_DB", ROOT / ".local" / "web" / "learn.db")))
    pb = (pocketbase_url or os.environ.get("CUELEARN_POCKETBASE_URL", "http://127.0.0.1:8090")).rstrip("/")
    secure = secure_cookie if secure_cookie is not None else os.environ.get("CUELEARN_WEB_SECURE_COOKIE") == "1"
    origin = urlsplit(pb)
    if (origin.scheme != "https" and (origin.scheme != "http" or origin.hostname not in ("127.0.0.1", "localhost", "::1"))
            or not origin.hostname or origin.username or origin.password or origin.path or origin.query or origin.fragment):
        raise ValueError("CUELEARN_POCKETBASE_URL 必须是本机 HTTP 或 HTTPS 服务来源。")

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        storage.initialize()
        yield

    api = FastAPI(title="CueLearn Web", lifespan=lifespan)

    @api.exception_handler(RequestValidationError)
    async def validation_error(_request: Request, _error: RequestValidationError):
        return JSONResponse({"detail": "请检查输入内容后再试。"}, status_code=422)

    def session(request: Request) -> str:
        token = request.cookies.get(COOKIE, "")
        owner = storage.session_owner(token, int(time.time())) if token else None
        if not owner:
            raise HTTPException(401, "请先登录。")
        return owner

    @api.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @api.post("/api/session")
    def sign_in(login: Login, request: Request, response: Response) -> dict[str, bool]:
        owner = authenticate(pb, login)
        if old_token := request.cookies.get(COOKIE):
            storage.close_session(old_token)
        now = int(time.time())
        token = secrets.token_urlsafe(32)
        storage.create_session(token, owner, now, now + SESSION_SECONDS)
        response.set_cookie(COOKIE, token, httponly=True, secure=secure, samesite="strict",
                            max_age=SESSION_SECONDS, path="/api")
        return {"signedIn": True}

    @api.delete("/api/session")
    def sign_out(request: Request, response: Response) -> dict[str, bool]:
        if token := request.cookies.get(COOKIE):
            storage.close_session(token)
        response.delete_cookie(COOKIE, path="/api", secure=secure, httponly=True, samesite="strict")
        return {"signedIn": False}

    @api.get("/api/task")
    def task(owner: Annotated[str, Depends(session)]) -> dict:
        with storage.connect() as db:
            return {"lesson": LESSON, "state": lesson_state(storage.events(db, owner, LESSON["id"]))}

    @api.post("/api/task/events")
    def record(action: Action, owner: Annotated[str, Depends(session)]) -> dict:
        payload = action.model_dump_json()
        key = str(action.request_id)
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            previous = db.execute(
                "SELECT input FROM web_events WHERE owner = ? AND lesson = ? AND request_id = ?",
                (owner, LESSON["id"], key),
            ).fetchone()
            events = storage.events(db, owner, LESSON["id"])
            if previous:
                if previous["input"] != payload:
                    raise HTTPException(409, "该提交编号已用于另一项操作。")
                return lesson_state(events)
            result = event_result(action, lesson_state(events))
            storage.append(db, owner, LESSON["id"], key, action.kind, payload, result)
            return lesson_state(storage.events(db, owner, LESSON["id"]))

    public = static_dir or ROOT / "frontend" / "dist"
    if public.is_dir():
        api.mount("/", StaticFiles(directory=public, html=True), name="cuelearn")
    return api


app = create_app()
