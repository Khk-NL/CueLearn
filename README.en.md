[![CueLearn · Learn English in context](docs/readme/cover.svg)](#try-a-sentence)

<p align="center">
  <a href="README.md">中文</a>　 /　 <strong>English</strong>
</p>

<p align="center">
  <strong>Learn English with your own videos. Save a word and hear the original line again when you review it.</strong>
</p>

<p align="center">
  <a href="#software-engineering-practice">Coursework</a>　·　<a href="#try-a-sentence">Walkthrough</a>　·　<a href="#run-the-web-app">Web</a>　·　<a href="#run-the-desktop-app">Desktop</a>　·　<a href="#development">Development</a>　·　<a href="LICENSE">AGPLv3</a>
</p>

![CueLearn media library with the built-in lesson on context](docs/readme/library.png)

## Try a sentence

> Words are easier to remember in **context**.

Open the featured lesson **在句子里理解 context** in the media library. Listen once, then put the words in order. Choose **查看字幕** to check the line or **慢速重听** to hear it more slowly. The interface is in Chinese.

![Listening practice with the first four words selected and three slots left](docs/readme/player.png)

| Goal | How it works |
| :--- | :--- |
| Catch a line | Open a local video or audio file with SRT, VTT or ASS subtitles. Jump to a cue, loop it or slow it down. |
| Remember a word | Click a word in the subtitles to look it up. Save the line and timestamp to replay the original audio during spaced review. |
| Check your listening | Pick words, rebuild sentences and take quizzes. The guided lesson report shows your attempts. |
| Study a lecture | Add subtitles to a notebook and take notes. With AI configured, ask questions, generate summaries and take multiple-choice quizzes. Follow a citation back to the video. |

## Software engineering practice

**Retry a missed line** from the current video. Open **本轮错句**, select a timestamp and press **重练** to replay the audio with an empty answer. The list keeps the first misplaced tile and marks a corrected line. An explicit retry leaves the spaced-review history alone, even when the line is due. A new video session, a subtitle change or a refresh clears the list.

[Tasks and PR #7](https://github.com/Khk-NL/CueLearn/pull/7) · [Contract and prototype](prompt_contract.md) · [Commits](https://github.com/Khk-NL/CueLearn/pull/7/commits) · [Web checks](https://github.com/Khk-NL/CueLearn/actions/workflows/web-checks.yml) · [Reflection in Chinese](docs/Reflection.md)

This individual iteration starts from [the team's existing player](https://github.com/Khk-NL/CueLearn/commit/eb6504d9a35792e4f9913f171990d83a531412bf). It adds a session list, replay and scoring rules, bilingual cues for the built-in lesson, tests and CI. DashPlayer and prior team work are credited [below](#credits-and-license).

![Two missed lines in the player, one corrected and one ready for another try](docs/readme/listening-retry.png)

The [workflow diagram](docs/readme/listening-workflow.svg) separates decisions by the project owner from work assisted by Codex. Work takes place in VS Code on a Git feature branch. GitHub Actions runs Vitest, React Testing Library, TypeScript, Vite and pytest on pull requests and main pushes. Browser checks use Playwright and Chrome.

**Run the current source.** Start PocketBase and the backend on port 8012 using the [web instructions](#run-the-web-app). The bundled front-end build predates this feature. With Node 22 and Yarn 1.22.22, open another terminal in the project root.

```powershell
yarn install --frozen-lockfile --ignore-scripts --non-interactive
yarn web:dev --host 127.0.0.1 --port 5173 --strictPort
```

Open [the development app](http://127.0.0.1:5173/). In the featured *context* lesson, swap the first two tiles, check the answer, go to the next question and retry the line at 00:00. [See all acceptance cases](prompt_contract.md#验收场景).

To reproduce the checks without a running service, run the following commands after installing the web dependencies and uv.

```powershell
yarn web:test
yarn web:typecheck
yarn web:build --outDir ../.local/web-build
uv run --locked pytest -q
```

## Run the web app

These steps use **Windows PowerShell**. The repository includes the web build, offline dictionary and a short lesson on *context*. That lesson requires no AI key. See the [web guide](backend/README.md) for other platforms and source builds.

**1 · Install prerequisites**　Use [uv](https://docs.astral.sh/uv/), Python 3.11 or later and [PocketBase 0.40.4](https://github.com/pocketbase/pocketbase/releases/tag/v0.40.4).

```powershell
git clone https://github.com/Khk-NL/CueLearn.git
cd CueLearn
uv sync --locked
```

**2 · Start the account service**　Place `pocketbase.exe` in the repository root or `.local/pocketbase/`. Leave this terminal open.

```powershell
.\start-pocketbase.cmd web
```

On first launch, follow the installation link in the terminal to create an administrator. Create a regular learner account in the `users` collection.

**3 · Open the library**　In another terminal at the repository root, run the following command.

```powershell
.\start-web.cmd
```

Visit [127.0.0.1:8012](http://127.0.0.1:8012), sign in with the **learner account** and select the featured video.

<details>
<summary><strong>Use your own videos or prepare extra lessons</strong></summary>

Select **打开视频或音频** to open local media. The browser may ask you to select the file again when you return.

The [extra lessons](resources/samples) include captions and questions about computing, success and oxygen. Supply your own authorized source videos. Install FFmpeg, check the [required filename prefixes](scripts/prepare_web_samples.py), run the command below and restart the web service.

```powershell
uv run python scripts/prepare_web_samples.py "D:\Videos"
```

</details>

## Run the desktop app

Install **Node.js 22, Yarn Classic 1.x** and PocketBase. Run `.\start-pocketbase.cmd` without the `web` argument. In another terminal at the repository root, run the following commands.

```powershell
yarn install --frozen-lockfile
yarn start
```

The first launch downloads resources. Open **语境学习**, enter the PocketBase address printed in the terminal and register or sign in. Windows users can also use the [desktop launcher](start-cuelearn.cmd). See [desktop troubleshooting](docs/desktop-startup.md) for native modules and SDK setup.

> [!NOTE]
> The web and desktop launchers use separate data directories by default. Accounts and progress do not automatically carry over.

## Media and data

- **Playback** uses local files. Saved items include a media fingerprint, title, subtitle text and timestamp. Relink the file when switching devices.
- **AI features** send audio segments for transcription and relevant text for translation, corrections and notebook questions. Check your providers before opening sensitive material.
- **Credentials** belong on your machine or server. Follow the [web configuration guide](backend/README.md) to set up `.local/cuelearn-ai.env`, then run `.\start-web.cmd ai`. On desktop, open **设置 → 服务与资源**.

## Development

| Area | Implementation |
| :--- | :--- |
| [Web client](frontend/src) · [Web service](backend) | React, Vite and FastAPI. PocketBase handles accounts and SQLite stores lesson progress. |
| [Desktop](app/desktop) · [Architecture](docs/architecture-guidelines.md) | Electron, React, IPC and main-process services. |
| [Course API](docs/course-api.md) · [Data model](project-docs/业务模型与数据存储设计.md) | An independent SQLite database for saves, reviews and learning events. Use only in a trusted local environment. |

<details>
<summary><strong>Build commands, tests and course materials</strong></summary>

Install dependencies at the repository root before running these commands.

| Task | Command |
| :--- | :--- |
| Build the web client | `yarn web:build` |
| Start Vite with the backend on port 8012 | `yarn web:dev` |
| Check the desktop app | `yarn lint` · `yarn test:run` |
| Run Python tests | `uv run pytest -v` |

- [Product goals](docs/product-positioning.md) · [Course development](docs/course-learning.md) · [Team workflow](docs/team-development.md)
- Extract the [offline prototype](CueLearn-学习原型.zip) and open `index.html` to explore the flow with synthetic data. See the [prototype notes](docs/prototype-delivery.md).
- [Team roles](project-docs/本周后端任务与分工.md) · [Acceptance tests](project-docs/后端审查与测试验收.md) · [Data collection report](project-docs/业务后端改造与数据采集交付报告.md)

</details>

## Credits and license

CueLearn is a course project by Liang, Zheng, Li, Xiao and Yan, built on [solidSpoon / DashPlayer](https://github.com/solidSpoon/DashPlayer). It retains the upstream copyright notices and is released under the [GNU AGPLv3](LICENSE).

The offline dictionary uses a subset of [ECDICT](https://github.com/skywind3000/ECDICT). [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) schedules vocabulary reviews. Both are MIT-licensed. See [open-source acknowledgments](OPEN_SOURCE_USAGE.md).
