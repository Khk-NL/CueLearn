# CueLearn 网页版

网页使用 PocketBase 普通账号。登录后可从媒体库选择本地音视频、配套的 SRT、VTT 或 ASS 字幕，或打开媒体文件夹。播放器支持双语显示、字幕定位、单句循环和倍速，本地媒体由浏览器读取。

最近观看和播放位置按账号保存在当前浏览器。刷新后从最近观看选中本地文件，需要重新授权浏览器读取原文件，然后从之前的位置继续播放；示例视频可以直接续播。

点击播放器下方英文字幕里的单词，即可用仓库自带的 ECDICT 查词。片段收藏和生词本按账号保存字幕内容、媒体指纹、标题和时间点。浏览器未打开对应文件时，从收藏回看需要重新选择原视频。部署须随 Web 后端提供 `resources/dictionary.sqlite`。

词汇工坊的到期复习沿用桌面端的 FSRS 排程。字幕工作台可编辑双语字幕和时间轴、整体偏移并导出双语 SRT。默认倍速、音量和字幕偏好由浏览器保存。

「切分长视频」使用和桌面端相同的章节时间文本，可导出选中章节的 MP4 和配套字幕。「修复播放问题」能生成 H.264/AAC MP4 副本。首次使用会从同站点下载约 31 MB 的 FFmpeg WebAssembly 引擎，转换在浏览器内完成。为控制浏览器内存占用，单个输入文件上限为 180 MB。

登录后可从媒体库「开始第一课」或「打开我的视频」。「新手第一课」使用 W9 的固定短课，按听原句、收藏、回忆和小测逐步展开。刷新后根据账号进度继续。任务和报告顶部都可以「返回工作台」，保留进入前打开的媒体和播放位置。课程进度写入独立的 SQLite，账号归属从登录会话取得。

媒体库的「按字幕试听示例」可直接跳到原声时间点。收藏片段、生词和笔记本在「我的学习」下，字幕编辑、切分和播放修复在「更多工具」下。

## 字幕 AI 与学习笔记本

- 在播放器的「字幕 AI」里，可以转录音轨、翻译字幕、讲解当前句和导出 SRT。结果会显示在单独的 AI 字幕轨里，当前标签页内可以继续使用，长期保留时请导出。
- 转录在浏览器内将音频切成不超过三分钟的 MP3，再逐段提交给所配置的转录服务。网页服务转发音频，视频原文件保留在本机。翻译传入选中的字幕轨，讲解传入当前句和相邻字幕。
- 从播放器选择「加入笔记本」，选择或新建目标后保存字幕资料。笔记本按网页账号保存在 SQLite，支持手写笔记、基于字幕的问答和摘要，以及生成四选一测验。引用可以跳到原视频的对应时间。更换设备时，浏览器会提示重新选择本地文件。

### 部署方统一配置

本机运行时设置进程环境变量。现有服务器在 `/etc/cuelearn-w9/web.env` 配置，保存后运行 `sudo systemctl restart cuelearn-w9-web`。密钥由服务端读取，网页的配置状态只返回功能是否可用。

| 配置 | 用途 |
| --- | --- |
| `CUELEARN_AI_BASE_URL` | 兼容 API 的 HTTPS 基地址，包含服务商要求的版本路径，例如 `https://api.openai.com/v1` |
| `CUELEARN_AI_API_KEY` | 服务端使用的 API 密钥 |
| `CUELEARN_AI_CHAT_MODEL` | 支持 `/chat/completions` 和 JSON 对象输出的模型，用于翻译、讲解、笔记本问答、摘要和测验 |
| `CUELEARN_AI_TRANSCRIBE_MODEL` | 支持 `/audio/transcriptions` 并返回带开始和结束时间的 `segments` 的模型 |
| `CUELEARN_AI_TRANSCRIBE_FORMAT` | 默认 `verbose_json`。使用支持的分说话人模型时设为 `diarized_json`，网页使用其中的时间轴和文本 |
| `CUELEARN_AI_TRANSCRIBE_BASE_URL`、`CUELEARN_AI_TRANSCRIBE_API_KEY` | 使用不同服务地址时，必须填写对应的语音密钥。语音服务可使用 VPS 上兼容该接口的 Whisper 服务 |

聊天和转录分别由对应的模型名称启用。留空时，网页照常播放、管理字幕、保存字幕资料和手写笔记。填写后可以用「示例视频」验证转录、翻译和讲解，再将字幕加入笔记本验证引用。

API 格式见 [聊天接口](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) 和 [转录接口](https://developers.openai.com/api/reference/resources/audio/subresources/transcriptions/methods/create)。

## 本机运行

1. 在仓库根目录用 Node 22、Yarn Classic 安装锁定的 JavaScript 依赖，执行 `yarn web:build`。
2. 启动 PocketBase，在 `users` 集合创建普通测试账号。请使用课程演示专用账号。
3. 在仓库根目录运行以下命令。若 PocketBase 实际端口不同，请替换示例地址。

```powershell
uv sync --locked
$env:CUELEARN_POCKETBASE_URL = "http://127.0.0.1:8090"
uv run uvicorn backend.main:app --host 127.0.0.1 --port 8012
```

浏览器访问 `http://127.0.0.1:8012`。开发时可另开终端执行 `yarn web:dev`，Vite 会将 `/api` 和 `/media` 转发到 8012。媒体库提供内置英语示例和本地媒体导入；示例字幕与封面随站点提供，压缩视频在播放请求时解压并校验。

## 运行数据

| 配置 | 用途 |
| --- | --- |
| `CUELEARN_POCKETBASE_URL` | PocketBase 账号服务地址，默认 `http://127.0.0.1:8090` |
| `CUELEARN_WEB_DB` | SQLite 文件，默认 `.local/web/learn.db`。服务启动时建表 |
| `CUELEARN_WEB_SECURE_COOKIE` | HTTPS 部署设为 `1` |
| `CUELEARN_WEB_INVITE_CODE` | 设置 16 到 200 字符的私密邀请码后开放注册。留空时可用已有账号登录 |
| `CUELEARN_WEB_EMAIL` | SMTP 和网页邮件链接验收通过后设为 `1`。启用后要求普通账号先验证邮箱 |
| `CUELEARN_SAMPLE_CACHE` | 按需解压后的示例视频缓存目录，默认使用系统临时目录下的 `cuelearn-samples` |

同域提供网页、媒体和 API。需要云端演示时，给 SQLite 配置持久化目录，经受控的 HTTPS 入口提供服务，并在部署端配置普通账号及登录限流。旧课程服务 `app.main:app` 仍用于本机实验。对外入口应指向 `backend.main:app`。

## 注册和账号邮件

邀请码注册使用 PocketBase 的 `users` 集合。PocketBase 与网页后端部署在同一台机器时，让 PocketBase 只监听回环地址，避免直接调用其创建用户接口绕过网页邀请码。注册需要允许此集合创建普通用户，保持默认的新账号权限限制。管理员在 PocketBase 后台单独管理。

需要开启邮箱验证和密码重置时，按以下顺序配置：

1. 先为网页配置能从浏览器直接访问的 HTTPS 地址。在 PocketBase 的 Application settings 中把应用 URL 改为该网页地址，设置发件人名称和由邮件服务商授权的发件地址。
2. 在 Mail settings 启用 SMTP，根据服务商文档填入主机、端口、加密方式和认证信息，使用后台提供的测试邮件检查投递。
3. 在 `users` 的邮件模板中，把验证链接设为 `{APP_URL}/#verify={TOKEN}`，把密码重置链接设为 `{APP_URL}/#reset={TOKEN}`。应用 URL 末尾不加斜杠。邮件令牌由 PocketBase 生成和校验。
4. 对通过线下方式确认的演示账号，在后台核对邮箱状态。启用 `CUELEARN_WEB_EMAIL=1` 后，使用一个能收信的普通账号走通注册、确认邮箱、登录及密码重置。

没有邮件服务时，可以通过邀请码注册并直接登录。密码需 12 至 64 个字符，且不超过 72 字节。SMTP 凭据、邀请码与演示账号密码放在部署环境或私有文件中。

## 答辩路径

登录 → 开始第一课（默认是氧气与鱼鳃的示例，可切换到时间规划演讲）→ 播放并收藏当前示例的目标词 → 完成回忆和小测 → 查看学习报告并刷新。切换到另一示例后应只显示对应示例的进度；报告按实际顺序列出自评、作答和出处记录。

补充材料与尚待验收项见 [W9 方案核对](../docs/w9-plan-review.md)。

## 期末演示模式

用 Node 22 和 Yarn Classic 安装依赖并运行 `yarn web:build`，用 `uv sync` 安装后端依赖。将 PocketBase 0.40.4 的可执行文件放在项目根目录或 .local/pocketbase 下。

1. 在仓库根目录运行 `.\start-pocketbase.cmd web`。首次自动选择端口，以后使用 .local/web/port.txt 记录的同一端口。账号归属包含服务地址，换端口会切换进度空间。数据目录为 .local/web/pb_data，加载 backend/pb_migrations，独立于桌面端。
2. 首次按 PocketBase 控制台的安装链接创建管理员。在 users 集合创建两个普通演示账号。管理员仅用于后台，不要录制安装链接、密码或令牌。
3. 另开终端运行 `.\start-web.cmd`，打开 http://127.0.0.1:8012 。脚本设置 CUELEARN_PB_EVENTS=1。手动启动或服务器部署时需同时加载上述迁移、设置该变量并重新登录。关闭该开关时原有账号服务和 SQLite 进度逻辑保持不变。
4. 用新账号学第一课。收藏 context，选择回忆评分，首次选错，回看 00:07，再选“帮助理解这首诗的背景信息”。在后台 web_lesson_events 按 owner 筛选，查看 kind 为 save、review、answer、source、answer 的记录。对照两条 answer 的 result.correct 和网页报告。
5. GET /api/task 仍从 SQLite 还原进度。POST /api/task/events 校验后向 PocketBase 追加事件，同步失败时本地事务回滚，按原请求编号重试。两库不具备跨库原子性。已有历史不回填。普通用户只能查询和追加本人记录，不能修改或删除。会话关联的 PocketBase 用户令牌保存在服务端 SQLite，退出时随会话删除。不要打包 .local、数据库、环境配置或令牌。

## 转录后的字幕纠错

在根目录运行 `start-web.cmd ai` 自动加载 `.local/cuelearn-ai.env`。仅在该本机文件或服务端环境变量中填写密钥。独立配置 DeepSeek 时须同时填写三个变量。

- `CUELEARN_AI_CORRECT_MODEL` 为支持 JSON 输出的模型名。
- `CUELEARN_AI_CORRECT_BASE_URL` 为 HTTPS API 根地址，程序追加 `/chat/completions`。
- `CUELEARN_AI_CORRECT_API_KEY` 为该服务的密钥。

三项全空时，仅当聊天模型名包含 deepseek（忽略大小写）才复用聊天连接。重启后登录并检查 GET /api/ai/status 的 correction，它仅表示配置就绪。

POST /api/ai/correct 每批接收 1 至 16 行 lines，前后文 before 和 after 各最多 2 行。纠错模型只接收文字。返回的 corrections 包含批内从 0 开始的行号 index、建议原句 text 和理由 reason。播放器保留原时间轴。模型只能从文字推断近音错误，遇到专名或术语请对照原声核实。

### 网页自动字幕

导入视频或音频后，前端优先用 Web Audio 提取音轨，每 20 秒提交一次。浏览器无法提取时改用 FFmpeg 处理，每 30 秒提交一次。每批结果会立即并入当前时间轴。支持正常播放的文件会使用浏览器解码的原始画面，播放器只在解码失败时尝试生成兼容预览。

如使用自建 Whisper，请在独立虚拟环境安装 FastAPI、Uvicorn、python-multipart、imageio-ffmpeg 和 faster-whisper。运行 `python -m uvicorn backend.asr_worker:app --host 127.0.0.1 --port 17983`，向服务进程配置 `ASR_MODEL_DIR` 和 `ASR_TOKEN`。模型目录必须存在于语音服务器。网页后端用独立的语音密钥和服务地址访问该入口。不同机器之间请通过受限的 SSH 隧道连接回环端口。服务端转录请求只包含音轨片段。
