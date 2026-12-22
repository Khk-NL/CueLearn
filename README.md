# CueLearn

CueLearn 是面向本机视频的英语学习应用，提供桌面端和浏览器端。浏览器端可以打开本机音视频和字幕并逐句学习。桌面端还支持边看视频边查词、收藏带原句和时间点的生词、按间隔复习，以及从学习笔记本中的引用跳回视频。

项目由梁、郑、李、肖、严组成的课程小组开发。项目以 [GNU AGPLv3](LICENSE) 发布，来源和第三方资源说明见 [开源使用说明](OPEN_SOURCE_USAGE.md)。

## 已实现的功能

- 本地视频播放、字幕显示与跳转、查词和本地收藏。
- PocketBase 账号与按用户隔离的生词、复习记录、笔记本和测验数据。首次登录可选择导入本地词表；本地原数据保留。
- 记录收藏时的字幕原句、视频指纹和时间点；从复习卡片播放原声语境。复习排程使用 `ts-fsrs`，从每次作答记录重建到期时间。
- 为笔记本选择带字幕的视频；对所选资料提问、生成摘要和四选一测验，保存手写笔记。回答及题目带可点击的字幕出处。

视频与字幕文件始终留在本机。PocketBase 保存媒体指纹和必要的引用信息；换设备后需要重新关联本机视频。AI 功能需要使用者自行配置可用的模型服务，仓库不包含远程地址或密钥。

## 开始使用

1. 安装 Node.js 22、Yarn 1 和 [PocketBase](https://pocketbase.io/docs/) 0.40 系列。
2. Windows 下可将 `pocketbase.exe` 放在仓库根目录或 `.local/pocketbase/`，运行 `start-pocketbase.cmd`。脚本从 8090 起自动选择空闲端口，显示实际服务地址，并使用仓库的 `pb_migrations/`。
3. 运行 `yarn install --frozen-lockfile` 和 `yarn start`。首次启动会执行原项目的资源下载脚本。
4. 打开「语境学习」，将 PocketBase 地址设为脚本显示的地址，注册普通学习账号或登录。PocketBase 管理员账号只用于管理后台。首次登录可选择导入本机已有生词。

播放器中的视频和字幕文件不会上传到 PocketBase。问答和测验调用应用已有的 AI 服务设置；在「设置 → 服务与资源」填写自己的接口地址、模型和密钥。远程 PocketBase 地址由用户自行设置。

产品定位与复用路线见 [产品定位与开源复用路线](docs/product-positioning.md)；配置、演示流程及验证状态见 [课程学习开发说明](docs/course-learning.md)。开源与上游同步说明见 [开源使用说明](OPEN_SOURCE_USAGE.md)。

小组成员从 `main` 创建功能分支并通过 PR 协作，具体步骤见 [小组协作开发指南](docs/team-development.md)。

## 课程代码结构

现有桌面源码已从 `src/` 整体移入 `app/desktop/`，播放器、React 界面、IPC、主进程服务和原有测试都在该目录中；构建配置与 `@/` 别名已同步调整。构建工具和资源仍位于仓库根目录，原启动命令继续从根目录执行。

课程要求的 `app/models.py`、`app/storage.py`、`app/main.py` 已实现本机 Python API，提供生词、复习、独立行为事件与 SQLite 报表。`tests/test_api.py` 覆盖成功、404、422、真实落库与统计；2026-10-22 在 uv 锁定环境与 Python 3.12.14 下执行 `uv run pytest -v`，**125 项通过，用时19.41秒，无警告或跳过**。测试使用临时库，根目录 `learn.db` 在运行前后均不存在。

该课程服务保留独立 SQLite 分析副本，不替代 PocketBase。桌面已接入收藏、复习的匿名采集及可见作答计时；在「语境学习」填写本机课程服务地址后启用，留空关闭。仅适合可信本机演示。梁负责 API 测试与统计验证，肖负责接口，李负责模型，郑负责存储报表，严负责桌面采集。接口和启动方式见[课程接口说明](docs/course-api.md)；本轮审查与修复见[后端审查与测试验收](project-docs/后端审查与测试验收.md)，分工见[本周后端任务与分工](project-docs/本周后端任务与分工.md)。

## 开发检查

浏览器端登录后进入媒体库，可选择内置示例或自己的视频学习，各示例分别记录收藏、复习与答题进度。示例库随仓库发布的是 Zstandard 压缩的视频，不随网页初始加载解压：首次播放该示例时才解压到本机缓存，校验 SHA-256 后再交给播放器，后续播放复用缓存。请在运行网页版的机器上安装 `zstd`（例如 Windows 的 Zstandard 发行版，Debian/Ubuntu 的 `zstd` 包）；未安装时返回明确的资源错误。缓存位置由 `CUELEARN_SAMPLE_CACHE` 指定，默认位于系统临时目录的 `cuelearn-samples`。构建和本机启动见 [网页版说明](backend/README.md)。

Windows 本机可双击根目录 `start-cuelearn.cmd` 启动原有桌面前端。启动器明确使用 Node 22 和 Yarn Classic，避免某些 Corepack 包装命令固定使用系统 Node 24；依赖、原生模块和 SDK 排查见 [桌面启动说明](docs/desktop-startup.md)。

应用沿用 React → Electron IPC → 主进程服务的分层。常用检查命令为 `node_modules\.bin\tsc.cmd --noEmit`、`yarn lint` 和 `yarn test:run`。远程 PocketBase 与 AI 服务尚待使用者配置，不能视作已经过实机验收。

## 开源

本项目基于 [solidSpoon 的原项目](https://github.com/solidSpoon/DashPlayer)继续开发，保留其 GNU AGPLv3 许可及原有版权信息。CueLearn 的修改也按仓库中的 [LICENSE](LICENSE) 发布。

内置离线词典数据基于 [ECDICT](https://github.com/skywind3000/ECDICT) 常用词子集构建，ECDICT 采用 MIT 许可；复习排程使用 MIT 许可的 [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs)。具体来源与使用要求见 [开源使用说明](OPEN_SOURCE_USAGE.md)。

## 课程交互原型

解压根目录 `CueLearn-学习原型.zip` 后打开其中的 `index.html`，可离线演示目标、视频语境、复习纠错、来源核对、测验与学习评价。根目录保留临时HTML/CSS和4张PNG；原有Electron入口未覆盖。原型使用合成数据，详见 [原型交付说明](docs/prototype-delivery.md)。

最新课程成果：[业务后端改造与数据采集交付报告（2026-10-29）](project-docs/业务后端改造与数据采集交付报告.md)，整合组员PR并通过127项后端测试。
