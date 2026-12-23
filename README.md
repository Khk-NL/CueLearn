[![CueLearn · Learn English in context](docs/readme/cover.svg)](#从一句话开始)

<p align="center">
  <strong>中文</strong>　 /　 <a href="README.en.md">English</a>
</p>

<p align="center">
  <strong>用你喜欢的视频练英语。收藏一个词，复习时再听见它出现的那句话。</strong>
</p>

<p align="center">
  <a href="#从一句话开始">学习体验</a>　·　<a href="#启动网页版">启动网页版</a>　·　<a href="#启动桌面版">启动桌面版</a>　·　<a href="#开发与课程资料">开发文档</a>　·　<a href="LICENSE">AGPLv3</a>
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
