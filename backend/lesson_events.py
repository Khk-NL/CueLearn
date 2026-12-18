"""将已校验的第一课事件追加到普通用户自己的 PocketBase 集合。"""

import json
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from fastapi import HTTPException


def publish_event(base: str, token: str, event: dict) -> None:
    """响应遗失后重试，只有同编号记录内容完全一致才视为已写入。"""
    endpoint = f"{base}/api/collections/web_lesson_events/records"
    headers = {"Authorization": token, "Content-Type": "application/json"}
    try:
        try:
            with urlopen(Request(endpoint, data=json.dumps(event).encode(), headers=headers), timeout=4) as response:
                record = json.load(response)
        except HTTPError as exc:
            if exc.code != 400:
                raise
            query = urlencode({"filter": f"""lesson="{event['lesson']}" && request_id="{event['request_id']}" """})
            with urlopen(Request(f"{endpoint}?{query}", headers=headers), timeout=4) as response:
                record = json.load(response)["items"][0]
        if not isinstance(record, dict) or any(record.get(key) != value for key, value in event.items()):
            raise HTTPException(409, "PocketBase 已保存的学习记录与当前操作不一致。")
    except (URLError, TimeoutError, ValueError, KeyError, TypeError, IndexError) as exc:
        if isinstance(exc, HTTPError) and exc.code in (401, 403):
            raise HTTPException(401, "请重新登录以同步学习记录。") from exc
        raise HTTPException(502, "学习记录同步失败，请检查 PocketBase 连接和集合配置后重试。") from exc
