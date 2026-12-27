# 用一个独立 Python 任务试跑 Skill

本例来自 PR #7 之后的一次独立试跑。主助手只提供 Skill、两行起始代码和筛选需求，另一个助手在隔离目录完成实现、测试和 PR 草稿，主助手再复跑用例。这里只验证两名助手之间的交接，人工验收和 GitHub 合并由项目负责人另行决定。

## 起始代码和需求

```python
def visible(items):
    return [item for item in items if item["active"]]
```

缺少 active 的任务默认显示，显式 False 的任务隐藏，输出保持输入顺序。原实现遇到缺少字段的任务会抛出 KeyError。修改后见 [tasks.py](tasks.py)。

## 复跑

从仓库根目录执行。示例和检查器只依赖 Python 3 标准库。

```sh
python -B -m unittest discover -s docs/workflow-demo -p test_tasks.py -v
python .agents/skills/ai-engineering-workflow/scripts/check.py docs/workflow-demo/contract.json docs/workflow-demo/results.json
python .agents/skills/ai-engineering-workflow/tests/test_check.py -v
```

第一条实际运行[业务断言](test_tasks.py)。第二条比较[需求契约](contract.json)和[本次记录](results.json)，只校验记录。第三条独立检查工具能否识别失败、缺项、重复编号及缺少复核人的情况。

| 编号 | 可观察结果 | 修改前 | 修改后 |
| --- | --- | --- | --- |
| A1 | 缺省 active 的甲保留 | KeyError | 通过 |
| A2 | 显式 False 的甲隐藏 | 通过 | 通过 |
| A3 | 混合输入后依次返回丙、甲 | KeyError | 通过 |

## 复用时的边界

用新任务的真实证据替换样例记录。可复制[待验证样例](../../.agents/skills/ai-engineering-workflow/assets/results.json)配合[示例契约](../../.agents/skills/ai-engineering-workflow/assets/contract.json)演示退出码 1。检查器只验证记录字段和编号，实际行为由测试和人工操作证明。
