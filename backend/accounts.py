"""通过 PocketBase 普通用户集合处理网页账号。"""

import base64
import binascii
import hashlib
import json
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class Credentials(BaseModel):
    """允许通过邮箱或 PocketBase 配置的账号标识登录。"""

    identity: str = Field(min_length=1, max_length=254)
    password: str = Field(min_length=1, max_length=256)


class MailAddress(BaseModel):
    """仅接收用于注册或账号邮件的地址。"""

    model_config = ConfigDict(extra="forbid")
    email: EmailStr = Field(max_length=254)


class Registration(MailAddress):
    """邀请码只用于网页注册，不转发给 PocketBase。"""

    invite: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=12, max_length=64)
    password_confirm: str = Field(min_length=12, max_length=64)


class Confirmation(BaseModel):
    """接收 PocketBase 生成的邮件操作令牌。"""

    model_config = ConfigDict(extra="forbid")
    token: str = Field(min_length=1, max_length=2048)


class PasswordReset(Confirmation):
    """通过邮件令牌设置新密码。"""

    password: str = Field(min_length=12, max_length=64)
    password_confirm: str = Field(min_length=12, max_length=64)


def account_key(base: str, account: str) -> str:
    """复用现有以 PocketBase 来源和账号 ID 隔离进度的键。"""
    return hashlib.sha256(f"{base}\0{account}".encode()).hexdigest()


def check_password(password: str, confirmation: str) -> None:
    """匹配确认值，并遵守 PocketBase 的 bcrypt 字节上限。"""
    if password != confirmation:
        raise HTTPException(422, "两次输入的密码不一致。")
    if len(password.encode()) > 72:
        raise HTTPException(422, "密码包含的字节数过多，请缩短后重试。")


def reset_account(token: str) -> str:
    """取出令牌中的账号标识，只在 PocketBase 验签成功后用于撤销会话。"""
    try:
        payload = token.split(".")[1]
        account = json.loads(base64.urlsafe_b64decode(payload + "=" * (-len(payload) % 4)))["id"]
        if not isinstance(account, str) or not account:
            raise ValueError
        return account
    except (IndexError, ValueError, KeyError, TypeError, binascii.Error) as exc:
        raise HTTPException(400, "重置链接无效或已过期。") from exc


class Accounts:
    """只对普通用户集合发出明确的业务请求。"""

    def __init__(self, base: str):
        self.base = base

    def post(self, operation: str, payload: dict[str, str], rejected: str, *, status: int = 400) -> dict:
        """转换上游状态，且不向浏览器返回任何认证令牌或上游报错正文。"""
        request = Request(
            f"{self.base}/api/collections/users/{operation}",
            method="POST", headers={"Content-Type": "application/json"},
            data=json.dumps(payload).encode(),
        )
        try:
            with urlopen(request, timeout=5) as response:
                data = {} if response.status == 204 else json.load(response)
                if not isinstance(data, dict):
                    raise ValueError
                return data
        except HTTPError as exc:
            if exc.code in (400, 401, 403):
                raise HTTPException(status, rejected) from exc
            if exc.code == 429:
                raise HTTPException(429, "尝试次数过多，请稍后再试。") from exc
            raise HTTPException(502, "账号服务暂不可用。") from exc
        except (URLError, TimeoutError, ValueError) as exc:
            raise HTTPException(502, "账号服务暂不可用。") from exc

    def authenticate(self, login: Credentials, *, require_verified: bool) -> tuple[str, str]:
        """验证密码后，返回服务端使用的普通账号和令牌。"""
        result = self.post("auth-with-password", {
            "identity": login.identity.strip(), "password": login.password,
        }, "账号或密码不正确。", status=401)
        record = result.get("record")
        account = record.get("id") if isinstance(record, dict) else None
        if not isinstance(account, str) or not account:
            raise HTTPException(502, "账号服务暂不可用。")
        if require_verified and not record.get("verified"):
            raise HTTPException(403, "请先验证邮箱。可以在登录页重新发送验证邮件。")
        return account, result.get("token", "")
