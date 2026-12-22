"""内置离线样例库；公开展示字段独立于判分依据。"""

import json
import os
import sqlite3
import subprocess
import tempfile
from html import escape
from functools import lru_cache
from pathlib import Path
from urllib.parse import quote, unquote
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, Response
from backend.sample_archive import unpack_sample

def _public(sample: dict, selected: bool) -> dict:
    return {
        "id": sample["id"], "title": sample["title"],
        "video": "/api/samples/" + quote(sample["id"]) + "/media",
        "poster": "/api/samples/" + quote(sample["id"]) + "/poster",
        "captions": "/api/samples/" + quote(sample["id"]) + "/captions",
        "cues": [{key: cue[key] for key in ("id", "seconds", "end", "text")} for cue in sample["cues"]],
        "word": sample["word"], "hint": sample["hint"], "meaning": sample["meaning"],
        "questions": [{key: question[key] for key in ("id", "prompt", "options") if key in question} for question in sample["questions"]] if selected else [],
    }


@lru_cache(maxsize=2048)
def lemma(word: str) -> str:
    """复用已有 Wink，仅在词典查不到原词时给出候选，不改变原句或词条显示。"""
    import re
    # 复用客户端已经安装的 wink 规则，网页环境不额外引入运行时依赖。
    root = Path(__file__).resolve().parents[1]
    if not (root / "node_modules" / "wink-nlp" / "package.json").is_file():
        return word.lower()
    script = (
        "const nlp=require('wink-nlp')(require('wink-eng-lite-web-model'));"
        "const d=nlp.readDoc(process.argv[1]);"
        "process.stdout.write(JSON.stringify([...d.tokens().out(nlp.its.type)].map((kind,i)=>[kind,d.tokens().itemAt(i).out(nlp.its.lemma)])));"
    )
    try:
        result = subprocess.run(["node", "-e", script, word], check=True, cwd=root,
                                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, timeout=5)
        tokens = json.loads(result.stdout)
        lemmas = [item.strip() for kind, item in tokens if kind == "word" and item.strip().isalpha()]
    except (OSError, subprocess.SubprocessError, ValueError, KeyError):
        return word.lower()
    if not lemmas:
        return word.lower()
    if len(lemmas) == 2 and re.search(r"['’‘]s?$", word):
        lemmas.pop()
    return " ".join(lemmas) if len(lemmas) > 1 else lemmas[0]


def load_samples(directory: Path) -> list[dict]:
    catalog = directory / "catalog.json"
    if not catalog.is_file():
        return []
    result = []
    with sqlite3.connect((directory / "answers.sqlite").resolve().as_uri() + "?mode=ro", uri=True) as db:
        entries = json.loads(catalog.read_text(encoding="utf-8"))
        for entry in entries:
            media = directory / entry["id"]
            cues = []
            captions = (media / "captions.vtt").read_text(encoding="utf-8")
            for block in captions.split("\n\n"):
                rows = block.splitlines()
                at = next((i for i, row in enumerate(rows) if "-->" in row), -1)
                if at < 1:
                    continue
                start, end = rows[at].split(" --> ")
                def seconds(stamp: str) -> float:
                    h, m, s = stamp.split(":")
                    return round(int(h)*3600 + int(m)*60 + float(s), 3)
                text = " ".join(rows[at+1:])
                cues.append({"id": rows[at-1], "seconds": seconds(start), "end": seconds(end), "text": text})
            if not cues or any(cue["end"] <= cue["seconds"] for cue in cues):
                continue
            questions = []
            for prompt, options, correct, cue, explanation in db.execute("SELECT prompt, options, correct, cue, explanation FROM questions WHERE sample_id = ?", (entry["id"],)):
                index = cues.index(next(c for c in cues if c["id"] == cue))
                answers = json.loads(options)
                retry_cue = cues[index+1]
                replies = {i: (f'「{answer}」与这里的语境不符。' if i != correct else (f'正确。「{answer}」符合上下文。'))
                           for i, answer in enumerate(answers)}
                main_cue = next(c for c in cues if c["id"] == cue)
                question_id = f'query-{len(questions) + 1}'
                questions.append({"id": question_id + "-first", "prompt": prompt,
                                  "options": (answers if any(main_cue["text"] in answer for answer in answers) else [main_cue["text"] + "\n" + answer for answer in answers])
                                             if len(set(answers)) == len(answers) and len(answers) == 3 and 0 <= correct < len(answers) else [],
                                  "correct": correct, "cueId": cue, "explanations": [replies[i] for i in range(3)],
                                  "explanation": explanation or f'定位到字幕：{main_cue["text"]}', "retryCueId": retry_cue["id"]})
            if len(questions) < 1:
                continue
            retries = []
            for index, question in enumerate(questions):
                retry_cue = cues[cues.index(next(c for c in cues if c["id"] == question["retryCueId"])) + 1]
                retries.append({"id": question["id"].removesuffix("-first") + "-retry", "prompt": retry_cue["text"],
                                "options": question["options"], "correct": question["correct"], "cueId": retry_cue["id"],
                                "explanations": [f'对照字幕和原声：{retry_cue["text"]}'] * 3,
                                "answerNote": f'正确：{question["options"][question["correct"]]}\n{question["explanation"]}'})
            if entry.get("archive"):
                archive = Path(entry["archive"])
                archive = archive if archive.is_absolute() else directory / archive
                if not archive.is_file() or not entry.get("sha256"):
                    print(f"示例资源未随包提供：{entry['id']}，跳过。")
                    continue
            poster = Path(entry["poster"])
            result.append({**entry, "cues": cues, "questions": [*questions, *retries],
                           "poster_file": str(poster if poster.is_absolute() else directory / poster),
                           "media": str(directory / entry["media"]), "poster": str(directory / entry["poster"])})
    return result


def sample_router(directory: Path, samples: list[dict]) -> APIRouter:
    """公开内置字幕和封面；源视频只能通过声明的媒体路径读取。"""
    router = APIRouter(prefix="/api/samples")
    by_id = {sample["id"]: sample for sample in samples}
    cache = Path(os.environ.get("CUELEARN_SAMPLE_CACHE") or Path(tempfile.gettempdir()) / "cuelearn-samples").resolve()
    if any(sample.get("archive") for sample in samples):
        cache.mkdir(parents=True, exist_ok=True)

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
    def asset(sample_id: str, kind: str, request: Request):
        sample = by_id.get(sample_id)
        if sample is None:
            raise HTTPException(404, "没有这个示例。")
        if kind == "captions":
            return Response("\n\n".join(
                f"{cue['id']}\n{_stamp(cue['seconds'])} --> {_stamp(cue['end'])}\n{escape(cue['text'])}"
                for cue in sample["cues"]) + "\n", media_type="text/vtt; charset=utf-8")
        if kind == "poster" and sample.get("poster"):
            return FileResponse(sample["poster_file"])
        if kind not in {"media", "poster"}:
            raise HTTPException(404, "没有这个示例资源。")
        if kind == "media" and sample.get("archive"):
            try:
                if request.method == "HEAD":
                    return Response(media_type="video/mp4")
                return FileResponse(unpack_sample(directory, sample, kind, cache), media_type="video/mp4")
            except subprocess.TimeoutExpired as error:
                raise HTTPException(504, "示例视频解压超时，请稍后重试。") from error
            except (OSError, ValueError, subprocess.SubprocessError) as error:
                raise HTTPException(503, "示例视频解压失败，请检查解压工具是否可用或稍后重试。") from error
        return FileResponse(sample[kind])
    return router


def _stamp(seconds: float) -> str:
    ms = round(seconds * 1000)
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02}.{ms % 1000:03}"
