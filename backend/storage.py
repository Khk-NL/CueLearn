"""网页练习记录与会话存储，与本机匿名报表分开。"""

import hashlib
import json
import sqlite3
from contextlib import closing, contextmanager
from datetime import datetime, timezone
from pathlib import Path


class WebStorage:
    """按登录账号和固定任务版本保存事件。"""

    def __init__(self, path: Path):
        self.path = path

    @contextmanager
    def connect(self):
        """为单次操作开启事务连接。"""
        with closing(sqlite3.connect(self.path)) as db:
            db.row_factory = sqlite3.Row
            db.execute("PRAGMA foreign_keys = ON")
            with db:
                yield db

    def initialize(self):
        """只新增本服务的表，重复启动保留记录。"""
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self.connect() as db:
            db.executescript("""
                CREATE TABLE IF NOT EXISTS web_sessions (
                    digest TEXT PRIMARY KEY, owner TEXT NOT NULL, expires INTEGER NOT NULL
                );
                CREATE TABLE IF NOT EXISTS web_session_auth (
                    digest TEXT PRIMARY KEY REFERENCES web_sessions(digest) ON DELETE CASCADE,
                    account TEXT NOT NULL, token TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS web_events (
                    id INTEGER PRIMARY KEY,
                    owner TEXT NOT NULL,
                    lesson TEXT NOT NULL,
                    request_id TEXT NOT NULL,
                    kind TEXT NOT NULL,
                    input TEXT NOT NULL,
                    result TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    UNIQUE(owner, lesson, request_id)
                );
                CREATE INDEX IF NOT EXISTS web_events_owner_lesson
                    ON web_events(owner, lesson, id);
                CREATE TABLE IF NOT EXISTS web_media_items (
                    id INTEGER PRIMARY KEY,
                    owner TEXT NOT NULL,
                    kind TEXT NOT NULL CHECK(kind IN ('moment', 'word')),
                    media_key TEXT NOT NULL,
                    title TEXT NOT NULL,
                    start REAL NOT NULL,
                    end REAL NOT NULL,
                    english TEXT NOT NULL,
                    chinese TEXT NOT NULL,
                    word TEXT NOT NULL,
                    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE(owner, kind, media_key, start, end, word)
                );
                CREATE INDEX IF NOT EXISTS web_media_items_owner_kind
                    ON web_media_items(owner, kind, id DESC);
                CREATE TABLE IF NOT EXISTS web_media_reviews (
                    item_id INTEGER NOT NULL REFERENCES web_media_items(id) ON DELETE CASCADE,
                    request_id TEXT NOT NULL,
                    rating TEXT NOT NULL CHECK(rating IN ('forgot', 'unsure', 'remembered')),
                    reviewed_at TEXT NOT NULL,
                    PRIMARY KEY(item_id, request_id)
                );
                CREATE TABLE IF NOT EXISTS web_notebooks (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    owner TEXT NOT NULL,
                    title TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS web_notebooks_owner ON web_notebooks(owner, id);
                CREATE TABLE IF NOT EXISTS web_notebook_sources (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    notebook INTEGER NOT NULL REFERENCES web_notebooks(id) ON DELETE CASCADE,
                    media_key TEXT NOT NULL,
                    title TEXT NOT NULL,
                    lines TEXT NOT NULL,
                    UNIQUE(notebook, media_key)
                );
                CREATE TABLE IF NOT EXISTS web_notebook_entries (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    notebook INTEGER NOT NULL REFERENCES web_notebooks(id) ON DELETE CASCADE,
                    kind TEXT NOT NULL CHECK(kind IN ('note', 'summary', 'question', 'quiz')),
                    payload TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS web_notebook_entries_by_book ON web_notebook_entries(notebook, id);
            """)

    @staticmethod
    def digest(token: str) -> str:
        """数据库仅保存会话令牌的散列。"""
        return hashlib.sha256(token.encode()).hexdigest()

    def create_session(self, token: str, owner: str, now: int, expires: int,
                       auth: tuple[str, str] | None = None):
        """登记新会话，同时删除已过期会话。"""
        with self.connect() as db:
            db.execute("DELETE FROM web_sessions WHERE expires <= ?", (now,))
            db.execute("INSERT INTO web_sessions VALUES (?, ?, ?)", (self.digest(token), owner, expires))
            if auth:
                db.execute("INSERT INTO web_session_auth VALUES (?, ?, ?)", (self.digest(token), *auth))

    def session_owner(self, token: str, now: int) -> str | None:
        """从有效会话解析账号。"""
        with self.connect() as db:
            row = db.execute("SELECT owner FROM web_sessions WHERE digest = ? AND expires > ?",
                             (self.digest(token), now)).fetchone()
        return row["owner"] if row else None

    def close_session(self, token: str):
        """撤销当前浏览器会话。"""
        with self.connect() as db:
            db.execute("DELETE FROM web_sessions WHERE digest = ?", (self.digest(token),))

    def close_account_sessions(self, owner: str):
        """在密码重置后撤销账号的所有网页会话。"""
        with self.connect() as db:
            db.execute("DELETE FROM web_sessions WHERE owner = ?", (owner,))

    @staticmethod
    def events(db, owner: str, lesson: str) -> list[dict]:
        """读取本人当前任务的持久化事件。"""
        rows = db.execute("SELECT kind, result, created_at FROM web_events WHERE owner = ? AND lesson = ? ORDER BY id",
                          (owner, lesson)).fetchall()
        return [{"kind": row["kind"], "at": row["created_at"], "order": order,
                 **json.loads(row["result"])} for order, row in enumerate(rows)]

    @staticmethod
    def append(db, owner: str, lesson: str, request_id: str, kind: str, payload: str, result: dict):
        """在已有事务中保存一条已验证的学习事件。"""
        now = datetime.now(timezone.utc).isoformat(timespec="seconds")
        db.execute(
            "INSERT INTO web_events(owner, lesson, request_id, kind, input, result, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (owner, lesson, request_id, kind, payload, json.dumps(result, ensure_ascii=False), now),
        )
