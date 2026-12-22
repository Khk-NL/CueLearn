"""网页与部署方配置的 AI 服务之间的请求边界。"""

import asyncio
import json
import os
from contextlib import contextmanager
from dataclasses import dataclass
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException


@dataclass(frozen=True, repr=False)
class Model:
    """服务器专用的模型连接参数。"""

    base: str
    key: str
    name: str


class WebAI:
    """服务端保管凭据，并限制单个账号同时发起的模型调用。"""

    def __init__(self):
        """读取部署配置，让聊天和转录可以分别启用。"""
        self.chat = self._model("CUELEARN_AI_CHAT_MODEL")
        prefix = "CUELEARN_AI_CORRECT_"
        if any(os.getenv(prefix + k, "").strip() for k in ("MODEL", "BASE_URL", "API_KEY")):
            if not all(os.getenv(prefix + k, "").strip() for k in ("MODEL", "BASE_URL", "API_KEY")):
                raise ValueError("请完整填写纠错服务的模型、地址和密钥。")
            self.correction = self._model(prefix + "MODEL", prefix)
        else:
            self.correction = self.chat if self.chat and "deepseek" in self.chat.name.lower() else None
        self.speech = self._model("CUELEARN_AI_TRANSCRIBE_MODEL", "CUELEARN_AI_TRANSCRIBE_")
        self.speech_format = os.getenv("CUELEARN_AI_TRANSCRIBE_FORMAT", "verbose_json")
        if self.speech and self.speech_format not in ("verbose_json", "diarized_json"):
            raise ValueError("CUELEARN_AI_TRANSCRIBE_FORMAT 须为 verbose_json 或 diarized_json")
        self.active: set[str] = set()

    @staticmethod
    def _model(model_variable: str, override: str = "") -> Model | None:
        """只允许部署方配置 HTTPS 来源或本机测试地址。"""
        name = os.getenv(model_variable, "").strip()
        if not name:
            return None
        shared_base = os.getenv("CUELEARN_AI_BASE_URL", "").strip().rstrip("/")
        shared_key = os.getenv("CUELEARN_AI_API_KEY", "").strip()
        base = (os.getenv(override + "BASE_URL", "").strip().rstrip("/") if override else "") or shared_base
        key = (os.getenv(override + "API_KEY", "").strip() if override else "") or shared_key
        if shared_base and urlsplit(base).netloc.lower() != urlsplit(shared_base).netloc.lower() and key == shared_key:
            raise ValueError(f"{model_variable} 使用独立服务，请配置专用密钥，避免跨站发送聊天密钥。")
        host = urlsplit(base)
        if not key.strip() or not host.hostname or host.username or host.password or host.query or host.fragment or (
            host.scheme != "https" and not (host.scheme == "http" and host.hostname in ("localhost", "127.0.0.1", "::1"))
        ):
            raise ValueError(f"{model_variable} 已配置，需要有效的 API 地址和密钥")
        return Model(base, key.strip(), name)

    @contextmanager
    def _slot(self, owner: str):
        """在同一服务进程内为账号占用和释放请求名额。"""
        if owner in self.active or len(self.active) >= 4:
            raise HTTPException(429, "已有 AI 请求在处理，请稍后重试。")
        self.active.add(owner)
        try:
            yield
        finally:
            self.active.remove(owner)

    async def _post(self, owner: str, model: Model, route: str, **body) -> dict:
        """限制响应大小及总耗时，并把外部错误转换成网页提示。"""
        try:
            with self._slot(owner):
                async with asyncio.timeout(53), httpx.AsyncClient(
                    timeout=httpx.Timeout(48, connect=8), trust_env=False,
                ) as client, client.stream(
                    "POST", model.base + route, headers={"Authorization": f"Bearer {model.key}"}, **body,
                ) as response:
                    response.raise_for_status()
                    data = bytearray()
                    async for chunk in response.aiter_bytes():
                        data.extend(chunk)
                        if len(data) > 2_000_000:
                            raise HTTPException(502, "AI 服务返回的数据过大。")
            result = json.loads(data)
            if not isinstance(result, dict):
                raise ValueError
            return result
        except httpx.HTTPStatusError as error:
            if error.response.status_code == 429:
                raise HTTPException(429, "模型服务额度或频率受限，请稍后重试。") from None
            raise HTTPException(502, f"AI 服务拒绝了请求（HTTP {error.response.status_code}）。") from None
        except (TimeoutError, httpx.TimeoutException):
            raise HTTPException(504, "AI 服务响应超时，请稍后重试。") from None
        except (httpx.HTTPError, ValueError):
            raise HTTPException(502, "无法读取 AI 服务返回的结果。") from None

    async def generate(self, owner: str, instruction: str, material: dict, *, model: Model | None = None) -> dict:
        """发送受控任务与分开的用户材料，要求提供 JSON 对象。"""
        model = model or self.chat
        if not model:
            raise HTTPException(503, "网页 AI 模型尚未配置。")
        data = await self._post(owner, model, "/chat/completions", json={
            "model": model.name,
            "messages": [
                {"role": "system", "content": instruction},
                {"role": "user", "content": json.dumps(material, ensure_ascii=False)},
            ],
            "response_format": {"type": "json_object"},
        })
        try:
            result = json.loads(data["choices"][0]["message"]["content"])
            if not isinstance(result, dict):
                raise ValueError
            return result
        except (KeyError, IndexError, TypeError, ValueError):
            raise HTTPException(502, "AI 未返回有效的 JSON 结果，请重试。") from None

    async def transcribe(self, owner: str, audio: bytes, language: str, audio_type: str = "audio/mpeg") -> dict:
        """向语音模型提交单段音频，请求带时间轴的结果。"""
        if not self.speech:
            raise HTTPException(503, "网页转录模型尚未配置。")
        fields = {"model": self.speech.name, "response_format": self.speech_format}
        if language != "auto":
            fields["language"] = language
        if self.speech_format == "diarized_json":
            fields["chunking_strategy"] = "auto"
        filename = "audio.wav" if audio_type == "audio/wav" else "audio.mp3"
        return await self._post(owner, self.speech, "/audio/transcriptions",
                                files={"file": (filename, audio, audio_type)}, data=fields)
