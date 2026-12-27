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

## 软件工程实践

**精听错句重练**　做完第二句才想回头改第一句，原来的“再排一次”只能重做眼前这道题。现在展开“本轮错句”，按时间点就能回到原声。第一次错在第几块会一直留在这轮清单里，答对后标成“已纠正”。

[需求与进度](https://github.com/Khk-NL/CueLearn/pull/7) · [验收契约和原型](prompt_contract.md) · [分步提交](https://github.com/Khk-NL/CueLearn/pull/7/commits) · [自动检查](https://github.com/Khk-NL/CueLearn/actions/workflows/web-checks.yml) · [实践反思](docs/Reflection.md)

![真实短课的播放器截图，第一句已纠正，第二句错在第三个词块，仍可重练](docs/readme/listening-retry.png)

[窄屏效果](docs/readme/listening-retry-mobile.png) · [错句逻辑](frontend/src/media/listening-retry.ts) · [判题与清单](frontend/src/media/listening-panel.tsx) · [播放器](frontend/src/media/player.tsx)

**个人实践范围**　这次作业从[前期团队版本 eb6504d9](https://github.com/Khk-NL/CueLearn/commit/eb6504d9a35792e4f9913f171990d83a531412bf) 开始。媒体库、排序题和间隔复习沿用 CueLearn 原有实现。本次负责错句清单、定位重练、首错保留和评分隔离，补齐内置短课译文、测试与持续集成。上游 DashPlayer、原团队和既有接口的贡献见[致谢与许可](#致谢与许可)及[协作记录](https://github.com/Khk-NL/CueLearn/pull/1)。

### 怎么验收

| Given 前提 | When 操作 | Then 预期结果 |
| --- | --- | --- |
| 刚打开视频 | 排对第一句，或把前两块排反再检查 | 排对时清单为空。排错时出现时间点和首错位置，清单不显示答案 |
| 第一句连续排错两次 | 进入第二题，再点第一句的“重练” | 第一句仍只有一条记录。原声回到 00:00，已选词块清空 |
| 错句已经到期 | 先从清单排对，再从“到期复习”答题 | 前一次只更新纠正状态，后一次才追加评分 |
| 已有错句 | 切到字幕再返回，随后刷新或重开视频 | 切换模式时保留，刷新或重开后清空，长期记录仍在 |
| 未配置云翻译 | 检查内置短课的答案 | 直接看到中英文反馈，三句都无需翻译密钥 |

完整的 [A1 至 A9](prompt_contract.md#验收场景) 还覆盖更换字幕轨、再次排错和原位纠正。

### 开发流程与工具

![从需求契约到主干复测的五步工作流，展示每步的 AI 分工、人工审核以及失败的返回路径](docs/readme/listening-workflow.svg)

| 环节 | 本次实际使用 |
| --- | --- |
| 需求和任务 | 在 [PR #7 的任务清单](https://github.com/Khk-NL/CueLearn/pull/7) 跟踪进度，用 [Prompt 契约](prompt_contract.md) 记录范围、草图和验收条件 |
| 本地开发 | VS Code、Codex、React、TypeScript 和 Vite。负责人确定本轮边界和合并条件，AI 辅助编码、测试和复核 |
| 版本控制 | Git 从 `main` 建 `feature/listening-retry` 分支，按 Conventional Commits 拆分提交，通过 GitHub PR 合并 |
| 质量保障 | [Vitest 与 Testing Library](frontend/src/media/__tests__) 验证状态和交互，[pytest](tests/test_listening_sample.py) 检查短课数据，Playwright 驱动 Chrome 验证播放与跳转 |
| 持续集成 | [GitHub Actions](.github/workflows/web-checks.yml) 在 PR 和 `main` 推送时运行测试、类型检查及独立目录构建。[实跑记录](https://github.com/Khk-NL/CueLearn/actions/runs/52147190198) 包含 6 个逻辑测试、5 个交互测试和 128 个 Python 测试 |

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
