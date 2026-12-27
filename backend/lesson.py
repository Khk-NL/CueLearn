"""随课程展示交付的一份固定题目快照。"""

import os
from pathlib import Path
from backend.samples import load_samples

SAMPLES = load_samples(Path(os.environ.get("CUELEARN_SAMPLE_DIR", Path(__file__).resolve().parents[1] / "resources" / "samples")))
DEFAULT_SAMPLE = SAMPLES[0] if SAMPLES else None


def lesson_media(sample: dict | None = None) -> dict:
    """按请求固定选中的样例；浏览器只通过媒体、封面与字幕路由访问内容。"""
    selected = sample or DEFAULT_SAMPLE
    if selected is None:
        return LESSON
    return {
        **selected,
        "id": f"sample:{selected['id']}",
        "poster": f"/api/samples/{selected['id']}/poster",
        "video": f"/api/samples/{selected['id']}/media",
        "captions": f"/api/samples/{selected['id']}/captions",
        "samples": [{**item, "id": f"sample:{item['id']}", "poster": f"/api/samples/{item['id']}/poster",
                     "video": f"/api/samples/{item['id']}/media",
                     "captions": f"/api/samples/{item['id']}/captions"} for item in SAMPLES],
    }

LESSON = {
    "id": "context-v1",
    "title": "在句子里理解 context",
    "video": "/media/context.mp4",
    "poster": "/media/context.jpg",
    "captions": "/media/context.vtt",
    "cues": [
        {"id": "context", "seconds": 0, "end": 7, "text": "Words are easier to remember in context.",
         "translation": "把单词放进语境里，更容易记住。"},
        {"id": "contest", "seconds": 7, "end": 15, "text": "Context means the surrounding information. A contest is a competition.",
         "translation": "context 指的是上下文，contest 则是一场比赛。"},
        {"id": "retry", "seconds": 15, "end": 23, "text": "The teacher gave us more context before we read the poem.",
         "translation": "在我们读这首诗之前，老师补充了一些背景知识。"},
    ],
    "word": "context",
    "hint": "想一想，单词周围有哪些信息能帮你记住它？",
    "meaning": "语境、上下文。句子周围的信息帮助你理解或记住一个词。",
}

LEGACY_QUESTIONS = (
    {
        "id": "context-first-v1",
        "prompt": "Words are easier to remember in context. 这里的 context 是什么意思？",
        "options": ["一场比赛", "给出词义线索的上下文", "单词的拼写"],
        "correct": 1,
        "cueId": "contest",
        "explanations": [
            "表示比赛的是 contest。context 指词语周围帮助理解的信息。",
            "这里强调周围的信息能帮助我们理解并记住单词。",
            "拼写只说明字母如何排列。这里说的是理解词义所需的背景。",
        ],
    },
    {
        "id": "context-retry-v1",
        "prompt": "The teacher gave us more context before we read the poem. 老师提供了什么？",
        "options": ["一场诗歌比赛", "一份拼写表", "帮助理解这首诗的背景信息"],
        "correct": 2,
        "cueId": "retry",
        "explanations": [
            "句子中的 more context 指更多背景信息。比赛应使用 contest。",
            "句中没有谈到拼写。老师给的是读诗时需要的背景。",
            "这里的 context 帮助读者理解诗歌的内容与背景。",
        ],
    },
)
QUESTIONS = LEGACY_QUESTIONS


def public_question(stage: int, lesson: dict | None = None) -> dict:
    """作答前只返回当前课程题目的题干和选项。"""
    questions = (lesson or LESSON).get("questions", QUESTIONS)
    first = questions[0]
    retry_id = first["id"].removesuffix("-first") + "-retry"
    question = first if stage == 0 else next((item for item in questions if item["id"] == retry_id), questions[1])
    return {key: question[key] for key in ("id", "prompt", "options", "cueId")}


def public_lesson(lesson: dict) -> dict:
    """只发布播放器和练习页所需的字段，保留判分和本机路径在后端。"""
    keys = ("id", "title", "video", "poster", "captions", "cues", "word", "hint", "meaning")
    result = {key: lesson[key] for key in keys}
    if lesson.get("samples"):
        result["samples"] = [public_lesson(item) for item in lesson["samples"]]
    return result
