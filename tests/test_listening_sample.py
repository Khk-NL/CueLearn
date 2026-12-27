"""保证默认精听短课能在没有翻译服务时完成反馈。"""

from backend.lesson import LESSON, public_lesson


def test_default_listening_sample_has_bilingual_cues():
    """网页收到的每句原声都应有对应的中文译文，重练无需外部密钥。"""
    cues = public_lesson(LESSON)["cues"]
    assert cues
    for cue in cues:
        assert cue["text"].strip()
        assert cue.get("translation", "").strip(), cue["id"]
