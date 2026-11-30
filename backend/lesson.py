"""随课程展示交付的一份固定题目快照。"""

LESSON = {
    "id": "context-v1",
    "title": "在句子里理解 context",
    "video": "/media/context.mp4",
    "poster": "/media/context.jpg",
    "captions": "/media/context.vtt",
    "cues": [
        {"id": "context", "seconds": 0, "end": 7, "text": "Words are easier to remember in context."},
        {"id": "contest", "seconds": 7, "end": 15, "text": "Context means the surrounding information. A contest is a competition."},
        {"id": "retry", "seconds": 15, "end": 23, "text": "The teacher gave us more context before we read the poem."},
    ],
    "word": "context",
    "hint": "想一想，单词周围有哪些信息能帮你记住它？",
    "meaning": "语境、上下文。句子周围的信息帮助你理解或记住一个词。",
}

QUESTIONS = (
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


def public_question(stage: int) -> dict:
    """作答前只返回题目和选项。"""
    question = QUESTIONS[stage]
    return {key: question[key] for key in ("id", "prompt", "options")}
