# Changelog

All notable changes to this project are documented in this file.

## [6.13.0](https://github.com/Khk-NL/CueLearn/compare/v6.12.5...v6.13.0) (2026-12-27)


### Features

* add configured web AI and notebook APIs ([03156e2](https://github.com/Khk-NL/CueLearn/commit/03156e25ed01ed142acfe01721718366bb326902))
* add CueLearn browser favicon ([f72b68e](https://github.com/Khk-NL/CueLearn/commit/f72b68ec2335904cbb2eac2b2ef352f969590fe2))
* add interactive gold particles to CueLearn web ([a479d65](https://github.com/Khk-NL/CueLearn/commit/a479d6582cc0b1012bd51010cd516c9108e2e7f2))
* add web subtitle dictionary and contextual collections ([e64bb3a](https://github.com/Khk-NL/CueLearn/commit/e64bb3a4d1e7303d409788e0c9246c76c38f722e))
* combine in-player listening and spaced review with cloud transcript correction ([9ee100a](https://github.com/Khk-NL/CueLearn/commit/9ee100a9524a708d5f2fd7edea35af72e4926194))
* connect desktop learning actions to atomic course capture ([af221c8](https://github.com/Khk-NL/CueLearn/commit/af221c8137b94068d7ddc15c2543ccb591052fa2))
* cut and repair local videos with browser FFmpeg ([96d00f3](https://github.com/Khk-NL/CueLearn/commit/96d00f32b46943eeffa79bf8544dc5aefa97d182))
* generate timed subtitles from uploaded media automatically ([bd4c672](https://github.com/Khk-NL/CueLearn/commit/bd4c67288ce2177ce03a1a4cc98f4a4bb762f3f2))
* guide new learners through their first video lesson ([ed57e87](https://github.com/Khk-NL/CueLearn/commit/ed57e87265f90f398a933fba7cda3905cd836ff8))
* improve CueLearn web onboarding and account flows ([40c2377](https://github.com/Khk-NL/CueLearn/commit/40c237714bacac486c1b71a3a86f419fddafe8ce))
* migrate AI subtitles and notebooks to the web ([598c9fd](https://github.com/Khk-NL/CueLearn/commit/598c9fd7ad997cbf864bce93122de0fa8c41c222))
* **models:** 收紧复习与事件模型的输入边界 ([406b045](https://github.com/Khk-NL/CueLearn/commit/406b045693d1385abf306ae2a10fbe5fb3e37a39))
* persist account-scoped browser watch history ([b9e1767](https://github.com/Khk-NL/CueLearn/commit/b9e1767996e78ec4532f2a4d37ad29179d6cbc78))
* port CueLearn media library and subtitle player to web ([c9b27cc](https://github.com/Khk-NL/CueLearn/commit/c9b27cc827c0afef604b8856b01608b98151624c))
* port vocabulary review and subtitle editing to web ([56a3604](https://github.com/Khk-NL/CueLearn/commit/56a3604c9de8f84dcbe68b941a3f9442243feffb))
* practice listening with word choices and ordering ([a085685](https://github.com/Khk-NL/CueLearn/commit/a0856852a9756039d691012b747b398ab1ba9b88))
* rebuild CueLearn W9 web learning and reporting flow ([3eee248](https://github.com/Khk-NL/CueLearn/commit/3eee24876f265fbcb91452a2183caf806b9c0cd3))
* redesign CueLearn web with a light video showcase and animated learning workspace ([ac54b83](https://github.com/Khk-NL/CueLearn/commit/ac54b83bc6ae9a208fbd14b5e7b252b50e9558b3))
* restore complete subtitle sentences, reuse transcripts and add in-player quizzes with new lessons ([adbd8c1](https://github.com/Khk-NL/CueLearn/commit/adbd8c1623a4d22a78e51caaa94b818d51b1af5b))
* **skill:** 提供五阶段协作流程、契约检查器及评审模板 ([98995a8](https://github.com/Khk-NL/CueLearn/commit/98995a8490e8cff3b7adea301be506e02a40b50c))
* sync web lesson events to PocketBase for course demos ([55ea8d0](https://github.com/Khk-NL/CueLearn/commit/55ea8d0c80faaae5ac8e21ab83c593e357842333))
* **web:** add spaced listening practice, cached vocabulary and Android word merging ([0c4c664](https://github.com/Khk-NL/CueLearn/commit/0c4c66460e34a8ce36201371ea2f5276e2b357f2))
* **web:** merge listening retry practice from PR [#7](https://github.com/Khk-NL/CueLearn/issues/7) ([8fbc935](https://github.com/Khk-NL/CueLearn/commit/8fbc9352f926d79904ef438e8005fba7d24a7d16))
* **web:** 在播放器按首错位置重练原声并隔离长期评分 ([4e23e42](https://github.com/Khk-NL/CueLearn/commit/4e23e422bbb0e44e9f65bf5072b09a71d9c72fe6))
* **web:** 记录首个错位并按字幕行更新纠正状态 ([fb262b8](https://github.com/Khk-NL/CueLearn/commit/fb262b8ed5e62dbb4f0927d58056d0968c8cede9))


### Bug Fixes

* add verified Windows desktop startup launcher ([5f9c168](https://github.com/Khk-NL/CueLearn/commit/5f9c16884badeda9662ffc5c4e10e268efc3c50c))
* display decoded video tracks in local media player ([d8b21c4](https://github.com/Khk-NL/CueLearn/commit/d8b21c4a5623a0595c425b6cfe9ec8c27541e736))
* integrate course model PR and retain strict validation ([5e21bb2](https://github.com/Khk-NL/CueLearn/commit/5e21bb2676c6efe9d488cb6ee0e2a0fb0e9eb24d))
* port upstream subtitle updates and sentence replay ([0e01278](https://github.com/Khk-NL/CueLearn/commit/0e012786775eab7a1ac206b820883c83f355301d))
* preserve course progress across web navigation ([bb9d859](https://github.com/Khk-NL/CueLearn/commit/bb9d859c7d6a84fb8abce1a1b108b010b804f76d))
* require provider-specific credentials for separate AI hosts ([9e5e456](https://github.com/Khk-NL/CueLearn/commit/9e5e4565598d432d6e775cabccbcc656c4c166a0))
* restore course navigation and refresh web workspace ([81e8993](https://github.com/Khk-NL/CueLearn/commit/81e8993c63b09e272d1975c5372f8c89019ac35f))
* restore sample playback and lesson progress contract ([d162a49](https://github.com/Khk-NL/CueLearn/commit/d162a49bd163916916c5fc47ee3dfbb4d578ac70))
* serve the favicon from the web public directory ([3551c26](https://github.com/Khk-NL/CueLearn/commit/3551c2657f0ec7cdf32aa37d6a025443b17d9ad7))
* validate course API requests and isolate acceptance tests ([45bc6b9](https://github.com/Khk-NL/CueLearn/commit/45bc6b95891f0fc7a83ec87e89ae594dde60a189))
* **web:** keep listening tile replacement in place ([eb6504d](https://github.com/Khk-NL/CueLearn/commit/eb6504d9a35792e4f9913f171990d83a531412bf))
* **web:** 补齐内置短课译文以支持无密钥重练并验证样例 ([8d7235b](https://github.com/Khk-NL/CueLearn/commit/8d7235b1273883eef45573980095433627764898))


### Performance Improvements

* stream native audio chunks to speech recognition ([6b79f3a](https://github.com/Khk-NL/CueLearn/commit/6b79f3aebebf5a40391b62d1fddcfedcee0f7458))
* **web:** speed up study navigation and compress the media engine ([3d5c3cc](https://github.com/Khk-NL/CueLearn/commit/3d5c3ccb47381895a5b03c8e077abab04041ce1b))

## [6.12.5](https://github.com/Khk-NL/CueLearn/compare/v6.12.6...v6.12.5) (2026-10-20)


### Features

* add automatic PocketBase startup script ([f4ff765](https://github.com/Khk-NL/CueLearn/commit/f4ff7653b7a58e206d2df5800ed1c90f00910845))
* add course learning API with event collection and reports ([9a6d7ce](https://github.com/Khk-NL/CueLearn/commit/9a6d7cec0a5a135688730547876bc1cbe3ee13a6))
* add PocketBase learning and subtitle notebooks ([6c2d90b](https://github.com/Khk-NL/CueLearn/commit/6c2d90ba41e31bf25192fcc89f1320d72c14fd95))
* add typed course review event API ([8ff37c3](https://github.com/Khk-NL/CueLearn/commit/8ff37c33cada3f89c47e19ca7fd81c060ef62e8b))
* **favourite:** modernize saved moments with card items, refined player controls, and clean filter bar ([53560ea](https://github.com/Khk-NL/CueLearn/commit/53560ea4bfb721bdc7cd4a2808e08148a9fd1c20))
* implement typed course review event API ([471fbd2](https://github.com/Khk-NL/CueLearn/commit/471fbd2bd7703897c77a1fbc51648391e26504e2))
* link notebook claims to subtitle citations ([ddb9550](https://github.com/Khk-NL/CueLearn/commit/ddb9550e7ee6037fbb843da4cb2081f61c8c445c))
* **log:** 转录任务补 done/cancelled/failed 收尾日志 ([1dec5de](https://github.com/Khk-NL/CueLearn/commit/1dec5dec3926d54cd08ea129ad54ebff79ebebca))
* manage notebook video sources ([cc343f9](https://github.com/Khk-NL/CueLearn/commit/cc343f98c5b9f48484298d0e25f2c9576f0b6b2b))
* merge CueLearn learning system into main ([e04bd24](https://github.com/Khk-NL/CueLearn/commit/e04bd24f17358c3651958f1d3647f0796f833c75))
* **observability:** 加固日志证据链，崩溃与后台任务可通过 grep 完整还原 ([1ed5291](https://github.com/Khk-NL/CueLearn/commit/1ed5291226e0651e70e00a373618f4e255909f85))
* **player:** add 3-track subtitle pills with source chinese toggle ([7e82072](https://github.com/Khk-NL/CueLearn/commit/7e8207238010e32a68342156267e1570f17240fb))
* **player:** modernize bottom control bar and refine slider interaction ([70ae2f2](https://github.com/Khk-NL/CueLearn/commit/70ae2f226408a1ef42681043138d0266b7a1755e))
* **player:** refine control box, hero card progress, and modern dark tooltips ([1d673cf](https://github.com/Khk-NL/CueLearn/commit/1d673cfb67d57d45daa66cedbdd0c2c52b7b3ef0))
* **player:** 优化训练模式交互与持久化配置并重构胶囊控制条 ([ebec2f3](https://github.com/Khk-NL/CueLearn/commit/ebec2f38627f0affa10eb46e8083196fdefc74f2))
* **player:** 升级 react-virtuoso 至 4.18.12 并优化虚拟列表配置 ([98fb577](https://github.com/Khk-NL/CueLearn/commit/98fb577a259d527d5ea87137b44e813d16a214a5))
* **player:** 实现主字幕区动态环境光贯通与毛玻璃质感 ([6043d15](https://github.com/Khk-NL/CueLearn/commit/6043d150f828c03662f2ace410a74c579a4891f7))
* **player:** 播放卡死改为统一提示，支持跳转换页或暂时忽略当前视频 ([5cd14b3](https://github.com/Khk-NL/CueLearn/commit/5cd14b305957189a2d80a23003428f4f91bc9cff))
* **player:** 新增训练模式：常开逐句循环、影子跟读、跳过句间空隙与暂停回退句首 ([caab56a](https://github.com/Khk-NL/CueLearn/commit/caab56a82694a3d3594ab646906b0980dc1b960d))
* **player:** 格式兼容改为乐观播放，播放失败或疑似无声时才引导转换 ([f938368](https://github.com/Khk-NL/CueLearn/commit/f9383684c79c9ae35f704cf666ee4d0a31419214))
* **player:** 训练模式句末过渡跟随"跳过句间空隙"开关 ([77deb7a](https://github.com/Khk-NL/CueLearn/commit/77deb7a87fc0b65cf11b827c4ea8baaf56788254))
* **player:** 重构主字幕区布局与极简悬浮控制栏 ([b424c17](https://github.com/Khk-NL/CueLearn/commit/b424c17fbc984edcfb51b813ab7df072d2cbac4a))
* **player:** 鼠标点击后自动让非输入类元素失焦，避免焦点残留导致快捷键冲突 ([1e06171](https://github.com/Khk-NL/CueLearn/commit/1e0617106856277283fd4c0f1724a1bb69e6900b))
* **podcast:** 彻底重构播客模式视觉与沉浸式字幕流体验 ([bca941f](https://github.com/Khk-NL/CueLearn/commit/bca941f9e47d2994798cbd37c8fdbbeda295a3ed))
* Qwen3.5 本地大模型下载接入国内镜像 ([81eccff](https://github.com/Khk-NL/CueLearn/commit/81eccff7a65697c587625b98c3bb65bb57aae010))
* **settings:** add skeleton loading and enhance storage usage UI ([6ad2880](https://github.com/Khk-NL/CueLearn/commit/6ad2880f03808f705e51474458615e44ccfa6718))
* **settings:** optimize storage usage skeleton and visual UI ([a28834e](https://github.com/Khk-NL/CueLearn/commit/a28834ef71d184edbeccacc93d1c2f46b03e7900))
* **settings:** redesign about page with theme logo, quick action links, and i18n copy ([de2591c](https://github.com/Khk-NL/CueLearn/commit/de2591c5faa8f0aaa11a35bc12cb0fd1b6569726))
* **settings:** redesign settings layout with floating sidebar and breadcrumb navigation ([ab3f44a](https://github.com/Khk-NL/CueLearn/commit/ab3f44a2d1204dce2ff7f3b1cfba6528b5578d9d))
* **settings:** redesign shortcuts page with grouped cards, key search, and interactive record dialog ([44b3634](https://github.com/Khk-NL/CueLearn/commit/44b363483fb5d8a411c54c2f14d37bbd98a46309))
* **settings:** refine offline model cards, manual guides, and smooth alert dialogs ([4552a94](https://github.com/Khk-NL/CueLearn/commit/4552a942a88114144f1320e7f27a1228cb717df5))
* **settings:** standardize settings pages with card sections, rows, and loading skeletons ([5d0297f](https://github.com/Khk-NL/CueLearn/commit/5d0297fe3eff6a834ddee8af5517301c171232f6))
* **settings:** 优化关于页面排版，重构新版本发现与更新日志展示体系 ([f3ea794](https://github.com/Khk-NL/CueLearn/commit/f3ea7940c276a3caf71896ecdbb826139df92c6f))
* **settings:** 重构关于与更新页面并合并至设置中心 ([737ffb2](https://github.com/Khk-NL/CueLearn/commit/737ffb2a8826315b7eb2df57fd38807a648f2b71))
* **settings:** 重构关于与更新页面并合并至设置中心 ([8a41f0b](https://github.com/Khk-NL/CueLearn/commit/8a41f0b2cf0f2e49704b9e1025d87d75a9492d55))
* **settings:** 重构外观设置卡片、分段字号选择器与实时字幕预览视口 ([cc9e632](https://github.com/Khk-NL/CueLearn/commit/cc9e63212d3e125bf315f6a10a5b6a236199de05))
* **settings:** 重构本地模型卡片交互与文案 ([efbcf5e](https://github.com/Khk-NL/CueLearn/commit/efbcf5e4850ac826b181422fcc6efe7b48b31f5e))
* **storage:** 设置页存储用量升级为分类环形图统计 ([11411f6](https://github.com/Khk-NL/CueLearn/commit/11411f6efa8cb9e5ee6fb99cbfbcdcea14820acb))
* **storage:** 设置页存储用量升级为分类环形图统计 ([ae40f9e](https://github.com/Khk-NL/CueLearn/commit/ae40f9e24d505ade6eb54fede13e68d9560b3c3c))
* **transcript:** redesign subtitle workspace with card sections, badge statuses, and clean layout ([5b1803e](https://github.com/Khk-NL/CueLearn/commit/5b1803eeaccee660b9c563819abe70d64dfaf87a))
* **transcript:** 增量字幕复用已构建句子跳过解析并处理会话结束回退 ([7ccc7d3](https://github.com/Khk-NL/CueLearn/commit/7ccc7d32dbe6ff62df8bc7883a5d3c6d1fddf7d0))
* **transcript:** 支持增量字幕转录，按播放位置就近调度块优先级 ([cc48626](https://github.com/Khk-NL/CueLearn/commit/cc48626cb840b312e1fea67b1db75c3f5b0aecfd))
* **transcript:** 统一增量转录为虚拟 SRT 管道，支持翻译调度 ([023025f](https://github.com/Khk-NL/CueLearn/commit/023025f75971585b3099267de41e483d637f2c67))
* **transcript:** 转录剩余块按播放位置逐轮重排，跳转可改变优先级 ([0783dea](https://github.com/Khk-NL/CueLearn/commit/0783deabe39b041d7bb5eabb0fc0fef3ea0fb95e))
* use FSRS for contextual word review ([7023f31](https://github.com/Khk-NL/CueLearn/commit/7023f311208913c2b0e539ec05bbf618f33a3455))
* whisper.cpp 无核显时静默回退 CPU 并记录 warn 日志 ([1d77d98](https://github.com/Khk-NL/CueLearn/commit/1d77d981e6b2325d0f9c57b1096fa18769d344c5))
* whisper.cpp 运行时支持本地源码构建兜底 ([84165ce](https://github.com/Khk-NL/CueLearn/commit/84165ce953ef8752aa0332b0d31f27822faa95aa))
* 为 Linux 新增 AppImage 安装包 ([edf5544](https://github.com/Khk-NL/CueLearn/commit/edf55444e299e181a6c75df31280cbaa6bf844b1))
* 为 Linux 新增 AppImage 安装包 ([957f2df](https://github.com/Khk-NL/CueLearn/commit/957f2df4ae11608f628029a1e774e6abb9d3ec9d))
* 云端 AI 接入支持厂商预设与多种 API 格式 ([5d45565](https://github.com/Khk-NL/CueLearn/commit/5d4556520d3edc1617c791d697b7d0e60d582241))
* 云端 AI 接入支持厂商预设与多种 API 格式 ([59a5bc2](https://github.com/Khk-NL/CueLearn/commit/59a5bc24ecb764de20730183f177db9f99f31c4e))
* 云端或本地增强不可用时自动回退到基础资源 ([96d4d53](https://github.com/Khk-NL/CueLearn/commit/96d4d533ca6121b3fd034346e4a7e2aca66147d6))
* 云端接口地址改为完整 base URL 直存并迁移历史配置 ([87b72fd](https://github.com/Khk-NL/CueLearn/commit/87b72fd0129b5e6c4aa7fb47668ee23ef70dfaa8))
* 修复名单持久化到数据库、按组展示、整批探测与强制修复 ([0ac29b0](https://github.com/Khk-NL/CueLearn/commit/0ac29b07ca9e966e43df97b43d3f62fb9f188a70))
* 修复记录持久化到 dp_repair_task，修复页面改为读记录表 ([61ad921](https://github.com/Khk-NL/CueLearn/commit/61ad921ca1a1cc1cb87a0f6ccf4521db4fc3e192))
* 修复页面接管从播放页发起的修复任务 ([b3b440a](https://github.com/Khk-NL/CueLearn/commit/b3b440a5b9aebe5dc25b80997b336873d0b3c745))
* 内置离线词典数据，未配置密钥也能查词 ([2fab004](https://github.com/Khk-NL/CueLearn/commit/2fab00452f2d39add8d863891eced1347d6480a9))
* 内置离线词典数据，未配置密钥也能查词 ([cf7c916](https://github.com/Khk-NL/CueLearn/commit/cf7c9164d65da74ec10e363dd9a11e108ed433f3))
* 厂商预设改为弹窗选择且只回填接口地址与 API 类型 ([5f89854](https://github.com/Khk-NL/CueLearn/commit/5f89854e6fd51639e3a8aa9b092ed12ceae55e8f))
* 句型学习报错中文化并给出重配引导 ([37bdf5a](https://github.com/Khk-NL/CueLearn/commit/37bdf5a92096ad42fdd69aa1f5f645783a5847a6))
* 字幕可疑检测与生成字幕引导提示 ([a22c938](https://github.com/Khk-NL/CueLearn/commit/a22c938dad22cdb6adac7a7a27f0853650f02bd8))
* 字幕可疑检测与生成字幕引导提示 ([a9d1b4b](https://github.com/Khk-NL/CueLearn/commit/a9d1b4bd3a3aa6c6cb9e458b569f0aac74ce0617))
* 字幕工具支持按前后行数读取并为搜索附带上下文 ([163d9d8](https://github.com/Khk-NL/CueLearn/commit/163d9d8046ad1778acdaca928b85d257f2eedbb7))
* 字幕胶囊右端新增整句学习开关按钮 ([4a0ee3e](https://github.com/Khk-NL/CueLearn/commit/4a0ee3e0e584e17e8398bf6ef159d2e209bc0010))
* 引导完成后按 GPU 优先切换识别引擎 ([67db347](https://github.com/Khk-NL/CueLearn/commit/67db347eebd825b8c19f85649fad093a0e68fa7e))
* 引导页下载页补返回按钮，保存位置页重排 ([b93cb6f](https://github.com/Khk-NL/CueLearn/commit/b93cb6f243ee13b60735494613f9d6b08ade77f5))
* 引导页完成页撒花改用 canvas-confetti ([3ffca06](https://github.com/Khk-NL/CueLearn/commit/3ffca06218919f2d2d77b5f5827f14906cb7b6c9))
* 引导页恢复三屏：选择保存位置 → 下载运行环境 → 完成页 ([973cd2b](https://github.com/Khk-NL/CueLearn/commit/973cd2b336432ae370392da53b7c0e6486185297))
* 引导页收敛为一屏全屏下载页，去掉步骤编号 ([8b56045](https://github.com/Khk-NL/CueLearn/commit/8b56045de334198ccc21fbfcc6b696dbc138a466))
* 引导页改为先选方案、最后统一下载离线模型 ([e3501f0](https://github.com/Khk-NL/CueLearn/commit/e3501f00a3aa2466e7d2b704b380c26985c618b2))
* 引导页档位建议纳入 GPU 加速探测 ([a3e740e](https://github.com/Khk-NL/CueLearn/commit/a3e740ee3e0ab3f718fe88ec6e89e6676d141302))
* 引导页第二步补充「内置词典」条目，暗示查词开箱即用 ([6369c35](https://github.com/Khk-NL/CueLearn/commit/6369c35cf608147ad54bccc6a59d9cb13b9226cd))
* 引导页简化为两步：选位置 + 下载一个离线资源包 ([b9b2f75](https://github.com/Khk-NL/CueLearn/commit/b9b2f75e6c96b3754e20e6e4861a830b43688c50))
* 引导页翻译配置改为三档方案，并按电脑配置给出建议 ([a988cf6](https://github.com/Khk-NL/CueLearn/commit/a988cf684eb139f399f53667ef5c7887bb7d2c59))
* 手动下载独立成一页，切换前先中断正在进行的下载 ([44f6a28](https://github.com/Khk-NL/CueLearn/commit/44f6a2821d23615958dac21cb00efb4ba7eacae1))
* 接口地址拆成基础地址与版本路径两个输入框 ([723cf91](https://github.com/Khk-NL/CueLearn/commit/723cf91523404310684cea26b7891f2b2cb1dc2b))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([825f531](https://github.com/Khk-NL/CueLearn/commit/825f531988e268bf385a699b4ffd8c7c90d265b8))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([a3213e7](https://github.com/Khk-NL/CueLearn/commit/a3213e702c207b6f8f6def8c04d4d3c67456f0f8))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([a3213e7](https://github.com/Khk-NL/CueLearn/commit/a3213e702c207b6f8f6def8c04d4d3c67456f0f8))
* 整句学习入口按钮化与字幕工具读取方式重做 ([3039877](https://github.com/Khk-NL/CueLearn/commit/3039877ca0f6ae99c3a153fd6904273e7b6f318c))
* 整句学习句带出中文译文，意群改用主舞台下划线标记 ([9c6c61b](https://github.com/Khk-NL/CueLearn/commit/9c6c61b12b802d685e45809ca58c524f482d4999))
* 整句学习页重做，解析按需触发并接入本地词典选词 ([e458713](https://github.com/Khk-NL/CueLearn/commit/e458713bdcae8efb59c536e0e0e01fc2916c0efe))
* 整句讲解不可用时置灰解析与对话入口 ([45e3299](https://github.com/Khk-NL/CueLearn/commit/45e3299dc12e5d3954c5da1844035902d5ea8ebe))
* 整句讲解改为单下拉选择，词典文案点明内置词库规模 ([461614d](https://github.com/Khk-NL/CueLearn/commit/461614d9d5921671fedab5ff91e71a46f5341a82))
* 新增 OPUS-MT 轻量翻译引擎（en→zh） ([e467356](https://github.com/Khk-NL/CueLearn/commit/e467356853ff7350a9f2d720c7adda5a0e351478))
* 新增「修复播放问题」一键修复流程，并校验修复产物确实可播 ([b261b08](https://github.com/Khk-NL/CueLearn/commit/b261b080e424ca73089bde9c0a20a92a31945cd9))
* 新增「修复播放问题」一键修复流程，并校验修复产物确实可播 ([6979625](https://github.com/Khk-NL/CueLearn/commit/697962562435e97ed784615603bb2f4ac3ce8277))
* 新增「服务与资源（预览）」设置页，把本地资源合并成一个资源包 ([a1e83c0](https://github.com/Khk-NL/CueLearn/commit/a1e83c0b9542527e14bd9a3880898831205eafb1))
* 新增云端接口地址迁移，把老版本的 /v1 写入用户配置 ([2760870](https://github.com/Khk-NL/CueLearn/commit/27608702513aff7a46bbf03754a9d48cdc0034ba))
* 新增播放能力学习缓存，跨平台白名单误判可自愈 ([a87625d](https://github.com/Khk-NL/CueLearn/commit/a87625def031bbb505a5146f4ce2026475a44908))
* 新增视频学习词汇管理与编辑功能 ([6172cf6](https://github.com/Khk-NL/CueLearn/commit/6172cf6ca76dd2695cecacb94bf1e4c6a29ab58a))
* 新增首次使用引导，字幕翻译与查词可交叉配置本地或云端引擎 ([4cab6a0](https://github.com/Khk-NL/CueLearn/commit/4cab6a00ce522852c0b44105203ea70591b22618))
* 本地增强与运行资源包补上资源体积 ([47fdd7c](https://github.com/Khk-NL/CueLearn/commit/47fdd7c7561e6d151e0a99c24d73c1c7afc46d25))
* 本地增强显示具体模型名，当前使用总览同步带上 ([56fe775](https://github.com/Khk-NL/CueLearn/commit/56fe77521507b0d0b8e9794d86f25f4875b2e98f))
* 本地增强补上本机硬件提示，说明它对内存与算力的要求 ([be4c762](https://github.com/Khk-NL/CueLearn/commit/be4c76204518432844a450bada3de870c2f0a6a8))
* 本地字幕批量翻译改为紧凑行式输出 ([83e5685](https://github.com/Khk-NL/CueLearn/commit/83e56855a6626c234dc8d661cfc0fcf7950c4bb6))
* 本地字幕翻译改为源文锚定填槽解码 ([9635460](https://github.com/Khk-NL/CueLearn/commit/9635460d3b0ec977448b3aa7b31b38ab746b30dd))
* 本地字幕翻译缓存键编入策略版本 ([a262ccf](https://github.com/Khk-NL/CueLearn/commit/a262ccfc4d3a0c1e66ee14729f4331c636729a39))
* 本地字幕识别新增 whisper.cpp 核显引擎并可切换 ([d2424ab](https://github.com/Khk-NL/CueLearn/commit/d2424ab86215e177090cb4725b7a6bbdb60b7e43))
* 本地字幕识别新增 whisper.cpp 核显引擎并可切换 ([558afbb](https://github.com/Khk-NL/CueLearn/commit/558afbbebfd30292da1f2f41e156c9a36f2ca357))
* 本地引擎启用时后台预加载模型并常驻内存 ([63207ff](https://github.com/Khk-NL/CueLearn/commit/63207ffda1c38e9f8b4506db282f8d4ecdc4c279))
* 本地快速翻译模型下载接入国内镜像 ([320eb7e](https://github.com/Khk-NL/CueLearn/commit/320eb7e36b29391c35a59c2a28ee867022f6ed63))
* 本地模型字幕翻译与词典查询（仅 Mac） ([93efada](https://github.com/Khk-NL/CueLearn/commit/93efadaef218bf3ac9c5ac4e3b4a6c2fbce1800f))
* 本地模型字幕翻译与词典查询（仅 Mac） ([d7d817c](https://github.com/Khk-NL/CueLearn/commit/d7d817c52661e3e298359aa26bf6676c5b7c10a2))
* 本地模型推理放开为全平台 ([c942b5d](https://github.com/Khk-NL/CueLearn/commit/c942b5d03be4c194b29e5b840b3741bccf1f32ce))
* 本地模型推理放开为全平台 ([4f13b52](https://github.com/Khk-NL/CueLearn/commit/4f13b529e8f1231e1d87e9bb4d1b45234f7a7e88))
* 本地模型测速改为稳态测试，不再冷加载 ([fd91d14](https://github.com/Khk-NL/CueLearn/commit/fd91d14eb2efe43acc825f1f8074eb5c3bc67933))
* 本地轻量翻译模型（OPUS-MT）合入 main ([167f203](https://github.com/Khk-NL/CueLearn/commit/167f203b0058439723b4bc5bc0dcf7f5880aaec9))
* 模型下载新增国内镜像与可达性探测回退 ([c788267](https://github.com/Khk-NL/CueLearn/commit/c788267d0c907b327b93def50e870d4571e96c48))
* 模型下载源改用 ModelScope 优先，归档补充 SHA256 校验 ([178ee7b](https://github.com/Khk-NL/CueLearn/commit/178ee7b13f5c93beebd9c37244a4a15a4ad74a14))
* 第二地址框改为完整请求路径覆盖 ([011d04c](https://github.com/Khk-NL/CueLearn/commit/011d04c3d7b756e0633bc22a1e9cb72baf671ab6))
* 翻译风格固定展示实际生效的提示词，非自定义时只读 ([7bafa37](https://github.com/Khk-NL/CueLearn/commit/7bafa37f74b88c065bf2d95294d44b8a5ca4a978))
* 老用户升级后自动沿用 sherpa-onnx CPU 识别引擎 ([08fd2f1](https://github.com/Khk-NL/CueLearn/commit/08fd2f196475fc46737b037e3194d496513f8c08))
* 能力图标按当前配置点亮，悬停改用浮层提示 ([78c0d52](https://github.com/Khk-NL/CueLearn/commit/78c0d52b1aa652fbfb49446fb90fcee9971d26ef))
* 设置页「本地快速翻译」补齐手动下载教程 ([ba479f7](https://github.com/Khk-NL/CueLearn/commit/ba479f7f62f1bfbd17171205fa40b777caa081e2))
* 设置页新增「当前使用」总览，下拉按档位分组 ([dd1295e](https://github.com/Khk-NL/CueLearn/commit/dd1295e063d2ceddaeebb4c0dcf31b4729f84854))
* 词典弹窗星标支持取消收藏，点击切换生词表收录 ([405d317](https://github.com/Khk-NL/CueLearn/commit/405d3173e5fcc4db46d5a8dc358df71c0b015853))
* 词汇工坊支持删除学习片段 ([41cf49e](https://github.com/Khk-NL/CueLearn/commit/41cf49ede83f906ee08c312a121f37052bee98e8))
* 词汇工坊支持删除学习片段 ([77c6626](https://github.com/Khk-NL/CueLearn/commit/77c66266daaf7aefe85ee8957bff9a38999af9a1))
* 资源包手动下载教程改成三步式，增强模型与查词文案说清楚定位 ([9a5cd7d](https://github.com/Khk-NL/CueLearn/commit/9a5cd7d44a6887f750b892bdf35976ac1ee2307c))
* 迁移失败进入启动恢复页，支持重试与重置 ([15c4526](https://github.com/Khk-NL/CueLearn/commit/15c4526faf43e8ab1573d47dbf90afc06cc54da3))
* 重构「服务与模型」设置页，隐藏技术细节并支持按模型测试云端连通性 ([0546319](https://github.com/Khk-NL/CueLearn/commit/054631955d01d1c6fcb07397fa117c8d975272a5))
* 重置数据库增加二次确认弹窗 ([1fd6131](https://github.com/Khk-NL/CueLearn/commit/1fd61310165dd733675eec86379440aa2722e74a))
* 重置数据库增加二次确认弹窗 ([41ddeeb](https://github.com/Khk-NL/CueLearn/commit/41ddeeb472f7ad898e1937cbc64db987b5a285c6))


### Bug Fixes

* ask for local word import once per account ([f9c3994](https://github.com/Khk-NL/CueLearn/commit/f9c399491600575353e00c7e3067b64e10315e01))
* **ci:** Node 版本改为 22.x，满足 npm-run-all2 的引擎要求 ([a93d7d8](https://github.com/Khk-NL/CueLearn/commit/a93d7d8d2f5a8680bc170d4ff6b2dca310642314))
* **ci:** release-please 改用纯版本号 tag ([91ae929](https://github.com/Khk-NL/CueLearn/commit/91ae9297460684076a4cdecdc6fbc3d6045291a8))
* **ci:** release-please 改用纯版本号 tag，匹配既有 v6.x.x 命名 ([5281eca](https://github.com/Khk-NL/CueLearn/commit/5281eca803544638ed4940935f108bc6108a08a5))
* **ci:** 发版构建改为 workflow_call 链式调用 ([1cdf4cb](https://github.com/Khk-NL/CueLearn/commit/1cdf4cb96f3d78e5f879b62a313491e59b6c4e3d))
* **ci:** 发版构建改为 workflow_call 链式调用 ([01101a7](https://github.com/Khk-NL/CueLearn/commit/01101a7344dd7a9df7487f664d49177f27631f22))
* **ci:** 构建进程放宽 Node 堆上限，防 Vite 构建 OOM ([fa8af50](https://github.com/Khk-NL/CueLearn/commit/fa8af50da3796f3c2dc4530ec97d5257c1f93a75))
* **ci:** 构建进程放宽 Node 堆上限至 4GB，防 Vite 构建 OOM ([9470aeb](https://github.com/Khk-NL/CueLearn/commit/9470aeb255bc4abb198593db227602c056758c39))
* extract Windows runtime archives without zx shell quoting ([a4bb67b](https://github.com/Khk-NL/CueLearn/commit/a4bb67b048ff68868acb6991be716851cf7b8860))
* **favourite:** allow space key for global play-pause and wrap long subtitles naturally ([60466d1](https://github.com/Khk-NL/CueLearn/commit/60466d1654aee28a353a27b5e4d3163bd5f3ee2c))
* **favourite:** prevent text jumping by stabilizing highlighted sentence layout and font weight ([af82935](https://github.com/Khk-NL/CueLearn/commit/af829356e4f7ea7a5be2b1aebdc90d3803774eb7))
* **favourite:** restore natural inline text flow for subtitle context ([90d051c](https://github.com/Khk-NL/CueLearn/commit/90d051c72b107480b9040a06e4acc126a4498b82))
* **ffmpeg:** 归一化 ffprobe 返回的字符串时长 ([93e591b](https://github.com/Khk-NL/CueLearn/commit/93e591b77b08b1e4ecc0f0adb452c58df272c149))
* **file-browser:** 修复视频缩略图因 setTimeout 竞态导致透明不显示 ([9a673b8](https://github.com/Khk-NL/CueLearn/commit/9a673b8e4049d6be78013bc3a37a95e1e109cbb3))
* Linux 打包命名统一为 dashplayer 以匹配窗口身份 ([06fed72](https://github.com/Khk-NL/CueLearn/commit/06fed72ce2093cc692c1f2e03c069a2b43bbb709))
* Linux 打包命名统一为 dashplayer 以匹配窗口身份 ([bb23114](https://github.com/Khk-NL/CueLearn/commit/bb23114fa9c27b2175475c8c6ad65e5942371637))
* **log:** Error 序列化保留 statusCode 与 responseBody ([782d7f3](https://github.com/Khk-NL/CueLearn/commit/782d7f313761e4be2d00aa37505cc1f208e3d04b))
* **log:** 周报问题修复——日志降噪、转录收尾、Error 证据与两处坏味道 ([b2f473c](https://github.com/Khk-NL/CueLearn/commit/b2f473ce7086c46de1de4da8b292822f1f2b401f))
* **log:** 转录需求上报失败不再静默吞掉 ([3e6c744](https://github.com/Khk-NL/CueLearn/commit/3e6c7444f9d6fad6e302335962ad5906357927f5))
* **log:** 降噪播放 ready 回调与字幕翻译回推链路日志 ([f035743](https://github.com/Khk-NL/CueLearn/commit/f0357432ee9d67e59be2e3a559626d05f58e9fbe))
* **models:** 必需条目按路径存在性检查，修复 Sherpa 已装模型被误报损坏 ([c074b51](https://github.com/Khk-NL/CueLearn/commit/c074b5195a169e5618938acc8649b594b130e733))
* **observability:** 取消判定只按异常类型名，ffmpeg 失败收敛为网关单点记录 ([9ecdb0a](https://github.com/Khk-NL/CueLearn/commit/9ecdb0a58752204706fab739210a3b385bc6a5ca))
* parakeet-cli 单独空格 token 不再导致识别失败 ([2a94f28](https://github.com/Khk-NL/CueLearn/commit/2a94f28f309a09e6235f2bd804eee30d1b641892))
* **playable:** restore click-to-pronounce on text while supporting drag selection ([2ae4492](https://github.com/Khk-NL/CueLearn/commit/2ae44920da6d8050dbf9b339d3fd4ef20c936fc2))
* **player:** refine fullscreen subtitle style and hidden english placeholder UX ([86fada4](https://github.com/Khk-NL/CueLearn/commit/86fada449dd167938eb43d3736ca2156cdcccbd1))
* **player:** 优化字幕虚拟列表滚动与安全边界检测机制 ([20f1a71](https://github.com/Khk-NL/CueLearn/commit/20f1a71fa5c435951ede1f0779dfbe8eea93a977))
* **player:** 优化播放异常与卡死提示文案，从用户视角统一引导 ([159f243](https://github.com/Khk-NL/CueLearn/commit/159f243fede959e36e742fcb8b25e169d05aa580))
* **player:** 修复增量字幕生成下的列表滚动与定位异常并调优字体 ([b618e86](https://github.com/Khk-NL/CueLearn/commit/b618e86cb1673858641931ae66522b5cc2468cba))
* **player:** 修复播客模式跳转、播放按钮正圆与字幕轨道多选 ([3c5e8da](https://github.com/Khk-NL/CueLearn/commit/3c5e8da7bad080c4fc906981c52c7bcc11ea6018))
* **player:** 修复播客模式退出画面消失与小窗滚动对齐问题 ([a160be7](https://github.com/Khk-NL/CueLearn/commit/a160be7dfeb2227e81b1009c55a03109bf7bd398))
* **player:** 修复播放异常弹窗中操作按钮的排版与对齐样式 ([acb8492](https://github.com/Khk-NL/CueLearn/commit/acb8492d37d240e22685fbd9bfe82fa9e8533759))
* **player:** 视频播放推进至视口内时自动解除浏览模式并优化侧边排版 ([41fd850](https://github.com/Khk-NL/CueLearn/commit/41fd850eaafc5feb27601dcc0c3a932e09ddbfd8))
* **player:** 转录按钮不再订阅高频播放时钟，消除每帧重渲染与日志刷屏 ([fc2408b](https://github.com/Khk-NL/CueLearn/commit/fc2408b2732db27a463965fed4f14a55b67bcd40))
* **player:** 重构字幕滚动容器用户输入中断与同步逻辑 ([b12f583](https://github.com/Khk-NL/CueLearn/commit/b12f583501990bbcff189cf4603b86d18ff81ff6))
* **preload:** 补充 SimpleEvent 类型导入，修复存量 tsc 报错 ([a6c754a](https://github.com/Khk-NL/CueLearn/commit/a6c754a4ade63c37902f90c9e304e63c8ea52d11))
* **settings:** 修正关于页面标题居中问题 ([e6ce30f](https://github.com/Khk-NL/CueLearn/commit/e6ce30f06d54d3e713514192a5b972fad8c4708c))
* show one due review card at a time ([3865333](https://github.com/Khk-NL/CueLearn/commit/386533307a4ecad6fda01aedcde6f4fd610f4403))
* stabilize CueLearn learning flows and refresh docs ([687abbf](https://github.com/Khk-NL/CueLearn/commit/687abbf300bcb18998ddce8e8bd6e6ac04688b92))
* **storage:** 恢复抽象存储类的 [@injectable](https://github.com/injectable) 注解，修复容器解析崩溃 ([a92eb7a](https://github.com/Khk-NL/CueLearn/commit/a92eb7a6145f9bd8618f2da64c2d6e0b5670bcb9))
* **training:** 训练开关收敛到 trainingStore 持久化，模式命令统一走 PlayerActions ([bcb699f](https://github.com/Khk-NL/CueLearn/commit/bcb699f6035f0b3a17dd8a443d1320c3fd0c8dca))
* **transcript:** 播放位置需求上报按识别块边界去重，消除稳态盲轮询 ([9a3ae7f](https://github.com/Khk-NL/CueLearn/commit/9a3ae7f7e5671d07c9cc83b336f1c71106e3dda6))
* **translatable-line:** allow natural word wrapping by replacing whitespace-pre with whitespace-pre-wrap ([0b9b854](https://github.com/Khk-NL/CueLearn/commit/0b9b8549490369754609cd1d22024d6a6f734775))
* **translation:** 调度器按句子稳定坐标分批，修复增量字幕翻译窗口错位 ([80289c8](https://github.com/Khk-NL/CueLearn/commit/80289c8196c2311f9bab8437a4ab5dc8b676716e))
* **update-check:** ETag 条件请求省限额，开发环境跳过检查，失败原因错误码化 ([2ce4b9b](https://github.com/Khk-NL/CueLearn/commit/2ce4b9b0f76f8a3c5283b6f4f0d1410afc1b51c6))
* **update-check:** ETag 条件请求省限额，开发环境跳过检查，失败原因错误码化 ([fa053f9](https://github.com/Khk-NL/CueLearn/commit/fa053f99c88f60404181174878efb6462ea3bd8c))
* **vocabulary-studio:** import missing cn utility function ([2509c18](https://github.com/Khk-NL/CueLearn/commit/2509c1816eb6c44ee25b035fce9595da85350323))
* whisper 异常退出时翻译退出码并探测缺失的运行库 ([2c1a26b](https://github.com/Khk-NL/CueLearn/commit/2c1a26b8bb8f0c6a74b612dd86bfc2d4e5767105))
* whisper 异常退出时翻译退出码并探测缺失的运行库 ([fdde32b](https://github.com/Khk-NL/CueLearn/commit/fdde32b873ad8cc290ec4cf1be8af2f85a861701))
* whisper.cpp 运行时按平台取资产扩展名，CI 缺资产时显式失败 ([869d2bb](https://github.com/Khk-NL/CueLearn/commit/869d2bb2a22daabc1b6568caa0780e21da49f1a6))
* Windows whisper 运行时零外部依赖（静态 CRT + 随包 DLL） ([0449d20](https://github.com/Khk-NL/CueLearn/commit/0449d2020203b2bd954bdcac93a52298ff6b360a))
* Windows whisper 运行时零外部依赖（静态 CRT + 随包 vcomp140/vulkan-1） ([f5ef786](https://github.com/Khk-NL/CueLearn/commit/f5ef7867148d6f089acfddef9e3e6688af08fe2f))
* 云端模型占用改为按引擎配置现算并实时反馈 ([36a3e94](https://github.com/Khk-NL/CueLearn/commit/36a3e942a686c185be7b3652ed4b5414603c9527))
* 云端模型清单允许清空，且不再连带拒掉无关偏好的保存 ([84522b3](https://github.com/Khk-NL/CueLearn/commit/84522b3ff33401f87da8d5d7c4510ea5453e40ef))
* 仓储层单词精确匹配替换未转义的 LIKE ([d33b7e6](https://github.com/Khk-NL/CueLearn/commit/d33b7e6f1120bcb0802de90d650c595e6800f1c7))
* 修 whisper.cpp 运行时 Vulkan 目标的工具链（glslc 与 SPIRV-Headers） ([b5d92f5](https://github.com/Khk-NL/CueLearn/commit/b5d92f59cef22b245074aa5fcf6e4e4967865469))
* 修 whisper.cpp 运行时 Vulkan 目标的工具链（glslc 与 SPIRV-Headers） ([33ba8d4](https://github.com/Khk-NL/CueLearn/commit/33ba8d434bc5e377f9e7cf6e7b5b42b2059b5a58))
* 修复 FFmpeg 转码兼容性问题并重构字幕提取选流 ([58329fe](https://github.com/Khk-NL/CueLearn/commit/58329fe57e7bc85f67465987124ec8c2cab8d79c))
* 修复 FFmpeg 转码兼容性问题并重构字幕提取选流 ([29d8bbc](https://github.com/Khk-NL/CueLearn/commit/29d8bbc804caac4aebde96cbd5b7b73e6c6ee69c))
* 修复 issue 模板 frontmatter、日志路径指引，移除无效的 requiredHeaders ([3423d15](https://github.com/Khk-NL/CueLearn/commit/3423d1543ec0060495baa65ee0b56c5f313e0fd1))
* 修复 TagSelector autoFocus 与 SpeedSlider 可变声明两处 lint error ([4aefef7](https://github.com/Khk-NL/CueLearn/commit/4aefef73701741b2b02ed08b8629f7d6142d1bf8))
* 修复产物先写临时文件再改名，避免写在中途的产物被播放与探测选中 ([c6030ed](https://github.com/Khk-NL/CueLearn/commit/c6030ed1307403836fc0efc3012769e67eeca971))
* 修复名单添加文件时放行全部媒体格式，不再只让选 mkv ([ff4fbab](https://github.com/Khk-NL/CueLearn/commit/ff4fbab242ebea484dd3a9681f11d13a007869bb))
* 修复打包版启动崩溃（scoped 依赖丢失 + 原生动态库未解包）并按平台裁剪原生库 ([56d20a4](https://github.com/Khk-NL/CueLearn/commit/56d20a4ba25aa8a8e450ed7005e3d8e6c9aaa820))
* 修复播放任务竞态并校验修复名单路径 ([2af11f7](https://github.com/Khk-NL/CueLearn/commit/2af11f7ea6b4357f75b109c82576b4c84f407e40))
* 修复播放任务竞态并校验修复名单路径 ([35b98a0](https://github.com/Khk-NL/CueLearn/commit/35b98a09a55761b22543ecb6209c4a3934363e89))
* 修复轻量翻译模型删除弹窗确认/取消按钮国际化键缺失问题 ([b4541a1](https://github.com/Khk-NL/CueLearn/commit/b4541a190eae78c79248daf6043aefcbac5cacc9))
* 修复页面不再给纯音频文件请求缩略图 ([c96621e](https://github.com/Khk-NL/CueLearn/commit/c96621e09608d2c4e6da385b86e53ae9b2ec3bcc))
* 修复首次使用引导被启动门槛覆盖而永不展示 ([1d4e805](https://github.com/Khk-NL/CueLearn/commit/1d4e805e2bd1686cbd0efca1dce5b67893fe208b))
* 修复首次使用引导被启动门槛覆盖而永不展示 ([88bc316](https://github.com/Khk-NL/CueLearn/commit/88bc316886509baa719deecc437bb0bd9ff624f3))
* 停止生成后丢弃迟到的流片段，避免写入已关闭的流 ([552d44e](https://github.com/Khk-NL/CueLearn/commit/552d44ecb656c17663994cf011bf54dff22373ca))
* 删除片段后陈旧列表触发对已删文件的媒体探测 ([5e01520](https://github.com/Khk-NL/CueLearn/commit/5e01520afca931da9cd19a6ef2d53331e40fe3b0))
* 同一媒体的修复并发发起时合并为同一次任务 ([ee7e0bc](https://github.com/Khk-NL/CueLearn/commit/ee7e0bc3488c7cc682e3b0e3d9a678d6067b96c6))
* 圆点标记不再让转录按钮图标回退默认尺寸 ([d7911dd](https://github.com/Khk-NL/CueLearn/commit/d7911dd6afbdd0178efe47e7aeedd467826dc32f))
* 填槽译文槽排除控制字符并按源文推导槽上限 ([3213bc2](https://github.com/Khk-NL/CueLearn/commit/3213bc2452f0d7e56cc5b55c0dc9a12c33108d4e))
* 增量字幕按下一块切点排除重叠区 ([6c96cf2](https://github.com/Khk-NL/CueLearn/commit/6c96cf2bdedd8a7f3bc588cca943b2506d67d979))
* 字幕文件已被删除时按无字幕处理，不再弹错误提示 ([b8e81b9](https://github.com/Khk-NL/CueLearn/commit/b8e81b95ce4346042e55dde6e0f70b57ab2a92ac))
* 字幕翻译失败仅对失败批次回退到轻量模型 ([67d4d21](https://github.com/Khk-NL/CueLearn/commit/67d4d2146019e8e5ecc104f0d4a713f5a892f409))
* 导入词表统一小写归一，避免大小写变体撞唯一约束 ([47834e3](https://github.com/Khk-NL/CueLearn/commit/47834e365c80803114a9da7ce7230f4cf0b73928))
* 小圆点改锚定按钮右上角，不再贴在图标上 ([532d485](https://github.com/Khk-NL/CueLearn/commit/532d48520d8bbbb5b0306a77b238ff3238c31044))
* 已取消/失败等记录恢复强制修复入口，取消原因在详情行展示 ([0687df2](https://github.com/Khk-NL/CueLearn/commit/0687df283d0f296cf18c2d517670c8eb4d7735e8))
* 已有排队或运行中转录任务时不再重复引导生成字幕 ([ab14799](https://github.com/Khk-NL/CueLearn/commit/ab14799d805975536f58320397362d2e800d4c53))
* 引导页下载进度与网速按 500ms 节流刷新，避免数字闪烁 ([f668a78](https://github.com/Khk-NL/CueLearn/commit/f668a78d13f24f3bc828608988eed2670152408d))
* 引导页下载进度改为整体进度，不再每项从零重来 ([57d53d4](https://github.com/Khk-NL/CueLearn/commit/57d53d403561f3bcbfe7581135363effab3581d5))
* 性能提示只留在本地增强，基础资源包不再提示 ([33f21e7](https://github.com/Khk-NL/CueLearn/commit/33f21e782dc08dca7590cce904465c90d4123d1c))
* 手动下载教程里的归档文件名与上游保持一致，下载后无需改名 ([ffea3bf](https://github.com/Khk-NL/CueLearn/commit/ffea3bffb86a52e69f792414a74a246b7a4d603f))
* 打包时解出原生动态库，修复 onnxruntime/sharp 加载失败 ([6365651](https://github.com/Khk-NL/CueLearn/commit/6365651299b7affc897c6f3d7060fe99306a0133))
* 打包白名单放行 npm scope 目录，修复打包版 scoped 依赖丢失 ([598fba1](https://github.com/Khk-NL/CueLearn/commit/598fba1a089e69ac6d9fe9f283a2020b12843231))
* 打包解出 Windows 动态库，修复装机版启动即崩 ([b8dcdf2](https://github.com/Khk-NL/CueLearn/commit/b8dcdf2f2dda66f636de1860053dda67b4071231))
* 打包解出 Windows 动态库，修复装机版启动即崩 ([89da8f2](https://github.com/Khk-NL/CueLearn/commit/89da8f2a11c0e3cd20a2b161a89fcd9159f9d154))
* 播客模式点击生词发音时不再同时跳转到当前行开始 ([6f4c3ca](https://github.com/Khk-NL/CueLearn/commit/6f4c3cae21b476c1d094ae06f29d1529ee3c9a53))
* 播客模式点击生词发音时不再同时跳转到当前行开始 ([321ec4b](https://github.com/Khk-NL/CueLearn/commit/321ec4b4c8eb31b3680f7530844e9c4a5db9d049))
* 播放验收不再把缺失的解码计数器当作零解码 ([aa14b14](https://github.com/Khk-NL/CueLearn/commit/aa14b1458f9900dea669a10935f31c24240bd14e))
* 收藏片段直翻腾讯补 tencent 限流 ([c8a1864](https://github.com/Khk-NL/CueLearn/commit/c8a18643499f0148d68aa7ff99b52045e2efeb2d))
* 收藏生词复用弹窗词典释义，不再强制二次调用词典 AI ([9672169](https://github.com/Khk-NL/CueLearn/commit/967216942a626432a169d6bcbdbf15c78deccda9))
* 服务设置页开关与模型列表随表单变更即时刷新 ([ca109da](https://github.com/Khk-NL/CueLearn/commit/ca109da8ac1cfba0583bba74ac5553139612ea73))
* 本地字幕翻译按 GBNF 约束解码行数，修复批次行数不匹配死信 ([4ca1003](https://github.com/Khk-NL/CueLearn/commit/4ca10039a82504b3aaaa0a1ab7dda7090c863f45))
* 本地识别断句改为动态规划全局寻优并采用真实词尾时间 ([7a28496](https://github.com/Khk-NL/CueLearn/commit/7a28496db65cdf5cc44c9c8d260faac50216df05))
* 清除缓存只清已启用的引擎，全部关闭时不再显示该行 ([354306d](https://github.com/Khk-NL/CueLearn/commit/354306d6d94127545f32be76bf660d3a929c08ef))
* 版本路径输入框改为独占一行 ([f1d324c](https://github.com/Khk-NL/CueLearn/commit/f1d324cdf3f5748ca39256e89882e5a2fb2e4029))
* 生词管理链路修复与优化（收藏释义复用、热路径 Set、裁切状态重检等） ([bc51bf4](https://github.com/Khk-NL/CueLearn/commit/bc51bf4d9ca82fbbd050403afef563a30e3fb032))
* 视频切分 AI 整理改走结构化输出，支持节流流式回显 ([e55f13f](https://github.com/Khk-NL/CueLearn/commit/e55f13fac7235bbc208ae8c5eb58d9e9e0dafc1b))
* 视频切分 AI 整理改走结构化输出，支持节流流式回显 ([a43397d](https://github.com/Khk-NL/CueLearn/commit/a43397dcf7faca5cfcf3e438527bfb2486bee0d4))
* 移除合并遗留的 SherpaOnnxCli 重复 DI 绑定 ([f7cacac](https://github.com/Khk-NL/CueLearn/commit/f7cacac20f6d2f8d9ecb1d5abf518c02f1584de0))
* 紧凑行式输出剥离列表/序号前缀 ([d2a8360](https://github.com/Khk-NL/CueLearn/commit/d2a8360894fd42153fd3fbff4971ddf9448c82e5))
* 结构化输出提示词补充 JSON 字样，修复收藏单词报错 ([a051d3f](https://github.com/Khk-NL/CueLearn/commit/a051d3fc1b23a7f51e379e408bdaae26582de09b))
* 结构化输出提示词补充 JSON 字样，修复收藏单词报错 ([a664619](https://github.com/Khk-NL/CueLearn/commit/a6646194ed2e2069c451ed3563cca4458856182a))
* 统一自绘红绿灯到窗口右上角 ([e8e0f5f](https://github.com/Khk-NL/CueLearn/commit/e8e0f5f597de957551553a9fbe3dd0bde5f47f79))
* 英文字幕断句改为动态规划全局寻优 ([7665ee1](https://github.com/Khk-NL/CueLearn/commit/7665ee1ed561e1b211a1879fb5d743efe0b01c56))
* 补充 EngineSelectionSetting 中缺失的 Loader2 图标导入 ([fb0e23b](https://github.com/Khk-NL/CueLearn/commit/fb0e23b3337aec6ee87fb8eb3eb505b0a70f18b3))
* 补齐引导页校验/解压/安装阶段文案，顺手补上存储页两处缺的文案 ([676bd5b](https://github.com/Khk-NL/CueLearn/commit/676bd5b1fdbde4a9ef8ee7f83659024546a373b2))
* 设置读取容错非法枚举值并显式引导用户重新选择 ([71b844f](https://github.com/Khk-NL/CueLearn/commit/71b844fadd4152a11c20c0f649859610301d5129))
* 设置页收到新详情后把值写回输入框，并去掉详情查询的复用窗口 ([f727ed6](https://github.com/Khk-NL/CueLearn/commit/f727ed657b177382997d24ebabf8a36e5df77424))
* 设置页的改动不再丢、不再回显旧值、失败不再静默 ([68def53](https://github.com/Khk-NL/CueLearn/commit/68def53d846d8fe07bea244e04a481d590ceee65))
* 词典设置说明改回「内置优先、其它只补漏」的正确语义 ([414a027](https://github.com/Khk-NL/CueLearn/commit/414a0278ae36aac3afc42adb4ebc6df5a8dc0ec9))
* 词汇工坊页面反馈优化：请求并行、toast 替换 alert、失败可见 ([7e08692](https://github.com/Khk-NL/CueLearn/commit/7e08692a11123be5875a22136e093d6b20c7689a))
* 词表变化后自动重检当前视频的生词片段裁切状态 ([680714c](https://github.com/Khk-NL/CueLearn/commit/680714cc71939f60deb13dca645de019e9a85ffd))
* 词表变化后重新拉起字幕生词分析，避免裁切状态卡在分析中 0% ([3d36b7c](https://github.com/Khk-NL/CueLearn/commit/3d36b7cef9c12583caf78c99cc9d70cf85b6a687))
* 转录子词时间轴带上真实结束时间 ([85c3c43](https://github.com/Khk-NL/CueLearn/commit/85c3c437a5dd4059f29b3671746a1ac4c0527080))
* 轻量翻译引擎原生依赖打包修复（macOS 动态 require 崩溃） ([cba69c6](https://github.com/Khk-NL/CueLearn/commit/cba69c68ebfdb78bea1ad89427a3af460ee60679))
* 轻量翻译引擎原生库改为按需加载，不再拖垮启动 ([d421dc1](https://github.com/Khk-NL/CueLearn/commit/d421dc1cc6c29b9b5ed88ff26cce9c4c6eb7c919))
* 轻量翻译模型下载进度桥接到设置页 ([c347d21](https://github.com/Khk-NL/CueLearn/commit/c347d217122c2dd4dd68e690e08e9d00a41a8235))
* 轻量翻译随包 VC++ 运行库，修复干净 Windows 上 onnxruntime 加载失败 ([0f72339](https://github.com/Khk-NL/CueLearn/commit/0f723395562cb642302fcd799bf04e760fbe7e58))
* 轻量翻译随包 VC++ 运行库，修复干净 Windows 上 onnxruntime 加载失败 ([60fdb0c](https://github.com/Khk-NL/CueLearn/commit/60fdb0c67f99685ad786cf1c8d1bbdb5b9282357))
* 迁移失败不再清空数据库，改为进入恢复模式交给用户决定 ([052be8d](https://github.com/Khk-NL/CueLearn/commit/052be8dcf862596790b23dd063621d50e1c56399))
* 迁移失败不再清空数据库，改为进入恢复模式交给用户决定 ([a1ab16d](https://github.com/Khk-NL/CueLearn/commit/a1ab16dca23b3e9f9f8b7b29949157c8ee67d138))
* 运行时配方标记并入 Vulkan loader 版本 ([4b75385](https://github.com/Khk-NL/CueLearn/commit/4b753852280b5fd11bce90ef04e227dcb5b86bf1))
* 连通性测试为推理模型留出正文输出预算 ([2daa66f](https://github.com/Khk-NL/CueLearn/commit/2daa66f2c48684500b602c71765339328184fc32))
* 锁定 tencentcloud-sdk-nodejs 到 4.0.829 ([d9905d8](https://github.com/Khk-NL/CueLearn/commit/d9905d88c17be1d22c31febef2c6cd2652c8f249))
* 首页窗口在平铺窗口管理器下不再锁死尺寸 ([e9e1029](https://github.com/Khk-NL/CueLearn/commit/e9e1029e64c8e702ea1dbddb4dea4b37c28cbd43))
* 首页窗口在平铺窗口管理器下不再锁死尺寸 ([f8dd658](https://github.com/Khk-NL/CueLearn/commit/f8dd658e089fbe1ca4de418fe022a8205b7ccca1))


### Performance Improvements

* load learning overview from one PocketBase snapshot ([e1497fa](https://github.com/Khk-NL/CueLearn/commit/e1497faed91a647a4894eb2122bec19de1eded90))
* **player:** 字幕翻译需求 150ms 防抖，合并键盘快跳产生的连续请求 ([9028c2b](https://github.com/Khk-NL/CueLearn/commit/9028c2ba8f77ba9bcc28bad5cd67b8cb8f1ad549))
* query learning records by owner and target ([a1500a6](https://github.com/Khk-NL/CueLearn/commit/a1500a6580146de1e1cb333e96656444ea5ecf1a))
* 生词表改用 Set 存储，消除字幕渲染热路径的数组全表扫描 ([939e782](https://github.com/Khk-NL/CueLearn/commit/939e78258071548c640b337de1ca33e716898b6c))
* 精简本地字幕翻译提示词，禁照抄规则正向措辞并贴近源文 ([b659a1d](https://github.com/Khk-NL/CueLearn/commit/b659a1d9f22c2de2ff7bc19db7b715e55fe5cbd1))


### Miscellaneous Chores

* 发一版带上安装包美术改动 ([dafb5e1](https://github.com/Khk-NL/CueLearn/commit/dafb5e13a829beebeb2ccf152c61a2a468837579))

## [6.12.6](https://github.com/solidSpoon/DashPlayer/compare/v6.12.5...v6.12.6) (2026-09-18)


### Bug Fixes

* 增量字幕按下一块切点排除重叠区 ([6c96cf2](https://github.com/solidSpoon/DashPlayer/commit/6c96cf2bdedd8a7f3bc588cca943b2506d67d979))
* 本地识别断句改为动态规划全局寻优并采用真实词尾时间 ([7a28496](https://github.com/solidSpoon/DashPlayer/commit/7a28496db65cdf5cc44c9c8d260faac50216df05))
* 英文字幕断句改为动态规划全局寻优 ([7665ee1](https://github.com/solidSpoon/DashPlayer/commit/7665ee1ed561e1b211a1879fb5d743efe0b01c56))
* 转录子词时间轴带上真实结束时间 ([85c3c43](https://github.com/solidSpoon/DashPlayer/commit/85c3c437a5dd4059f29b3671746a1ac4c0527080))

## [6.12.5](https://github.com/solidSpoon/DashPlayer/compare/v6.12.4...v6.12.5) (2026-09-17)


### Miscellaneous Chores

* 发一版带上安装包美术改动 ([dafb5e1](https://github.com/solidSpoon/DashPlayer/commit/dafb5e13a829beebeb2ccf152c61a2a468837579))

## [6.12.4](https://github.com/solidSpoon/DashPlayer/compare/v6.12.3...v6.12.4) (2026-09-15)


### Bug Fixes

* 云端模型清单允许清空，且不再连带拒掉无关偏好的保存 ([84522b3](https://github.com/solidSpoon/DashPlayer/commit/84522b3ff33401f87da8d5d7c4510ea5453e40ef))
* 设置页收到新详情后把值写回输入框，并去掉详情查询的复用窗口 ([f727ed6](https://github.com/solidSpoon/DashPlayer/commit/f727ed657b177382997d24ebabf8a36e5df77424))
* 设置页的改动不再丢、不再回显旧值、失败不再静默 ([68def53](https://github.com/solidSpoon/DashPlayer/commit/68def53d846d8fe07bea244e04a481d590ceee65))

## [6.12.3](https://github.com/solidSpoon/DashPlayer/compare/v6.12.2...v6.12.3) (2026-09-13)


### Bug Fixes

* 轻量翻译随包 VC++ 运行库，修复干净 Windows 上 onnxruntime 加载失败 ([0f72339](https://github.com/solidSpoon/DashPlayer/commit/0f723395562cb642302fcd799bf04e760fbe7e58))
* 轻量翻译随包 VC++ 运行库，修复干净 Windows 上 onnxruntime 加载失败 ([60fdb0c](https://github.com/solidSpoon/DashPlayer/commit/60fdb0c67f99685ad786cf1c8d1bbdb5b9282357))

## [6.12.2](https://github.com/solidSpoon/DashPlayer/compare/v6.12.1...v6.12.2) (2026-09-13)


### Bug Fixes

* whisper 异常退出时翻译退出码并探测缺失的运行库 ([2c1a26b](https://github.com/solidSpoon/DashPlayer/commit/2c1a26b8bb8f0c6a74b612dd86bfc2d4e5767105))
* whisper 异常退出时翻译退出码并探测缺失的运行库 ([fdde32b](https://github.com/solidSpoon/DashPlayer/commit/fdde32b873ad8cc290ec4cf1be8af2f85a861701))
* Windows whisper 运行时零外部依赖（静态 CRT + 随包 DLL） ([0449d20](https://github.com/solidSpoon/DashPlayer/commit/0449d2020203b2bd954bdcac93a52298ff6b360a))
* Windows whisper 运行时零外部依赖（静态 CRT + 随包 vcomp140/vulkan-1） ([f5ef786](https://github.com/solidSpoon/DashPlayer/commit/f5ef7867148d6f089acfddef9e3e6688af08fe2f))
* 运行时配方标记并入 Vulkan loader 版本 ([4b75385](https://github.com/solidSpoon/DashPlayer/commit/4b753852280b5fd11bce90ef04e227dcb5b86bf1))

## [6.12.1](https://github.com/solidSpoon/DashPlayer/compare/v6.12.0...v6.12.1) (2026-09-12)


### Bug Fixes

* 打包解出 Windows 动态库，修复装机版启动即崩 ([b8dcdf2](https://github.com/solidSpoon/DashPlayer/commit/b8dcdf2f2dda66f636de1860053dda67b4071231))
* 打包解出 Windows 动态库，修复装机版启动即崩 ([89da8f2](https://github.com/solidSpoon/DashPlayer/commit/89da8f2a11c0e3cd20a2b161a89fcd9159f9d154))
* 轻量翻译引擎原生库改为按需加载，不再拖垮启动 ([d421dc1](https://github.com/solidSpoon/DashPlayer/commit/d421dc1cc6c29b9b5ed88ff26cce9c4c6eb7c919))

## [6.12.0](https://github.com/solidSpoon/DashPlayer/compare/v6.11.2...v6.12.0) (2026-09-12)


### Features

* 云端 AI 接入支持厂商预设与多种 API 格式 ([5d45565](https://github.com/solidSpoon/DashPlayer/commit/5d4556520d3edc1617c791d697b7d0e60d582241))
* 云端 AI 接入支持厂商预设与多种 API 格式 ([59a5bc2](https://github.com/solidSpoon/DashPlayer/commit/59a5bc24ecb764de20730183f177db9f99f31c4e))
* 云端接口地址改为完整 base URL 直存并迁移历史配置 ([87b72fd](https://github.com/solidSpoon/DashPlayer/commit/87b72fd0129b5e6c4aa7fb47668ee23ef70dfaa8))
* 修复名单持久化到数据库、按组展示、整批探测与强制修复 ([0ac29b0](https://github.com/solidSpoon/DashPlayer/commit/0ac29b07ca9e966e43df97b43d3f62fb9f188a70))
* 修复记录持久化到 dp_repair_task，修复页面改为读记录表 ([61ad921](https://github.com/solidSpoon/DashPlayer/commit/61ad921ca1a1cc1cb87a0f6ccf4521db4fc3e192))
* 修复页面接管从播放页发起的修复任务 ([b3b440a](https://github.com/solidSpoon/DashPlayer/commit/b3b440a5b9aebe5dc25b80997b336873d0b3c745))
* 厂商预设改为弹窗选择且只回填接口地址与 API 类型 ([5f89854](https://github.com/solidSpoon/DashPlayer/commit/5f89854e6fd51639e3a8aa9b092ed12ceae55e8f))
* 句型学习报错中文化并给出重配引导 ([37bdf5a](https://github.com/solidSpoon/DashPlayer/commit/37bdf5a92096ad42fdd69aa1f5f645783a5847a6))
* 字幕可疑检测与生成字幕引导提示 ([a22c938](https://github.com/solidSpoon/DashPlayer/commit/a22c938dad22cdb6adac7a7a27f0853650f02bd8))
* 字幕可疑检测与生成字幕引导提示 ([a9d1b4b](https://github.com/solidSpoon/DashPlayer/commit/a9d1b4bd3a3aa6c6cb9e458b569f0aac74ce0617))
* 字幕工具支持按前后行数读取并为搜索附带上下文 ([163d9d8](https://github.com/solidSpoon/DashPlayer/commit/163d9d8046ad1778acdaca928b85d257f2eedbb7))
* 字幕胶囊右端新增整句学习开关按钮 ([4a0ee3e](https://github.com/solidSpoon/DashPlayer/commit/4a0ee3e0e584e17e8398bf6ef159d2e209bc0010))
* 接口地址拆成基础地址与版本路径两个输入框 ([723cf91](https://github.com/solidSpoon/DashPlayer/commit/723cf91523404310684cea26b7891f2b2cb1dc2b))
* 整句学习入口按钮化与字幕工具读取方式重做 ([3039877](https://github.com/solidSpoon/DashPlayer/commit/3039877ca0f6ae99c3a153fd6904273e7b6f318c))
* 整句学习句带出中文译文，意群改用主舞台下划线标记 ([9c6c61b](https://github.com/solidSpoon/DashPlayer/commit/9c6c61b12b802d685e45809ca58c524f482d4999))
* 整句学习页重做，解析按需触发并接入本地词典选词 ([e458713](https://github.com/solidSpoon/DashPlayer/commit/e458713bdcae8efb59c536e0e0e01fc2916c0efe))
* 整句讲解不可用时置灰解析与对话入口 ([45e3299](https://github.com/solidSpoon/DashPlayer/commit/45e3299dc12e5d3954c5da1844035902d5ea8ebe))
* 新增「修复播放问题」一键修复流程，并校验修复产物确实可播 ([b261b08](https://github.com/solidSpoon/DashPlayer/commit/b261b080e424ca73089bde9c0a20a92a31945cd9))
* 新增「修复播放问题」一键修复流程，并校验修复产物确实可播 ([6979625](https://github.com/solidSpoon/DashPlayer/commit/697962562435e97ed784615603bb2f4ac3ce8277))
* 新增云端接口地址迁移，把老版本的 /v1 写入用户配置 ([2760870](https://github.com/solidSpoon/DashPlayer/commit/27608702513aff7a46bbf03754a9d48cdc0034ba))
* 新增播放能力学习缓存，跨平台白名单误判可自愈 ([a87625d](https://github.com/solidSpoon/DashPlayer/commit/a87625def031bbb505a5146f4ce2026475a44908))
* 本地字幕翻译改为源文锚定填槽解码 ([9635460](https://github.com/solidSpoon/DashPlayer/commit/9635460d3b0ec977448b3aa7b31b38ab746b30dd))
* 本地字幕翻译缓存键编入策略版本 ([a262ccf](https://github.com/solidSpoon/DashPlayer/commit/a262ccfc4d3a0c1e66ee14729f4331c636729a39))
* 第二地址框改为完整请求路径覆盖 ([011d04c](https://github.com/solidSpoon/DashPlayer/commit/011d04c3d7b756e0633bc22a1e9cb72baf671ab6))


### Bug Fixes

* 云端模型占用改为按引擎配置现算并实时反馈 ([36a3e94](https://github.com/solidSpoon/DashPlayer/commit/36a3e942a686c185be7b3652ed4b5414603c9527))
* 修复产物先写临时文件再改名，避免写在中途的产物被播放与探测选中 ([c6030ed](https://github.com/solidSpoon/DashPlayer/commit/c6030ed1307403836fc0efc3012769e67eeca971))
* 修复名单添加文件时放行全部媒体格式，不再只让选 mkv ([ff4fbab](https://github.com/solidSpoon/DashPlayer/commit/ff4fbab242ebea484dd3a9681f11d13a007869bb))
* 修复播放任务竞态并校验修复名单路径 ([2af11f7](https://github.com/solidSpoon/DashPlayer/commit/2af11f7ea6b4357f75b109c82576b4c84f407e40))
* 修复播放任务竞态并校验修复名单路径 ([35b98a0](https://github.com/solidSpoon/DashPlayer/commit/35b98a09a55761b22543ecb6209c4a3934363e89))
* 修复页面不再给纯音频文件请求缩略图 ([c96621e](https://github.com/solidSpoon/DashPlayer/commit/c96621e09608d2c4e6da385b86e53ae9b2ec3bcc))
* 停止生成后丢弃迟到的流片段，避免写入已关闭的流 ([552d44e](https://github.com/solidSpoon/DashPlayer/commit/552d44ecb656c17663994cf011bf54dff22373ca))
* 同一媒体的修复并发发起时合并为同一次任务 ([ee7e0bc](https://github.com/solidSpoon/DashPlayer/commit/ee7e0bc3488c7cc682e3b0e3d9a678d6067b96c6))
* 圆点标记不再让转录按钮图标回退默认尺寸 ([d7911dd](https://github.com/solidSpoon/DashPlayer/commit/d7911dd6afbdd0178efe47e7aeedd467826dc32f))
* 填槽译文槽排除控制字符并按源文推导槽上限 ([3213bc2](https://github.com/solidSpoon/DashPlayer/commit/3213bc2452f0d7e56cc5b55c0dc9a12c33108d4e))
* 字幕文件已被删除时按无字幕处理，不再弹错误提示 ([b8e81b9](https://github.com/solidSpoon/DashPlayer/commit/b8e81b95ce4346042e55dde6e0f70b57ab2a92ac))
* 小圆点改锚定按钮右上角，不再贴在图标上 ([532d485](https://github.com/solidSpoon/DashPlayer/commit/532d48520d8bbbb5b0306a77b238ff3238c31044))
* 已取消/失败等记录恢复强制修复入口，取消原因在详情行展示 ([0687df2](https://github.com/solidSpoon/DashPlayer/commit/0687df283d0f296cf18c2d517670c8eb4d7735e8))
* 已有排队或运行中转录任务时不再重复引导生成字幕 ([ab14799](https://github.com/solidSpoon/DashPlayer/commit/ab14799d805975536f58320397362d2e800d4c53))
* 播放验收不再把缺失的解码计数器当作零解码 ([aa14b14](https://github.com/solidSpoon/DashPlayer/commit/aa14b1458f9900dea669a10935f31c24240bd14e))
* 服务设置页开关与模型列表随表单变更即时刷新 ([ca109da](https://github.com/solidSpoon/DashPlayer/commit/ca109da8ac1cfba0583bba74ac5553139612ea73))
* 版本路径输入框改为独占一行 ([f1d324c](https://github.com/solidSpoon/DashPlayer/commit/f1d324cdf3f5748ca39256e89882e5a2fb2e4029))
* 迁移失败不再清空数据库，改为进入恢复模式交给用户决定 ([052be8d](https://github.com/solidSpoon/DashPlayer/commit/052be8dcf862596790b23dd063621d50e1c56399))
* 迁移失败不再清空数据库，改为进入恢复模式交给用户决定 ([a1ab16d](https://github.com/solidSpoon/DashPlayer/commit/a1ab16dca23b3e9f9f8b7b29949157c8ee67d138))
* 连通性测试为推理模型留出正文输出预算 ([2daa66f](https://github.com/solidSpoon/DashPlayer/commit/2daa66f2c48684500b602c71765339328184fc32))

## [6.11.2](https://github.com/solidSpoon/DashPlayer/compare/v6.11.1...v6.11.2) (2026-09-10)


### Bug Fixes

* 修复首次使用引导被启动门槛覆盖而永不展示 ([1d4e805](https://github.com/solidSpoon/DashPlayer/commit/1d4e805e2bd1686cbd0efca1dce5b67893fe208b))
* 修复首次使用引导被启动门槛覆盖而永不展示 ([88bc316](https://github.com/solidSpoon/DashPlayer/commit/88bc316886509baa719deecc437bb0bd9ff624f3))

## [6.11.1](https://github.com/solidSpoon/DashPlayer/compare/v6.11.0...v6.11.1) (2026-09-10)


### Bug Fixes

* 修复打包版启动崩溃（scoped 依赖丢失 + 原生动态库未解包）并按平台裁剪原生库 ([56d20a4](https://github.com/solidSpoon/DashPlayer/commit/56d20a4ba25aa8a8e450ed7005e3d8e6c9aaa820))
* 打包时解出原生动态库，修复 onnxruntime/sharp 加载失败 ([6365651](https://github.com/solidSpoon/DashPlayer/commit/6365651299b7affc897c6f3d7060fe99306a0133))
* 打包白名单放行 npm scope 目录，修复打包版 scoped 依赖丢失 ([598fba1](https://github.com/solidSpoon/DashPlayer/commit/598fba1a089e69ac6d9fe9f283a2020b12843231))

## [6.11.0](https://github.com/solidSpoon/DashPlayer/compare/v6.10.0...v6.11.0) (2026-09-10)


### Features

* Qwen3.5 本地大模型下载接入国内镜像 ([81eccff](https://github.com/solidSpoon/DashPlayer/commit/81eccff7a65697c587625b98c3bb65bb57aae010))
* whisper.cpp 无核显时静默回退 CPU 并记录 warn 日志 ([1d77d98](https://github.com/solidSpoon/DashPlayer/commit/1d77d981e6b2325d0f9c57b1096fa18769d344c5))
* whisper.cpp 运行时支持本地源码构建兜底 ([84165ce](https://github.com/solidSpoon/DashPlayer/commit/84165ce953ef8752aa0332b0d31f27822faa95aa))
* 云端或本地增强不可用时自动回退到基础资源 ([96d4d53](https://github.com/solidSpoon/DashPlayer/commit/96d4d533ca6121b3fd034346e4a7e2aca66147d6))
* 引导完成后按 GPU 优先切换识别引擎 ([67db347](https://github.com/solidSpoon/DashPlayer/commit/67db347eebd825b8c19f85649fad093a0e68fa7e))
* 引导页下载页补返回按钮，保存位置页重排 ([b93cb6f](https://github.com/solidSpoon/DashPlayer/commit/b93cb6f243ee13b60735494613f9d6b08ade77f5))
* 引导页完成页撒花改用 canvas-confetti ([3ffca06](https://github.com/solidSpoon/DashPlayer/commit/3ffca06218919f2d2d77b5f5827f14906cb7b6c9))
* 引导页恢复三屏：选择保存位置 → 下载运行环境 → 完成页 ([973cd2b](https://github.com/solidSpoon/DashPlayer/commit/973cd2b336432ae370392da53b7c0e6486185297))
* 引导页收敛为一屏全屏下载页，去掉步骤编号 ([8b56045](https://github.com/solidSpoon/DashPlayer/commit/8b56045de334198ccc21fbfcc6b696dbc138a466))
* 引导页改为先选方案、最后统一下载离线模型 ([e3501f0](https://github.com/solidSpoon/DashPlayer/commit/e3501f00a3aa2466e7d2b704b380c26985c618b2))
* 引导页档位建议纳入 GPU 加速探测 ([a3e740e](https://github.com/solidSpoon/DashPlayer/commit/a3e740ee3e0ab3f718fe88ec6e89e6676d141302))
* 引导页第二步补充「内置词典」条目，暗示查词开箱即用 ([6369c35](https://github.com/solidSpoon/DashPlayer/commit/6369c35cf608147ad54bccc6a59d9cb13b9226cd))
* 引导页简化为两步：选位置 + 下载一个离线资源包 ([b9b2f75](https://github.com/solidSpoon/DashPlayer/commit/b9b2f75e6c96b3754e20e6e4861a830b43688c50))
* 引导页翻译配置改为三档方案，并按电脑配置给出建议 ([a988cf6](https://github.com/solidSpoon/DashPlayer/commit/a988cf684eb139f399f53667ef5c7887bb7d2c59))
* 手动下载独立成一页，切换前先中断正在进行的下载 ([44f6a28](https://github.com/solidSpoon/DashPlayer/commit/44f6a2821d23615958dac21cb00efb4ba7eacae1))
* 整句讲解改为单下拉选择，词典文案点明内置词库规模 ([461614d](https://github.com/solidSpoon/DashPlayer/commit/461614d9d5921671fedab5ff91e71a46f5341a82))
* 新增「服务与资源（预览）」设置页，把本地资源合并成一个资源包 ([a1e83c0](https://github.com/solidSpoon/DashPlayer/commit/a1e83c0b9542527e14bd9a3880898831205eafb1))
* 新增首次使用引导，字幕翻译与查词可交叉配置本地或云端引擎 ([4cab6a0](https://github.com/solidSpoon/DashPlayer/commit/4cab6a00ce522852c0b44105203ea70591b22618))
* 本地增强与运行资源包补上资源体积 ([47fdd7c](https://github.com/solidSpoon/DashPlayer/commit/47fdd7c7561e6d151e0a99c24d73c1c7afc46d25))
* 本地增强显示具体模型名，当前使用总览同步带上 ([56fe775](https://github.com/solidSpoon/DashPlayer/commit/56fe77521507b0d0b8e9794d86f25f4875b2e98f))
* 本地增强补上本机硬件提示，说明它对内存与算力的要求 ([be4c762](https://github.com/solidSpoon/DashPlayer/commit/be4c76204518432844a450bada3de870c2f0a6a8))
* 本地字幕识别新增 whisper.cpp 核显引擎并可切换 ([d2424ab](https://github.com/solidSpoon/DashPlayer/commit/d2424ab86215e177090cb4725b7a6bbdb60b7e43))
* 本地字幕识别新增 whisper.cpp 核显引擎并可切换 ([558afbb](https://github.com/solidSpoon/DashPlayer/commit/558afbbebfd30292da1f2f41e156c9a36f2ca357))
* 本地快速翻译模型下载接入国内镜像 ([320eb7e](https://github.com/solidSpoon/DashPlayer/commit/320eb7e36b29391c35a59c2a28ee867022f6ed63))
* 本地轻量翻译模型（OPUS-MT）合入 main ([167f203](https://github.com/solidSpoon/DashPlayer/commit/167f203b0058439723b4bc5bc0dcf7f5880aaec9))
* 模型下载新增国内镜像与可达性探测回退 ([c788267](https://github.com/solidSpoon/DashPlayer/commit/c788267d0c907b327b93def50e870d4571e96c48))
* 模型下载源改用 ModelScope 优先，归档补充 SHA256 校验 ([178ee7b](https://github.com/solidSpoon/DashPlayer/commit/178ee7b13f5c93beebd9c37244a4a15a4ad74a14))
* 翻译风格固定展示实际生效的提示词，非自定义时只读 ([7bafa37](https://github.com/solidSpoon/DashPlayer/commit/7bafa37f74b88c065bf2d95294d44b8a5ca4a978))
* 老用户升级后自动沿用 sherpa-onnx CPU 识别引擎 ([08fd2f1](https://github.com/solidSpoon/DashPlayer/commit/08fd2f196475fc46737b037e3194d496513f8c08))
* 能力图标按当前配置点亮，悬停改用浮层提示 ([78c0d52](https://github.com/solidSpoon/DashPlayer/commit/78c0d52b1aa652fbfb49446fb90fcee9971d26ef))
* 设置页「本地快速翻译」补齐手动下载教程 ([ba479f7](https://github.com/solidSpoon/DashPlayer/commit/ba479f7f62f1bfbd17171205fa40b777caa081e2))
* 设置页新增「当前使用」总览，下拉按档位分组 ([dd1295e](https://github.com/solidSpoon/DashPlayer/commit/dd1295e063d2ceddaeebb4c0dcf31b4729f84854))
* 资源包手动下载教程改成三步式，增强模型与查词文案说清楚定位 ([9a5cd7d](https://github.com/solidSpoon/DashPlayer/commit/9a5cd7d44a6887f750b892bdf35976ac1ee2307c))
* 迁移失败进入启动恢复页，支持重试与重置 ([15c4526](https://github.com/solidSpoon/DashPlayer/commit/15c4526faf43e8ab1573d47dbf90afc06cc54da3))
* 重构「服务与模型」设置页，隐藏技术细节并支持按模型测试云端连通性 ([0546319](https://github.com/solidSpoon/DashPlayer/commit/054631955d01d1c6fcb07397fa117c8d975272a5))


### Bug Fixes

* parakeet-cli 单独空格 token 不再导致识别失败 ([2a94f28](https://github.com/solidSpoon/DashPlayer/commit/2a94f28f309a09e6235f2bd804eee30d1b641892))
* whisper.cpp 运行时按平台取资产扩展名，CI 缺资产时显式失败 ([869d2bb](https://github.com/solidSpoon/DashPlayer/commit/869d2bb2a22daabc1b6568caa0780e21da49f1a6))
* 修 whisper.cpp 运行时 Vulkan 目标的工具链（glslc 与 SPIRV-Headers） ([b5d92f5](https://github.com/solidSpoon/DashPlayer/commit/b5d92f59cef22b245074aa5fcf6e4e4967865469))
* 修 whisper.cpp 运行时 Vulkan 目标的工具链（glslc 与 SPIRV-Headers） ([33ba8d4](https://github.com/solidSpoon/DashPlayer/commit/33ba8d434bc5e377f9e7cf6e7b5b42b2059b5a58))
* 字幕翻译失败仅对失败批次回退到轻量模型 ([67d4d21](https://github.com/solidSpoon/DashPlayer/commit/67d4d2146019e8e5ecc104f0d4a713f5a892f409))
* 引导页下载进度与网速按 500ms 节流刷新，避免数字闪烁 ([f668a78](https://github.com/solidSpoon/DashPlayer/commit/f668a78d13f24f3bc828608988eed2670152408d))
* 引导页下载进度改为整体进度，不再每项从零重来 ([57d53d4](https://github.com/solidSpoon/DashPlayer/commit/57d53d403561f3bcbfe7581135363effab3581d5))
* 性能提示只留在本地增强，基础资源包不再提示 ([33f21e7](https://github.com/solidSpoon/DashPlayer/commit/33f21e782dc08dca7590cce904465c90d4123d1c))
* 手动下载教程里的归档文件名与上游保持一致，下载后无需改名 ([ffea3bf](https://github.com/solidSpoon/DashPlayer/commit/ffea3bffb86a52e69f792414a74a246b7a4d603f))
* 清除缓存只清已启用的引擎，全部关闭时不再显示该行 ([354306d](https://github.com/solidSpoon/DashPlayer/commit/354306d6d94127545f32be76bf660d3a929c08ef))
* 移除合并遗留的 SherpaOnnxCli 重复 DI 绑定 ([f7cacac](https://github.com/solidSpoon/DashPlayer/commit/f7cacac20f6d2f8d9ecb1d5abf518c02f1584de0))
* 补齐引导页校验/解压/安装阶段文案，顺手补上存储页两处缺的文案 ([676bd5b](https://github.com/solidSpoon/DashPlayer/commit/676bd5b1fdbde4a9ef8ee7f83659024546a373b2))
* 词典设置说明改回「内置优先、其它只补漏」的正确语义 ([414a027](https://github.com/solidSpoon/DashPlayer/commit/414a0278ae36aac3afc42adb4ebc6df5a8dc0ec9))

## [6.10.0](https://github.com/solidSpoon/DashPlayer/compare/v6.9.1...v6.10.0) (2026-09-07)


### Features

* **settings:** 重构本地模型卡片交互与文案 ([efbcf5e](https://github.com/solidSpoon/DashPlayer/commit/efbcf5e4850ac826b181422fcc6efe7b48b31f5e))
* 为 Linux 新增 AppImage 安装包 ([edf5544](https://github.com/solidSpoon/DashPlayer/commit/edf55444e299e181a6c75df31280cbaa6bf844b1))
* 为 Linux 新增 AppImage 安装包 ([957f2df](https://github.com/solidSpoon/DashPlayer/commit/957f2df4ae11608f628029a1e774e6abb9d3ec9d))
* 内置离线词典数据，未配置密钥也能查词 ([2fab004](https://github.com/solidSpoon/DashPlayer/commit/2fab00452f2d39add8d863891eced1347d6480a9))
* 内置离线词典数据，未配置密钥也能查词 ([cf7c916](https://github.com/solidSpoon/DashPlayer/commit/cf7c9164d65da74ec10e363dd9a11e108ed433f3))
* 本地引擎启用时后台预加载模型并常驻内存 ([63207ff](https://github.com/solidSpoon/DashPlayer/commit/63207ffda1c38e9f8b4506db282f8d4ecdc4c279))
* 本地模型字幕翻译与词典查询（仅 Mac） ([93efada](https://github.com/solidSpoon/DashPlayer/commit/93efadaef218bf3ac9c5ac4e3b4a6c2fbce1800f))
* 本地模型字幕翻译与词典查询（仅 Mac） ([d7d817c](https://github.com/solidSpoon/DashPlayer/commit/d7d817c52661e3e298359aa26bf6676c5b7c10a2))
* 本地模型测速改为稳态测试，不再冷加载 ([fd91d14](https://github.com/solidSpoon/DashPlayer/commit/fd91d14eb2efe43acc825f1f8074eb5c3bc67933))


### Bug Fixes

* **preload:** 补充 SimpleEvent 类型导入，修复存量 tsc 报错 ([a6c754a](https://github.com/solidSpoon/DashPlayer/commit/a6c754a4ade63c37902f90c9e304e63c8ea52d11))
* 修复 TagSelector autoFocus 与 SpeedSlider 可变声明两处 lint error ([4aefef7](https://github.com/solidSpoon/DashPlayer/commit/4aefef73701741b2b02ed08b8629f7d6142d1bf8))
* 统一自绘红绿灯到窗口右上角 ([e8e0f5f](https://github.com/solidSpoon/DashPlayer/commit/e8e0f5f597de957551553a9fbe3dd0bde5f47f79))
* 设置读取容错非法枚举值并显式引导用户重新选择 ([71b844f](https://github.com/solidSpoon/DashPlayer/commit/71b844fadd4152a11c20c0f649859610301d5129))

## [6.9.1](https://github.com/solidSpoon/DashPlayer/compare/v6.9.0...v6.9.1) (2026-09-05)


### Bug Fixes

* 播客模式点击生词发音时不再同时跳转到当前行开始 ([6f4c3ca](https://github.com/solidSpoon/DashPlayer/commit/6f4c3cae21b476c1d094ae06f29d1529ee3c9a53))
* 播客模式点击生词发音时不再同时跳转到当前行开始 ([321ec4b](https://github.com/solidSpoon/DashPlayer/commit/321ec4b4c8eb31b3680f7530844e9c4a5db9d049))
* 视频切分 AI 整理改走结构化输出，支持节流流式回显 ([e55f13f](https://github.com/solidSpoon/DashPlayer/commit/e55f13fac7235bbc208ae8c5eb58d9e9e0dafc1b))
* 视频切分 AI 整理改走结构化输出，支持节流流式回显 ([a43397d](https://github.com/solidSpoon/DashPlayer/commit/a43397dcf7faca5cfcf3e438527bfb2486bee0d4))

## [6.9.0](https://github.com/solidSpoon/DashPlayer/compare/v6.8.0...v6.9.0) (2026-09-05)


### Features

* **settings:** add skeleton loading and enhance storage usage UI ([6ad2880](https://github.com/solidSpoon/DashPlayer/commit/6ad2880f03808f705e51474458615e44ccfa6718))
* **settings:** optimize storage usage skeleton and visual UI ([a28834e](https://github.com/solidSpoon/DashPlayer/commit/a28834ef71d184edbeccacc93d1c2f46b03e7900))
* **settings:** 优化关于页面排版，重构新版本发现与更新日志展示体系 ([f3ea794](https://github.com/solidSpoon/DashPlayer/commit/f3ea7940c276a3caf71896ecdbb826139df92c6f))
* **settings:** 重构关于与更新页面并合并至设置中心 ([737ffb2](https://github.com/solidSpoon/DashPlayer/commit/737ffb2a8826315b7eb2df57fd38807a648f2b71))
* **settings:** 重构关于与更新页面并合并至设置中心 ([8a41f0b](https://github.com/solidSpoon/DashPlayer/commit/8a41f0b2cf0f2e49704b9e1025d87d75a9492d55))
* 词汇工坊支持删除学习片段 ([41cf49e](https://github.com/solidSpoon/DashPlayer/commit/41cf49ede83f906ee08c312a121f37052bee98e8))
* 词汇工坊支持删除学习片段 ([77c6626](https://github.com/solidSpoon/DashPlayer/commit/77c66266daaf7aefe85ee8957bff9a38999af9a1))


### Bug Fixes

* **settings:** 修正关于页面标题居中问题 ([e6ce30f](https://github.com/solidSpoon/DashPlayer/commit/e6ce30f06d54d3e713514192a5b972fad8c4708c))
* 删除片段后陈旧列表触发对已删文件的媒体探测 ([5e01520](https://github.com/solidSpoon/DashPlayer/commit/5e01520afca931da9cd19a6ef2d53331e40fe3b0))
* 锁定 tencentcloud-sdk-nodejs 到 4.0.829 ([d9905d8](https://github.com/solidSpoon/DashPlayer/commit/d9905d88c17be1d22c31febef2c6cd2652c8f249))

## [6.8.0](https://github.com/solidSpoon/DashPlayer/compare/v6.7.0...v6.8.0) (2026-09-05)


### Features

* **storage:** 设置页存储用量升级为分类环形图统计 ([11411f6](https://github.com/solidSpoon/DashPlayer/commit/11411f6efa8cb9e5ee6fb99cbfbcdcea14820acb))
* **storage:** 设置页存储用量升级为分类环形图统计 ([ae40f9e](https://github.com/solidSpoon/DashPlayer/commit/ae40f9e24d505ade6eb54fede13e68d9560b3c3c))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([825f531](https://github.com/solidSpoon/DashPlayer/commit/825f531988e268bf385a699b4ffd8c7c90d265b8))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([a3213e7](https://github.com/solidSpoon/DashPlayer/commit/a3213e702c207b6f8f6def8c04d4d3c67456f0f8))
* 收藏片段页当前句接入单词级词典弹窗与生词高亮 ([a3213e7](https://github.com/solidSpoon/DashPlayer/commit/a3213e702c207b6f8f6def8c04d4d3c67456f0f8))
* 词典弹窗星标支持取消收藏，点击切换生词表收录 ([405d317](https://github.com/solidSpoon/DashPlayer/commit/405d3173e5fcc4db46d5a8dc358df71c0b015853))
* 重置数据库增加二次确认弹窗 ([1fd6131](https://github.com/solidSpoon/DashPlayer/commit/1fd61310165dd733675eec86379440aa2722e74a))
* 重置数据库增加二次确认弹窗 ([41ddeeb](https://github.com/solidSpoon/DashPlayer/commit/41ddeeb472f7ad898e1937cbc64db987b5a285c6))


### Bug Fixes

* **ci:** Node 版本改为 22.x，满足 npm-run-all2 的引擎要求 ([a93d7d8](https://github.com/solidSpoon/DashPlayer/commit/a93d7d8d2f5a8680bc170d4ff6b2dca310642314))
* **ci:** 发版构建改为 workflow_call 链式调用 ([1cdf4cb](https://github.com/solidSpoon/DashPlayer/commit/1cdf4cb96f3d78e5f879b62a313491e59b6c4e3d))
* **ci:** 发版构建改为 workflow_call 链式调用 ([01101a7](https://github.com/solidSpoon/DashPlayer/commit/01101a7344dd7a9df7487f664d49177f27631f22))
* **ci:** 构建进程放宽 Node 堆上限，防 Vite 构建 OOM ([fa8af50](https://github.com/solidSpoon/DashPlayer/commit/fa8af50da3796f3c2dc4530ec97d5257c1f93a75))
* **ci:** 构建进程放宽 Node 堆上限至 4GB，防 Vite 构建 OOM ([9470aeb](https://github.com/solidSpoon/DashPlayer/commit/9470aeb255bc4abb198593db227602c056758c39))
* **ffmpeg:** 归一化 ffprobe 返回的字符串时长 ([93e591b](https://github.com/solidSpoon/DashPlayer/commit/93e591b77b08b1e4ecc0f0adb452c58df272c149))
* **models:** 必需条目按路径存在性检查，修复 Sherpa 已装模型被误报损坏 ([c074b51](https://github.com/solidSpoon/DashPlayer/commit/c074b5195a169e5618938acc8649b594b130e733))
* **storage:** 恢复抽象存储类的 [@injectable](https://github.com/injectable) 注解，修复容器解析崩溃 ([a92eb7a](https://github.com/solidSpoon/DashPlayer/commit/a92eb7a6145f9bd8618f2da64c2d6e0b5670bcb9))
* **update-check:** ETag 条件请求省限额，开发环境跳过检查，失败原因错误码化 ([2ce4b9b](https://github.com/solidSpoon/DashPlayer/commit/2ce4b9b0f76f8a3c5283b6f4f0d1410afc1b51c6))
* **update-check:** ETag 条件请求省限额，开发环境跳过检查，失败原因错误码化 ([fa053f9](https://github.com/solidSpoon/DashPlayer/commit/fa053f99c88f60404181174878efb6462ea3bd8c))
* 仓储层单词精确匹配替换未转义的 LIKE ([d33b7e6](https://github.com/solidSpoon/DashPlayer/commit/d33b7e6f1120bcb0802de90d650c595e6800f1c7))
* 修复 FFmpeg 转码兼容性问题并重构字幕提取选流 ([58329fe](https://github.com/solidSpoon/DashPlayer/commit/58329fe57e7bc85f67465987124ec8c2cab8d79c))
* 修复 FFmpeg 转码兼容性问题并重构字幕提取选流 ([29d8bbc](https://github.com/solidSpoon/DashPlayer/commit/29d8bbc804caac4aebde96cbd5b7b73e6c6ee69c))
* 导入词表统一小写归一，避免大小写变体撞唯一约束 ([47834e3](https://github.com/solidSpoon/DashPlayer/commit/47834e365c80803114a9da7ce7230f4cf0b73928))
* 收藏生词复用弹窗词典释义，不再强制二次调用词典 AI ([9672169](https://github.com/solidSpoon/DashPlayer/commit/967216942a626432a169d6bcbdbf15c78deccda9))
* 生词管理链路修复与优化（收藏释义复用、热路径 Set、裁切状态重检等） ([bc51bf4](https://github.com/solidSpoon/DashPlayer/commit/bc51bf4d9ca82fbbd050403afef563a30e3fb032))
* 结构化输出提示词补充 JSON 字样，修复收藏单词报错 ([a051d3f](https://github.com/solidSpoon/DashPlayer/commit/a051d3fc1b23a7f51e379e408bdaae26582de09b))
* 结构化输出提示词补充 JSON 字样，修复收藏单词报错 ([a664619](https://github.com/solidSpoon/DashPlayer/commit/a6646194ed2e2069c451ed3563cca4458856182a))
* 词汇工坊页面反馈优化：请求并行、toast 替换 alert、失败可见 ([7e08692](https://github.com/solidSpoon/DashPlayer/commit/7e08692a11123be5875a22136e093d6b20c7689a))
* 词表变化后自动重检当前视频的生词片段裁切状态 ([680714c](https://github.com/solidSpoon/DashPlayer/commit/680714cc71939f60deb13dca645de019e9a85ffd))
* 词表变化后重新拉起字幕生词分析，避免裁切状态卡在分析中 0% ([3d36b7c](https://github.com/solidSpoon/DashPlayer/commit/3d36b7cef9c12583caf78c99cc9d70cf85b6a687))


### Performance Improvements

* 生词表改用 Set 存储，消除字幕渲染热路径的数组全表扫描 ([939e782](https://github.com/solidSpoon/DashPlayer/commit/939e78258071548c640b337de1ca33e716898b6c))

## [6.7.0](https://github.com/solidSpoon/DashPlayer/compare/v6.6.0...v6.7.0) (2026-09-04)


### Features

* **log:** 转录任务补 done/cancelled/failed 收尾日志 ([1dec5de](https://github.com/solidSpoon/DashPlayer/commit/1dec5dec3926d54cd08ea129ad54ebff79ebebca))


### Bug Fixes

* **ci:** release-please 改用纯版本号 tag ([91ae929](https://github.com/solidSpoon/DashPlayer/commit/91ae9297460684076a4cdecdc6fbc3d6045291a8))
* **ci:** release-please 改用纯版本号 tag，匹配既有 v6.x.x 命名 ([5281eca](https://github.com/solidSpoon/DashPlayer/commit/5281eca803544638ed4940935f108bc6108a08a5))
* **log:** Error 序列化保留 statusCode 与 responseBody ([782d7f3](https://github.com/solidSpoon/DashPlayer/commit/782d7f313761e4be2d00aa37505cc1f208e3d04b))
* **log:** 周报问题修复——日志降噪、转录收尾、Error 证据与两处坏味道 ([b2f473c](https://github.com/solidSpoon/DashPlayer/commit/b2f473ce7086c46de1de4da8b292822f1f2b401f))
* **log:** 转录需求上报失败不再静默吞掉 ([3e6c744](https://github.com/solidSpoon/DashPlayer/commit/3e6c7444f9d6fad6e302335962ad5906357927f5))
* **log:** 降噪播放 ready 回调与字幕翻译回推链路日志 ([f035743](https://github.com/solidSpoon/DashPlayer/commit/f0357432ee9d67e59be2e3a559626d05f58e9fbe))
* 修复 issue 模板 frontmatter、日志路径指引，移除无效的 requiredHeaders ([3423d15](https://github.com/solidSpoon/DashPlayer/commit/3423d1543ec0060495baa65ee0b56c5f313e0fd1))
* 收藏片段直翻腾讯补 tencent 限流 ([c8a1864](https://github.com/solidSpoon/DashPlayer/commit/c8a18643499f0148d68aa7ff99b52045e2efeb2d))

## [Unreleased]

### Changed

- Refactored logging to remove tag-based filtering and APIs.
- Added `src/vite-env.d.ts` to fix `import.meta.env` TypeScript typing.
