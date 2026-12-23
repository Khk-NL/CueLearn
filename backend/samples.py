"""内置离线样例库；公开展示字段独立于判分依据。"""

import json
from html import escape
from pathlib import Path
from urllib.parse import quote
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, Response

def _public(sample: dict, selected: bool) -> dict:
    return {
        "id": sample["id"], "title": sample["title"],
        "video": "/api/samples/" + quote(sample["id"]) + "/media",
        "poster": "/api/samples/" + quote(sample["id"]) + "/poster",
        "captions": "/api/samples/" + quote(sample["id"]) + "/captions",
        "cues": [{key: cue[key] for key in ("id", "seconds", "end", "text", "translation")} for cue in sample["cues"]],
        "word": sample["word"], "hint": sample["hint"], "meaning": sample["meaning"],
        "questions": [{key: question[key] for key in ("id", "prompt", "options") if key in question} for question in sample["questions"]] if selected else [],
    }


def load_samples(directory: Path) -> list[dict]:
    """本机提供音视频，仓库提供与片段对应的时间轴与测验。"""
    catalog = directory / "catalog.json"
    if not catalog.is_file():
        return []
    result = []
    for entry in json.loads(catalog.read_text(encoding="utf-8")):
        folder = directory / entry["id"]
        video = folder / "clip.mp4"
        poster = folder / "cover.jpg"
        if not video.is_file() or not poster.is_file():
            print(f"示例 {entry['id']} 尚未准备，请运行 scripts/prepare_web_samples.py。")
            continue
        cues = []
        captions = (folder / "captions.vtt").read_text(encoding="utf-8")
        for block in captions.split("\n\n"):
            if "-->" not in block:
                continue
            cue_id, timing, *lines = block.splitlines()
            start, end = timing.split(" --> ")
            cues.append({"id": cue_id, "seconds": _seconds(start), "end": _seconds(end), "text": " ".join(lines),
                         "translation": entry.get("translations", {}).get(cue_id, "")})
        ids = {cue["id"] for cue in cues}
        if not cues or any(cue["end"] <= cue["seconds"] for cue in cues) or any(
            q["cueId"] not in ids or len(set(q["options"])) != 3 or q["correct"] not in range(3)
            for q in entry["questions"]
        ):
            raise ValueError(f"请核对示例 {entry['id']} 的字幕和测验。")
        result.append({**entry, "cues": cues, "poster": str(poster), "media": str(video)})
    return result


def _seconds(stamp: str) -> float:
    """将课程 WebVTT 时间码转换为秒。"""
    hours, minutes, seconds = stamp.split(":")
    return int(hours) * 3600 + int(minutes) * 60 + float(seconds)


def sample_router(samples: list[dict]) -> APIRouter:
    """只公开已准备的示例和安全的题目字段。"""
    router = APIRouter(prefix="/api/samples")
    by_id = {sample["id"]: sample for sample in samples}

    @router.get("/catalog")
    def catalog() -> dict:
        return {"samples": [{**_public(sample, True), "samples": [_public(sample, True)]} for sample in samples]}

    @router.get("/tasks/{sample_id}")
    def task(sample_id: str) -> dict:
        sample = by_id.get(sample_id)
        if sample is None:
            raise HTTPException(404, "没有这个示例。")
        return {**_public(sample, True), "id": f"sample:{sample_id}", "samples": [_public(sample, True)]}

    @router.api_route("/{sample_id}/{kind}", methods=["GET", "HEAD"])
    def asset(sample_id: str, kind: str):
        sample = by_id.get(sample_id)
        if sample is None:
            raise HTTPException(404, "没有这个示例。")
        if kind == "captions":
            return Response("WEBVTT\n\n" + "\n\n".join(
                f"{cue['id']}\n{_stamp(cue['seconds'])} --> {_stamp(cue['end'])}\n{escape(cue['text'])}"
                for cue in sample["cues"]) + "\n", media_type="text/vtt; charset=utf-8")
        if kind not in {"media", "poster"}:
            raise HTTPException(404, "没有这个示例资源。")
        return FileResponse(sample[kind], headers={"Cache-Control": "public, max-age=3600"} if kind == "poster" else None)
    return router


def _stamp(seconds: float) -> str:
    ms = round(seconds * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}.{ms % 1000:03}"
