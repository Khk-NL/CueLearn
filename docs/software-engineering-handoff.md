# CueLearn 软件工程课程大作业交接

**新对话从这里开始**　开发仓库为 https://github.com/Khk-NL/CueLearn.git 。请先读完本文和 [AGENTS.md](https://github.com/Khk-NL/CueLearn/blob/main/AGENTS.md)，再从最新的 origin/main 创建特性分支。交接文档所在分支只存放说明。核对功能缺口后，按第 2 节要求完成一次个人 Web 迭代，保留开源来源、团队贡献和真实开发历史。本文供开发交接使用，课程反思另写。

### 后续开发账号

本次课程迭代使用 GitHub 账号 **lingkun-Zhang**。目标仓库为 [Khk-NL/CueLearn](https://github.com/Khk-NL/CueLearn)，目标分支为 main。新设备上用 lingkun-Zhang 登录 VS Code 和 GitHub。使用 GitHub CLI 时，可用 `gh api user --jq .login` 确认当前身份。创建 Issue、推送代码和提 PR 前，分别确认实际使用的账号，尤其注意 AI 助手的 GitHub 连接可能与终端不同。

在克隆后的仓库内执行 `git config --local user.name "lingkun-Zhang"`。从该账号 GitHub 邮箱设置复制已验证邮箱或 noreply 地址，用 `git config --local user.email "替换为该地址"` 设置提交归属。Git 作者配置与推送登录身份分开管理。保留历史提交的原作者。

### 在新设备上开始

已有克隆时先核对 git remote -v 和 git status -sb，保留未提交的工作，再运行 git fetch origin。全新环境可执行以下命令。

```sh
git clone https://github.com/Khk-NL/CueLearn.git
cd CueLearn
git branch --show-current
git log -1 --oneline
```

下文文件路径均相对仓库根目录。根据 [README](https://github.com/Khk-NL/CueLearn#readme) 和 [后端说明](https://github.com/Khk-NL/CueLearn/blob/main/backend/README.md) 配置环境。Git 不会同步私有配置、浏览器进度、未跟踪素材或未推送的改动。先用仓库样例和独立测试数据验证，不依赖旧设备。

## 1. 当前任务和范围

本次将 CueLearn 用于另一门课《软件工程》的个人作业，题目为《AI 原生时代的软件开发工作流构建与实践》。老师允许个人或小组完成，最终提交一个公开 GitHub 仓库链接。考核重点是用一个微型项目验证人和 AI 如何协同开发。

建议沿用已有仓库，将个人实践限定为一次完整、有独立入口和验收标准的网页端迭代。保留旧系统作为运行基础。课程说明没有明确说明跨课复用政策，不能把允许个人完成理解成允许原样重复交作业。如果教师另有独立新项目要求，可将同一功能做成能单独运行的微型 Web 应用并注明复用来源。

- 第 2 节已按《软件工程课程大作业》原文整理任务、权重和交付清单，可脱离原附件使用。
- [主仓库](https://github.com/Khk-NL/CueLearn) · [Issues](https://github.com/Khk-NL/CueLearn/issues) · [Pull requests](https://github.com/Khk-NL/CueLearn/pulls) · [Actions](https://github.com/Khk-NL/CueLearn/actions)
- [网页入口](https://cuelearn.scsldr.cn/) 和 [算力示例课](https://cuelearn.scsldr.cn/?lesson=sample:computing) 是之前的部署地址。本轮没有复测线上版本。
- 上一门课的五页报告、PPT、录屏和 ZIP 不属于本次要求。代码以 GitHub 主仓库为准。

## 2. 老师的要求与交付清单

| 评分项 | 必须体现的内容 | 验收时能看到什么 |
| --- | --- | --- |
| 工作流设计 20% | 需求与契约、原型与设计、实现、版本控制与协作、测试与质量保障。每一阶段写清 AI 的角色和人的审核点 | README 引用可显示的工作流图片。可用 Draw.io、Excalidraw、Figma 等绘制 |
| 工具链 30% | VS Code + Git + GitHub + AI 编程助手，配合需求管理、主流测试框架和 GitHub Actions | 实际 Issue 或 Projects 记录、AI 规范、可运行测试命令和 CI 结果。建议用 GitHub Issues 减少工具切换 |
| 微型项目 30% | 完整 Web 应用或 CLI，结构化需求契约、规范提交、特性分支合并和自动化测试 | Given-When-Then 验收标准，至少 5 次规范小提交，至少 1 个特性分支 PR 合入主干，PR 描述写明 AI 贡献比例，至少 3 个 AI 辅助编写的核心逻辑单元测试在 Actions 中通过 |
| 反思 20% | 约 1000 字中文 Markdown，结合真实开发过程作判断 | docs/Reflection.md 讨论最省时与最费沟通的阶段、一次 AI 跑偏及如何调整上下文或契约、工程师核心竞争力的变化 |

公开仓库交付前逐项勾选。以下复选框是本次作业的验收清单，历史项目已有部分基础。

- [ ] README.md 含项目简介、个人工作范围、工具链清单、工作流图图片链接、运行及测试方法。保留现有双语说明和开源致谢。
- [ ] 根目录提供 prompt_contract.md 或 .cursorrules。建议选前者，写清目标、输入输出、限制、验收标准、禁止改动及人工复核点。
- [ ] 应用源码目录有完整实现和测试。保留现有 frontend/src 等目录即可。
- [ ] GitHub 可看到需求记录、规范提交、已合并 PR 和对应提交的绿色 Actions。需求可写 Issue 或 README，建议同时在 README 链接 Issue，满足交付清单对任务记录的要求。
- [ ] docs/Reflection.md 写实际经历，链接相关 Issue、PR、Actions。检查公开访问权限、图片和链接，最终提交仓库 URL。

老师的优秀标准强调人机边界清晰、工具链真正联动、自动化测试全部通过以及反思有具体证据。原文没有给出明确截止日期，也未要求另交 PPT 或视频。

## 3. 个人成果怎么说明

**建议 README 表述**

> CueLearn 基于开源项目 DashPlayer 和前期课程团队项目继续开发。我负责网页版的产品设计、主要功能开发、系统集成与部署。本次个人作业选取网页精听功能的一次独立迭代，展示我如何定义需求、审核 AI 生成的实现，并通过测试和代码审查验证结果。前期团队工作与开源依赖单独列明。

按最终选题调整最后两句。个人实践负责人是原组长和网页主要开发者。一位组员参与辅助开发、课程 API，负责独立的 [Android 项目](https://github.com/Eliminatorttzw/CueLearn-Android) 和原课程录屏分工。其余三位组员主要参与测试与反馈。早期代码贡献可以查 [PR #1 课程接口](https://github.com/Khk-NL/CueLearn/pull/1)、[PR #4 模型输入校验](https://github.com/Khk-NL/CueLearn/pull/4)、[PR #5 单条事件查询](https://github.com/Khk-NL/CueLearn/pull/5)。

克隆后的 Git 核对命令如下。

```powershell
git shortlog -sn "3eee248^..eb6504d9" -- frontend/src backend
git log --oneline "3eee248^..eb6504d9" -- frontend/src backend
```

这段历史覆盖网页重构到排序修复。按主仓库实际路径统计，27 次相关提交的作者均为 kongb。之前使用 backend/app 的 24 次统计漏计了部分后端提交。作者字段可以佐证主导开发，无法量化独立编写的代码比例。上一门课的贡献比例是全组分工估算，与本次 PR 要求的 AI 贡献比例无关。不要把组员 PR、旧测试总数或自动发版记录当作本次个人迭代的证据。

保留 [DashPlayer 上游](https://github.com/solidSpoon/DashPlayer) 署名、LICENSE 和 OPEN_SOURCE_USAGE.md，沿用 AGPL-3.0 要求。界面品牌使用 CueLearn。公开仓库不放同学学号、私人聊天、演示密码、API Key、数据库或私人媒体。

## 4. 产品和技术背景

CueLearn 让学生在视频中学英语。先听原声，点词块还原语序，提交后看错位提示、原句和中文翻译。学生可以重听、查词、收藏语境、按间隔复习，也能在笔记本里围绕字幕提问并回到出处。用户偏好低输入负担，默认排序，保留形近干扰项和固定专名。个人导入只选媒体文件，字幕走转录和校对流程。网页保持亮黄、浅色和像素风，保留桌面版现有界面。

| 位置 | 用途和注意点 |
| --- | --- |
| frontend/src/media/player.tsx、listening-panel.tsx | 浏览器播放器、听力排序、判题与反馈。已支持撤回中间词块后留空，新选择补首个空位 |
| frontend/src/media/listening-review.ts | 按账号和媒体指纹在浏览器保存精听复习记录，复用 FSRS。首次提交评分，即时纠错不重复评分 |
| frontend/src/main.tsx、backend/lesson.py、backend/lesson_events.py | 使用教程与个人学习报告。示例词 double，先答错、回看 00:34、换题重试。3/3 指目标完成数。教程事件和个人排序记录是两条不同路径 |
| backend/main.py、backend/storage.py、backend/pb_migrations/ | FastAPI、SQLite、PocketBase 账号和可配置的课程事件同步。不要把开发环境验证写成全部云端已同步 |
| app/desktop、frontend/vite.config.ts | Electron 桌面端与网页复用部分模块。网页使用 React、TypeScript、Vite，@ 指向 app/desktop |
| tests/test_api.py、vitest.config.ts、.github/workflows/ | 先看测试实际覆盖范围。默认 Vitest 只收集桌面端目录，网页测试要显式配置并核对收集数量 |

### 交接时的状态

- 交接时通过 git ls-remote 核对，远端 main 指向 [eb6504d9](https://github.com/Khk-NL/CueLearn/commit/eb6504d9)，已包含排序修复和此前的双语 README 更新。后续以远端最新记录为准。
- 上轮排序修复通过 React 组件 DOM 检查、网页 TypeScript 检查、单文件 ESLint 和 Vite 构建。真实浏览器复测受阻。构建后恢复了跟踪的 frontend/dist，推送只含源码。FastAPI 默认服务该目录，运行旧构建可能看不到修复。没有确认该改动已上线。
- 只暂存本次迭代的文件。不要清理无关改动、强推或覆盖他人提交。
- 当前提交有文档发布、内测和发版工作流，尚未看到本次作业的测试流水线、prompt_contract.md、.cursorrules 或 docs/Reflection.md。线上 Issues、PR 和运行记录在新会话再核对。
- 之前小组汇总有 10 位以上同学试用，各维度好评率 90% 以上。缺少各项分母，不能据此推断长期记忆效果。同学认可逐句练习、进度反馈和生词复习，也提出中间词块原位替换的建议。公开反思建议匿名概述。

## 5. 建议下一轮开发什么

**候选微型项目为“精听错句重练”**。这是建议，尚未立项。先检查现有复习、错题和播放器入口。若已有相同能力，选择一个真实缺口。原位替换已完成，不能重复作为新功能。建议先做当前视频、本轮练习的错句清单，复用现有播放和判题，避免引入新服务或重复维护 FSRS 状态。

可直接改写为 Issue 的验收草案如下。

| Given 前提 | When 操作 | Then 可观察结果 |
| --- | --- | --- |
| 当前视频尚无错句 | 首次提交某句且答错 | 清单增加一条，显示时间点，提交前不泄露答案 |
| 同一句已有未纠正记录 | 再次答错 | 清单仍只有一条，首次结果保留 |
| 清单中有一条错句 | 点击重练 | 播放器回到对应片段，展示同一句排序题 |
| 已进入重练 | 排序正确 | 标记已纠正，保留首次错误，不重复写入首次复习评分 |
| 两个视频时间点相同 | 切换视频 | 当前清单不串到其他视频 |

明确本轮的起止条件以及刷新后是否保留。把可测逻辑与界面分开，至少测试新增、去重、纠正和视频隔离。用浏览器实际演示一次从错答到重练的过程。

## 6. 新对话的执行顺序

1. **先核对环境。** 在 VS Code 打开克隆的仓库。读 AGENTS.md、docs/architecture-guidelines.md 和 docs/testing-guidelines.md。交接版本要求 Node 22.x、Yarn 1.22.22，以最新 package.json 为准。确认当前身份和目标仓库权限，按第 3 步选择推送方式。
2. **写真实需求。** 先确认现有功能边界，再建 GitHub Issue，记录复现步骤、非目标、Given-When-Then 和完成条件。AI 起草契约与原型，人决定范围和交互。保留原型截图或简图。
3. **从特性分支开发。** 确认工作区干净并执行 git fetch origin 后，可用 `git switch -c feature/listening-retry origin/main` 开始。按真实进度小步提交。若 lingkun-Zhang 有写权限，执行 `git push -u origin HEAD`。若无写权限，先用该账号在 GitHub 上 Fork 主仓库，把实际 Fork 的克隆地址添加为名为 fork 的远端，再执行 `git push -u fork HEAD`。以上操作假定 origin 指向 Khk-NL/CueLearn。两种路径都用 lingkun-Zhang 发起 PR，目标为 Khk-NL/CueLearn 的 main，由有权限的维护者合并。
4. **让测试实际跑起来。** 本次老师明确要求 AI 辅助单元测试。可选 Vitest 独立网页配置，先确认测试能被发现，再实现功能。CI 至少在 PR 触发，建议同时覆盖 main 推送。用相同命令在开发环境和 Actions 运行，无需生产密钥或付费模型。网页类型检查可用 node node_modules/typescript/bin/tsc --noEmit -p frontend/tsconfig.json。构建可用 yarn web:build，留意跟踪的 dist。
5. **按实际改动提交。** 示例顺序为 docs: 定义重练契约、test: 覆盖错句状态变化、feat: 实现错句清单、feat: 接入原声重练、ci: 运行网页测试、docs: 补齐流程图和反思。实际提交按 Conventional Commits 书写，每次只做一件事。
6. **提 PR 并复核。** 关联 Issue，写明 AI 参与哪些环节、人工改变了哪些决定、AI 贡献比例和估计依据，列出测试结果和截图。检查 Actions 绿灯及实际测试数量。按授权合入主干，保留小步记录。部署到 VPS 和提交课程平台另行确认。
7. **写反思并检查公开链接。** 优先选本次迭代真实发生的偏差。旧案例可用“排序撤回后只能追加”说明契约缺少位置约束，或用“构建通过但视频没有画面”说明验收缺少真实播放检查。区分历史问题和本次实践，不虚构 AI 对话、节省时间或复测结果。

工作流图建议按“需求 Issue → 契约 → 原型 → VS Code 开发 → 单元测试 → PR 与 Actions → 人工验收 → 合并 → 反馈再开 Issue”绘制。用两条泳道区分 AI 草拟与人做决定，标出测试失败返回实现、体验不符返回契约的路径。

**协作偏好**　中文沟通，按课程标准做最小可演示版本。少用套话，优先复用现有能力。每个改动做一次有针对性的检查，遇到问题只复查相关部分。交付时给出仓库、Issue、PR、Actions 和反思报告入口，区分已验证、未部署和仍需本人操作的事项。
