"""通过现有 pytest 入口验证 Skill 与独立示例。"""
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / ".agents/skills/ai-engineering-workflow"
DEMO = ROOT / "docs/workflow-demo"


def test_workflow_checker():
    """校验器必须识别证据缺失、重复和待验收状态。"""
    subprocess.run([sys.executable, SKILL / "tests/test_check.py"], check=True)


def test_workflow_example():
    """在独立目录实际运行示例，防止仅凭静态记录判定通过。"""
    subprocess.run([sys.executable, "-B", "-m", "unittest", "test_tasks"],
                   cwd=DEMO, check=True)


def test_workflow_records():
    """示例记录必须覆盖所列契约场景。"""
    subprocess.run([sys.executable, SKILL / "scripts/check.py",
                    DEMO / "contract.json", DEMO / "results.json"], check=True)
