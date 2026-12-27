# AI 原生软件工程工作流设计与实践

**软件工程课程大作业 · 梁恩华**　[English](README.en.md) · [CueLearn 项目介绍](#从一句话开始) · [运行演示](#从源码演示)

| 课程任务 | 交付材料与核查入口 |
| :--- | :--- |
| **一、工作流设计（20%）** | [Skill 入口](.agents/skills/ai-engineering-workflow/SKILL.md) · [五阶段流程图](docs/readme/listening-workflow.svg) · [人机分工与决策点](#工作流设计) · [交互草图](prompt_contract.md#交互草图) |
| **二、工具链组合与环境配置（30%）** | [独立试跑](docs/workflow-demo/README.md) · [全局 AI 协作契约](prompt_contract.md) · [开发流程与工具](#开发流程与工具) · [任务清单](https://github.com/Khk-NL/CueLearn/pull/7) · [CI 配置](.github/workflows/web-checks.yml) |
| 三、微型项目实践（30%） | [需求记录 #8](https://github.com/Khk-NL/CueLearn/issues/8) · [9 个验收场景](prompt_contract.md#验收场景) · [源码](frontend/src/media/listening-retry.ts) · [11 次提交](https://github.com/Khk-NL/CueLearn/pull/7/commits) · [PR #7 与 AI 占比](https://github.com/Khk-NL/CueLearn/pull/7) · [测试](frontend/src/media/__tests__) · [PR #7 主干检查](https://github.com/Khk-NL/CueLearn/actions/runs/52149174016) |
| 四、反思与总结（20%） | [反思报告](docs/Reflection.md) · [早期测试结果](https://github.com/Khk-NL/CueLearn/actions/runs/52146159837) · [修复提交](https://github.com/Khk-NL/CueLearn/commit/8d7235b1273883eef45573980095433627764898) |

## 工作流设计

[课堂演示 PPT](docs/ai-workflow.pptx) · [协作分工](.agents/skills/ai-engineering-workflow/references/collaboration.md) · [最近的自动检查](https://github.com/Khk-NL/CueLearn/actions/workflows/web-checks.yml)

PR #7 先用 CueLearn 验证了开发流程。随后，我把其中可跨项目复用的步骤整理为仓库级 Skill，并用一项独立的 Python 任务检验交接效果。Skill 负责指导助手执行，验收脚本核对记录，GitHub Actions 运行测试，工程师决定合并。

### 调用和迁移

在 Codex 中打开仓库，输入以下提示。换项目时，将 [ai-engineering-workflow](.agents/skills/ai-engineering-workflow) 整个目录复制到目标仓库的 `.agents/skills/` 下，改用该项目的构建和测试命令。

```text
$ai-engineering-workflow 只读复核 docs/workflow-demo 的任务筛选规则。
按契约逐项运行测试，检查验收记录。列出证据和需要人工判断的事项。
```

单助手按顺序实现和复核。允许多助手协作时，主助手固定需求和文件范围，验证者独立复跑反例，主助手核对差异。试跑时，一名独立助手在隔离目录完成筛选任务，主助手复核产物并重跑测试。

### 在终端复跑

在仓库根目录执行，使用 Python 3 标准库。第一条运行实际业务测试，第二条核对验收记录，第三条检查脚本自身的错误处理。

```sh
python -B -m unittest discover -s docs/workflow-demo -p test_tasks.py -v
python .agents/skills/ai-engineering-workflow/scripts/check.py docs/workflow-demo/contract.json docs/workflow-demo/results.json
python .agents/skills/ai-engineering-workflow/tests/test_check.py -v
```

仓库通过 [pytest 入口](tests/test_ai_workflow.py) 在现有 CI 中运行这三条检查。本地复测共 131 项 pytest 通过，其中新增的 3 个入口分别运行 3 项筛选测试、核对示例记录、运行 7 项检查器测试。检查器返回 0 代表记录齐全且均标记通过，1 代表存在失败或待验证项，2 代表契约格式、编号或证据字段有误。实际行为仍以测试输出和人工检查为准。

### 人机协作流程

我把每次交给 AI 的任务写成一份可验收的约定。开始前，我给出真实样例、允许修改的范围和预期结果。Codex 根据这些材料提出方案、起草代码和测试。我负责决定产品行为、审查代码差异，并根据自动检查和实际操作决定是否合并。

![五阶段工作流。左列为交付物，中列为 AI 的任务，右列为工程师的决策，底部标出验收后的返回路径。](docs/readme/listening-workflow.svg)

### 五个阶段的人工决策

| 阶段 | 我交给 Codex 的材料 | Codex 协助产出 | 我审核并决定 |
| :--- | :--- | :--- | :--- |
| 需求分析与契约化 | 用户遇到的困难、样例输入和预期结果 | 复现步骤和 Given / When / Then 场景 | 划定功能范围，确定哪些状态随会话结束、哪些数据长期保存 |
| 原型与设计 | 现有界面、调用位置和允许改动的目录 | 交互草图、状态归属和异常路径 | 用正常操作和反例各走一遍原型，确定反馈内容和出现时机 |
| 编码实现 | 已确认的场景和失败用例 | 局部代码改动、对应断言与复测结果 | 对照原有架构审查差异，确认每条断言都验证了用户能观察到的结果 |
| 版本控制与协作 | 分支、暂存差异、测试记录 | 提交拆分建议和 PR 说明草稿 | 核对提交范围、作者、目标分支和 AI 参与说明 |
| 测试与质量保障 | CI 日志、真实样例和运行环境 | 失败原因分析、回归用例和复测记录 | 对照页面与保存记录验收，决定修订契约、修复代码或合并 |

**两条返回路径。** 测试失败时，我保留用例，回到实现阶段修复代码。测试通过而实际体验偏离预期时，我先核对样例和环境，再回到需求阶段补充验收条件。例如，AI 写的例句自带中文，真实短课却触发了翻译接口的 503 错误。我把“翻译密钥留空”写进 [A9](prompt_contract.md#验收场景)，并增加了[直接读取真实短课的测试](tests/test_listening_sample.py)。

## 开发流程与工具

新需求可从[需求模板](.github/ISSUE_TEMPLATE/4-acceptance-contract.md)开始，评审时使用[PR 模板](.github/pull_request_template.md)。我用契约文件保存需求，用 PR 汇总代码差异和验证结果。合并后，主干再次执行同一组检查。

| 环节 | 工具与配置 | 交给下一步的材料 |
| :--- | :--- | :--- |
| 管理需求 | 在 [PR #7 的清单](https://github.com/Khk-NL/CueLearn/pull/7) 跟踪任务，用 [prompt_contract.md](prompt_contract.md) 保存协作规则和验收场景。[Issue #8](https://github.com/Khk-NL/CueLearn/issues/8) 在合并后补录。 | 任务范围、交互草图和验收编号 |
| 配置 AI 开发环境 | 在 VS Code 中用 Git 核对工作区，从 `main` 创建 `feature/listening-retry`。让 Codex 先读 [AGENTS.md](AGENTS.md)、[架构约定](docs/architecture-guidelines.md)和[测试约定](docs/testing-guidelines.md)。 | 相关源码、可修改目录、现有接口和测试规则 |
| 编写与验证代码 | 用 React 和 TypeScript 实现交互。Vitest 验证逻辑，Testing Library 验证组件，pytest 核对课程数据，Playwright 驱动 Chrome 复测。 | [6 项逻辑测试](frontend/src/media/__tests__/listening-retry.test.ts)、[5 项交互测试](frontend/src/media/__tests__/listening-player.test.tsx)和[实机截图](docs/readme/listening-retry.png) |
| 提交与审查 | 用 Git 按 Conventional Commits 分开提交契约、测试、实现和修复。通过 GitHub PR 审查差异。 | [提交历史](https://github.com/Khk-NL/CueLearn/pull/7/commits)、[变更对照](https://github.com/Khk-NL/CueLearn/pull/7/files)和[合并记录](https://github.com/Khk-NL/CueLearn/commit/8fbc9352f926d79904ef438e8005fba7d24a7d16) |
| 持续集成 | [GitHub Actions](.github/workflows/web-checks.yml) 在面向 `main` 的 PR 和主干推送时触发。Python 3.13 运行 pytest，Node.js 22 运行网页测试、类型检查和独立目录构建。 | [PR 阶段检查](https://github.com/Khk-NL/CueLearn/actions/runs/52147190198)和[合并后复测](https://github.com/Khk-NL/CueLearn/actions/runs/52149174016) |

### 人工审查示例

以[验收场景 A8](prompt_contract.md#验收场景)为例。学生点开重练时，这句话恰好也到了复习时间。两个入口都能播放原声，单看页面上的“答对”很难发现重复计分。

我把验收拆成两步。先从错句清单答对，检查页面显示“已纠正”，评分历史仍为一条。再从到期复习入口答对，检查评分记录增至两条。我把这条规则写进[播放器交互测试](frontend/src/media/__tests__/listening-player.test.tsx)中。代码也按这条规则把本轮纠正状态和长期评分分开管理。

**个人贡献与 AI 分工。** 我负责设计工作流，编写协作约定、搭建网页测试入口与 CI，确定验收标准并完成代码审查和合并。对应记录见[契约提交](https://github.com/Khk-NL/CueLearn/commit/1737d92b494ad753384400773c7f334466ea8372)、[网页测试入口](https://github.com/Khk-NL/CueLearn/commit/828047b82d44669eb3df6d4138cd0c47d7f61907)和[CI 接入](https://github.com/Khk-NL/CueLearn/commit/290df7f8ce34882f2f6e7f95602230b35a2dbef2)。Codex 辅助定位调用点、起草部分代码与测试、复核结果。按我对[PR #7 这次迭代](https://github.com/Khk-NL/CueLearn/pull/7)工作量的估算，AI 贡献不超过 20%。这一估算只对应 PR #7。后续 Skill 工具、试跑和汇报材料由 AI 协助编写，单独记录。

## 软件工程实践

我用 CueLearn 网页版的一次个人迭代验证这套工作流。前期我担任小组组长和主要开发者，参与应用架构设计与核心代码实现。本轮以[团队版本 eb6504d9](https://github.com/Khk-NL/CueLearn/commit/eb6504d9a35792e4f9913f171990d83a531412bf)为起点，范围限定在精听错句重练及其验证。前期分工与来源见[协作记录](https://github.com/Khk-NL/CueLearn/pull/1)和[致谢与许可](#致谢与许可)。

**精听错句重练**　做完第二句才想回头改第一句，原来的“再排一次”只能重做眼前这道题。现在展开“本轮错句”，按时间点就能回到原声。第一次错在第几块会一直留在这轮清单里，答对后标成“已纠正”。

![真实短课的播放器截图，第一句已纠正，第二句错在第三个词块，仍可重练](docs/readme/listening-retry.png)

[窄屏效果](docs/readme/listening-retry-mobile.png) · [错句逻辑](frontend/src/media/listening-retry.ts) · [判题与清单](frontend/src/media/listening-panel.tsx) · [播放器](frontend/src/media/player.tsx)

<a id="怎么验收"></a>

### 验收步骤

| Given 前提 | When 操作 | Then 预期结果 |
| --- | --- | --- |
| 刚打开视频 | 排对第一句，或把前两块排反再检查 | 排对时清单为空。排错时出现时间点和首错位置，清单不显示答案 |
| 第一句连续排错两次 | 进入第二题，再点第一句的“重练” | 第一句仍只有一条记录。原声回到 00:00，已选词块清空 |
| 错句已经到期 | 先从清单排对，再从“到期复习”答题 | 前一次只更新纠正状态，后一次才追加评分 |
| 已有错句 | 切到字幕再返回，随后刷新或重开视频 | 切换模式时保留，刷新或重开后清空，长期记录仍在 |
| 未配置云翻译 | 检查内置短课的答案 | 直接看到中英文反馈，三句都无需翻译密钥 |

完整的 [A1 至 A9](prompt_contract.md#验收场景) 还覆盖更换字幕轨、再次排错和原位纠正。

### 从源码演示

按下方[启动网页版](#启动网页版)准备账号服务和 8012 后端。另开终端，用 Node.js 22 和 Yarn 1.22.22 在仓库根目录运行以下命令。仓库自带的 `frontend/dist` 是早期构建，**本次功能请从 [5173 开发页](http://127.0.0.1:5173/) 打开**。

```powershell
yarn install --frozen-lockfile --ignore-scripts --non-interactive
yarn web:dev --host 127.0.0.1 --port 5173 --strictPort
```

登录后点推荐视频“在句子里理解 context”。依次选 **are → Words → easier → to → remember → in → context**，检查答案后进下一题。展开“本轮错句”，点 00:00 那一行的“重练”，这次让 **Words** 排在 **are** 前面，检查后应看到“已纠正”。

复跑检查时不需要启动媒体服务或填写密钥。先准备上面的网页依赖和 uv，再运行以下命令。

```powershell
yarn web:test
yarn web:typecheck
yarn web:build --outDir ../.local/web-build
uv run --locked pytest -q
```

[![CueLearn · Learn English in context](docs/readme/cover.svg)](#从一句话开始)

<p align="center">
  <strong>中文</strong>　 /　 <a href="README.en.md">English</a>
</p>

<p align="center">
  <strong>用你喜欢的视频练英语。收藏一个词，复习时再听见它出现的那句话。</strong>
</p>

<p align="center">
  <a href="#软件工程实践">软件工程实践</a>　·　<a href="#从一句话开始">学习体验</a>　·　<a href="#启动网页版">启动网页版</a>　·　<a href="#启动桌面版">启动桌面版</a>　·　<a href="#开发与课程资料">开发文档</a>　·　<a href="LICENSE">AGPLv3</a>
</p>

![CueLearn 网页媒体库，左侧可打开本地视频，右侧可播放 context 短课](docs/readme/library.png)

## 从一句话开始

> Words are easier to remember in **context**.
>
> 把单词放进**语境**里，更容易记住。

第一次打开 CueLearn，可以直接用媒体库里的 **「在句子里理解 context」** 试一遍。先听原声，按顺序选出听到的词，再切到「查看字幕」核对。漏听了哪个词，就回到那一句慢速重听。

![听力排序练习，已选中 Words are easier to，剩余三个空位](docs/readme/player.png)

| 你想做什么 | 在 CueLearn 里怎么做 |
| :--- | :--- |
| 听清一句台词 | 打开本地音视频，配上 SRT、VTT 或 ASS 字幕。点击字幕跳转，单句循环或调慢语速。 |
| 记住这个词的用法 | 点英文字幕查词。收藏时一起保存原句和时间点，到期复习时可以重听原声。 |
| 检查自己是否听懂 | 用选词、排序和语境小测练习。进入「语境训练」后，还能在学习报告里回看作答记录。 |
| 整理一节课 | 把字幕加入笔记本，写下疑问。配置 AI 后可生成摘要、提问或做四选一测验，点击引用回到原片。 |

## 启动网页版

以下步骤适用于 **Windows PowerShell**。仓库已包含构建好的网页、离线词典和 `context` 短课，体验这节课无需 AI 密钥。自行构建或在其他系统上运行，请看[网页版说明](backend/README.md)。

**1 · 准备环境**　安装 [uv](https://docs.astral.sh/uv/) 和 [PocketBase 0.40.4](https://github.com/pocketbase/pocketbase/releases/tag/v0.40.4)。项目使用 Python 3.11 或更高版本。

```powershell
git clone https://github.com/Khk-NL/CueLearn.git
cd CueLearn
uv sync --locked
```

**2 · 启动账号服务**　把 `pocketbase.exe` 放到仓库根目录或 `.local/pocketbase/`，运行以下命令并保留窗口。

```powershell
.\start-pocketbase.cmd web
```

首次运行时，打开终端输出的安装链接创建管理员，再在后台的 `users` 集合创建一个普通学习账号。

**3 · 打开媒体库**　在仓库根目录另开一个终端，运行以下命令。

```powershell
.\start-web.cmd
```

打开 [127.0.0.1:8012](http://127.0.0.1:8012)，用**普通学习账号**登录，点击推荐视频即可练习。

<details>
<summary><strong>想用自己的视频，或增加更多示例？</strong></summary>

在媒体库选择「打开视频或音频」。重新打开浏览器后，可能需要再次选择原文件，才能从上次的位置继续播放。

仓库还提供计算、成功和氧气三个主题的[字幕与题目](resources/samples)。这三段原片需要自行准备。安装 FFmpeg 后，按[脚本中的文件名前缀](scripts/prepare_web_samples.py)整理有权使用的 MP4，再运行以下命令并重启 Web 服务。

```powershell
uv run python scripts/prepare_web_samples.py "D:\Videos"
```

</details>

## 启动桌面版

安装 **Node.js 22、Yarn Classic 1.x** 和 PocketBase。在仓库根目录运行 `.\start-pocketbase.cmd`（不带 `web`），另开终端运行以下命令。

```powershell
yarn install --frozen-lockfile
yarn start
```

首次启动会下载资源。进入「语境学习」，填入终端显示的 PocketBase 地址，注册或登录普通账号。Windows 也可使用 [桌面启动器](start-cuelearn.cmd)，原生模块和 SDK 问题见[桌面启动说明](docs/desktop-startup.md)。

> [!NOTE]
> 两个启动脚本默认使用不同的数据目录。网页版的账号和进度不会自动出现在桌面版。

## 媒体与数据

- **视频**在本机播放。收藏会记录媒体指纹、标题、字幕原句和时间点。换设备后需要重新关联本地文件。
- **AI 服务**会收到完成任务所需的内容。自动转录会发送音频片段，翻译、纠错和笔记本问答会发送相关文本。使用敏感素材前，请先检查服务配置。
- **密钥**只放在本机或服务端。网页版按[配置说明](backend/README.md)填写 `.local/cuelearn-ai.env`，用 `.\start-web.cmd ai` 启动。桌面版在「设置 → 服务与资源」中配置。

## 开发与课程资料

| 入口 | 主要内容 |
| :--- | :--- |
| [Web 客户端](frontend/src) · [Web 服务](backend) | React、Vite、FastAPI。PocketBase 管理账号，SQLite 保存课程进度。 |
| [桌面应用](app/desktop) · [架构约定](docs/architecture-guidelines.md) | Electron、React、IPC 与主进程服务。 |
| [课程 API](docs/course-api.md) · [数据模型](project-docs/业务模型与数据存储设计.md) | 独立的本机 SQLite 分析库，记录收藏、复习和学习事件。仅用于可信本机环境。 |

<details>
<summary><strong>构建、测试与课程交付记录</strong></summary>

在仓库根目录安装依赖后，按修改范围选择命令。

| 任务 | 命令 |
| :--- | :--- |
| 构建网页 | `yarn web:build` |
| 网页热更新（先启动 8012 服务） | `yarn web:dev` |
| 桌面端检查 | `yarn lint` · `yarn test:run` |
| Python 测试 | `uv run pytest -v` |

- [产品定位](docs/product-positioning.md) · [课程学习开发说明](docs/course-learning.md) · [小组协作指南](docs/team-development.md)
- [离线交互原型](CueLearn-学习原型.zip)使用合成数据。解压后打开 `index.html`，详见[原型交付说明](docs/prototype-delivery.md)。
- [后端分工](project-docs/本周后端任务与分工.md) · [测试验收](project-docs/后端审查与测试验收.md) · [数据采集交付报告](project-docs/业务后端改造与数据采集交付报告.md)

</details>

## 致谢与许可

CueLearn 由梁、郑、李、肖、严组成的课程小组基于 [solidSpoon / DashPlayer](https://github.com/solidSpoon/DashPlayer) 继续开发，保留上游版权声明，按 [GNU AGPLv3](LICENSE) 发布。

离线词典取自 [ECDICT](https://github.com/skywind3000/ECDICT) 常用词子集，间隔复习使用 [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)。两者均采用 MIT 许可，详见[开源使用说明](OPEN_SOURCE_USAGE.md)。
