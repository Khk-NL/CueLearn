# CueLearn W9 网页版

W9 网页用一段带英字幕的短课串起收藏、回忆、测验、出处回看和重试。登录使用 PocketBase 普通用户。网页进度写入独立的 SQLite，账号归属从登录会话取得。

## 本机运行

1. 在仓库根目录用 Node 22、Yarn Classic 安装锁定的 JavaScript 依赖，执行 `yarn web:build`。
2. 启动 PocketBase，在 `users` 集合创建普通测试账号。请使用课程演示专用账号。
3. 在仓库根目录运行以下命令。若 PocketBase 实际端口不同，请替换示例地址。

```powershell
uv sync --locked
$env:CUELEARN_POCKETBASE_URL = "http://127.0.0.1:8090"
uv run uvicorn backend.main:app --host 127.0.0.1 --port 8012
```

浏览器访问 `http://127.0.0.1:8012`。开发时可另开终端执行 `yarn web:dev`，Vite 会将 `/api` 转发到 8012。课件为组内编写的示例文本与合成旁白，随站点提供 MP4 和 VTT。

## 运行数据

| 配置 | 用途 |
| --- | --- |
| `CUELEARN_POCKETBASE_URL` | PocketBase 账号服务地址，默认 `http://127.0.0.1:8090` |
| `CUELEARN_WEB_DB` | SQLite 文件，默认 `.local/web/learn.db`。服务启动时建表 |
| `CUELEARN_WEB_SECURE_COOKIE` | HTTPS 部署设为 `1` |

同域提供网页、媒体和 API。需要云端演示时，给 SQLite 配置持久化目录，经受控的 HTTPS 入口提供服务，并在部署端配置普通账号及登录限流。旧课程服务 `app.main:app` 仍用于本机实验。对外入口应指向 `backend.main:app`。

## 答辩路径

登录 → 播放短课并收藏 context → 揭示释义后选「模糊」 → 首答选「一场比赛」 → 回看 00:07 → 完成新语境题 → 打开「我的报告」并刷新。报告会按实际顺序列出自评、作答和出处记录。

补充材料与尚待验收项见 [W9 方案核对](../docs/w9-plan-review.md)。
