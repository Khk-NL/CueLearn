"""只公开面向登录学习者的网页接口。"""

import hmac
import os
import secrets
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.datastructures import Headers
from starlette.types import Scope
from pydantic import BaseModel, ConfigDict, Field

from backend.accounts import (
    Accounts, Confirmation, Credentials, MailAddress, PasswordReset, Registration,
    account_key, check_password, reset_account,
)
from backend.ai_provider import WebAI
from backend.lesson import LESSON, QUESTIONS, SAMPLES, lesson_media, public_lesson, public_question
from backend.media_learning import media_router
from backend.notebooks import notebook_router
from backend.samples import sample_router
from backend.lesson_events import publish_event
from backend.storage import WebStorage
from backend.subtitle_ai import subtitle_ai_router

ROOT = Path(__file__).resolve().parents[1]
COOKIE = "cuelearn_w9"
SESSION_SECONDS = 8 * 60 * 60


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


def lesson_state(events: list[dict], lesson: dict | None = None) -> dict:
    """从本人记录计算任务进度、下一题与建议。"""
    lesson = lesson or LESSON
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
        question = public_question(0, lesson)
    elif can_retry and len(answers) == 1:
        question = public_question(1, lesson)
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
        next_step = "试着用 " + lesson["word"] + " 写一个新句子。"
    return {"saved": saved, "reviews": reviews, "answers": answers, "sources": sources,
            "question": question, "nextStep": next_step}


def event_result(action: Action, state: dict, lesson: dict | None = None) -> dict:
    """按已保存状态校验步骤并对当次题目判分。"""
    lesson = lesson or LESSON
    match action:
        case SaveWord():
            if state["saved"]:
                raise HTTPException(409, "这条语境已收藏，请刷新记录。")
            return {"word": lesson["word"]}
        case Review():
            if not state["saved"]:
                raise HTTPException(409, "请先收藏本句。")
            return {"rating": action.rating, "durationMs": action.duration_ms}
        case Answer():
            question = state["question"]
            if not state["reviews"] or not question or action.question_id != question["id"]:
                raise HTTPException(409, "这道题暂不可提交，请刷新任务。")
            definition = next(item for item in lesson.get("questions", QUESTIONS) if item["id"] == question["id"])
            explanation = definition.get("explanations", [definition.get("explanation", "")]*3)[action.choice]
            return {"questionId": question["id"], "choice": action.choice,
                    "correct": action.choice == definition["correct"], "cueId": definition["cueId"],
                    "explanation": explanation}
        case Source():
            if not any(cue["id"] == action.cue_id for cue in lesson["cues"]):
                raise HTTPException(422, "该出处不属于本任务。")
            if action.question_id and not any(
                answer["questionId"] == action.question_id and answer["cueId"] == action.cue_id
                for answer in state["answers"]
            ):
                raise HTTPException(409, "请先提交对应题目，再打开反馈中的出处。")
            return {"cueId": action.cue_id, "questionId": action.question_id, "word": lesson["word"]}


class WebAssets(StaticFiles):
    """带版本号的资源长期缓存。部署时可用 gzip -k 预压缩处理引擎。"""

    async def get_response(self, path: str, scope: Scope) -> Response:
        headers = Headers(scope=scope)
        asset = Path(path).as_posix().startswith("assets/")
        wasm = asset and path.endswith(".wasm")
        compressed = False
        if wasm and "gzip" in [value.strip() for value in headers.get("accept-encoding", "").split(",")]:
            if (Path(self.directory) / (path + ".gz")).is_file():
                path += ".gz"
                compressed = True
        response = await super().get_response(path, scope)
        if asset and response.status_code in (200, 206, 304):
            response.headers["Cache-Control"] = "public, max-age=31536000, immutable"
        if wasm:
            response.headers["Vary"] = "Accept-Encoding"
        if compressed:
            response.headers["Content-Encoding"] = "gzip"
            response.headers["Content-Type"] = "application/wasm"
        return response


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
    accounts = Accounts(pb)
    publish = os.environ.get("CUELEARN_PB_EVENTS") == "1"
    invite = os.environ.get("CUELEARN_WEB_INVITE_CODE", "")
    if invite and not 16 <= len(invite) <= 200:
        raise ValueError("CUELEARN_WEB_INVITE_CODE 长度必须为 16 至 200 字符。")
    email_enabled = os.environ.get("CUELEARN_WEB_EMAIL") == "1"
    ai = WebAI()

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

    sample_routes = sample_router(SAMPLES)
    api.include_router(sample_routes)
    api.include_router(media_router(storage, session, ROOT / "resources" / "dictionary.sqlite"))
    api.include_router(subtitle_ai_router(ai, session))
    api.include_router(notebook_router(storage, ai, session))

    @api.get("/api/health")
    def health() -> dict[str, str]:
        return {"status": "ok"}

    @api.get("/api/account/options")
    def account_options() -> dict[str, bool]:
        """告知网页当前开放的账号操作。"""
        return {"registration": bool(invite), "email": email_enabled}

    @api.post("/api/account/register", status_code=201)
    def register(form: Registration) -> dict[str, bool]:
        """用邀请码创建普通账号，邮箱验证由 PocketBase 处理。"""
        if not invite:
            raise HTTPException(404, "此站点尚未开放注册。")
        if not hmac.compare_digest(form.invite.strip().encode(), invite.encode()):
            raise HTTPException(403, "邀请码不正确。")
        check_password(form.password, form.password_confirm)
        accounts.post("records", {
            "email": form.email, "password": form.password, "passwordConfirm": form.password_confirm,
        }, "无法注册。请确认邮箱可用，或使用已有账号登录。", status=422)
        return {"created": True}

    def accept_email_requests() -> None:
        """邮件服务配置完成后才接受邮件与令牌请求。"""
        if not email_enabled:
            raise HTTPException(404, "此站点尚未启用账号邮件。")

    @api.post("/api/account/mail/{kind}")
    def request_account_email(kind: Literal["verification", "password-reset"], form: MailAddress,
                              _enabled: Annotated[None, Depends(accept_email_requests)]) -> dict[str, bool]:
        """请求账号邮件，响应不透露邮箱是否处于可发送状态。"""
        accounts.post(f"request-{kind}", {"email": form.email}, "无法请求邮件，请检查邮箱后重试。")
        return {"accepted": True}

    @api.post("/api/account/verify")
    def confirm_email(form: Confirmation, _enabled: Annotated[None, Depends(accept_email_requests)]) -> dict[str, bool]:
        """让 PocketBase 校验邮箱验证令牌。"""
        accounts.post("confirm-verification", {"token": form.token}, "验证链接无效或已过期。")
        return {"verified": True}

    @api.post("/api/account/reset-password")
    def confirm_reset(form: PasswordReset, _enabled: Annotated[None, Depends(accept_email_requests)]) -> dict[str, bool]:
        """重置密码成功后撤销该账号的网页会话。"""
        check_password(form.password, form.password_confirm)
        account = reset_account(form.token)
        accounts.post("confirm-password-reset", {
            "token": form.token, "password": form.password, "passwordConfirm": form.password_confirm,
        }, "重置链接无效或已过期。")
        storage.close_account_sessions(account_key(pb, account))
        return {"reset": True}

    @api.post("/api/session")
    def sign_in(login: Credentials, request: Request, response: Response) -> dict[str, bool]:
        account, pb_token = accounts.authenticate(login, require_verified=email_enabled)
        owner = account_key(pb, account)
        if publish and not pb_token:
            raise HTTPException(502, "PocketBase 未返回学习记录所需的用户令牌。")
        if old_token := request.cookies.get(COOKIE):
            storage.close_session(old_token)
        now = int(time.time())
        token = secrets.token_urlsafe(32)
        storage.create_session(token, owner, now, now + SESSION_SECONDS,
                               (account, pb_token) if publish else None)
        response.set_cookie(COOKIE, token, httponly=True, secure=secure, samesite="strict",
                            max_age=SESSION_SECONDS, path="/api")
        return {"signedIn": True}

    @api.delete("/api/session")
    def sign_out(request: Request, response: Response) -> dict[str, bool]:
        if token := request.cookies.get(COOKIE):
            storage.close_session(token)
        response.delete_cookie(COOKIE, path="/api", secure=secure, httponly=True, samesite="strict")
        return {"signedIn": False}

    def requested_lesson(request: Request) -> dict:
        """只接受示例目录中的课程，历史或未知选择仍使用默认课程。"""
        sample_id = request.query_params.get("lesson", "").removeprefix("sample:")
        if sample_id == LESSON["id"]:
            return {**LESSON, "samples": lesson_media().get("samples", [])}
        selected = next((sample for sample in SAMPLES if sample["id"] == sample_id), None)
        if sample_id and selected is None:
            raise HTTPException(404, "没有这个样例。")
        return lesson_media(selected)

    @api.get("/api/task")
    def task(request: Request, owner: Annotated[str, Depends(session)]) -> dict:
        lesson = requested_lesson(request)
        with storage.connect() as db:
            return {"lesson": public_lesson(lesson), "state": lesson_state(storage.events(db, owner, lesson["id"]), lesson),
                    "browserProfile": owner}

    @api.post("/api/task/events")
    def record(action: Action, request: Request, owner: Annotated[str, Depends(session)]) -> dict:
        """启用同步时，只有账号所选任务的练习才进入该任务的判分与记录。"""
        lesson = requested_lesson(request)
        payload = action.model_dump_json()
        key = str(action.request_id)
        with storage.connect() as db:
            db.execute("BEGIN IMMEDIATE")
            previous = db.execute(
                "SELECT input FROM web_events WHERE owner = ? AND lesson = ? AND request_id = ?",
                (owner, lesson["id"], key),
            ).fetchone()
            events = storage.events(db, owner, lesson["id"])
            if previous:
                if previous["input"] != payload:
                    raise HTTPException(409, "该提交编号已用于另一项操作。")
                return lesson_state(events, lesson)
            result = event_result(action, lesson_state(events, lesson), lesson)
            storage.append(db, owner, lesson["id"], key, action.kind, payload, result)
            if publish:
                auth = db.execute("SELECT account, token FROM web_session_auth WHERE digest = ?",
                                  (storage.digest(request.cookies[COOKIE]),)).fetchone()
                if not auth:
                    raise HTTPException(401, "请重新登录以同步学习记录。")
                publish_event(pb, auth["token"], {
                    "owner": auth["account"], "lesson": lesson["id"], "request_id": key,
                    "kind": action.kind, "input": action.model_dump(mode="json"), "result": result,
                })
            return lesson_state(storage.events(db, owner, lesson["id"]), lesson)

    public = static_dir or ROOT / "frontend" / "dist"
    if public.is_dir():
        api.mount("/", WebAssets(directory=public, html=True), name="cuelearn")
    return api


app = create_app()
