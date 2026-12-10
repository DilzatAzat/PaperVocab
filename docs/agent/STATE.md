# 当前状态

更新时间：2026-12-10

## 最新检查点：v0.4.0 普通读者友好升级正式发布、三安装包 SHA-256 核验与官网/README 钉牢

- 公开 Release 发布：已推送 `master` 与标签 `v0.4.0`，统一三平台发布流水线 [`#48498831966`](https://github.com/DilzatAzat/PaperVocab/actions/runs/48498831966) 一次全绿通过（`macOS aarch64` 3m9s、`macOS x64` 6m45s、`windows` 5m29s、`publish` 9s），公开页 `https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0`。
- 公开资产真实下载与 `SHA256SUMS.txt` 复核（3/3 `OK`）：
  - `PaperVocab_0.4.0_x64-setup.exe`：4,487,510 字节，SHA-256 `1d7943a0cd0e1197722664260d47de2181383530c5eb109039ddac77eb327ded`（未签名）
  - `PaperVocab_0.4.0_aarch64.dmg`：7,350,336 字节，SHA-256 `7f38a6c65bd2b87b8b78c8261a940895745f92de2195017bb60ab0ddcd72373f`（ad-hoc 签名未公证）
  - `PaperVocab_0.4.0_x64.dmg`：7,740,700 字节，SHA-256 `b54298bd1792d2b2f61c128926fc517818162bc5951e0c169b793b2cc9c2291f`（ad-hoc 签名未公证）
- 核心面向非技术读者的产品升级：
  - **首次打开 30 秒互动论文演练场（`src/components/TrySandbox.tsx`、`src/sandbox-samples.ts`）**：零配置点击示例论文中的高亮学术词即可体验离线双语释义、跨论文遇见（`normalization`）与原句挖空复习。
  - **6,372 词跨学科离线学术词典（MIT）**：原创双语词典从 3,272 词扩充至 **6,372 词**（738.2 KiB），补齐医学/临床、生物/神经科学、理化/材料、经管/金融、法律/政策、心理/社科与通用学术词，六大跨学科 180 词探针基准命中率 100%。
  - **原生开机自启 + 后台静默托盘启动（`src-tauri/src/autostart.rs`）**：macOS 写入用户级 `LaunchAgents` plist、Windows 写入 `HKCU\...\Run`，携带 `--background` 静默驻留托盘。
  - **原生文件夹选择器 + 应用内检查更新（`src-tauri/src/sources.rs`、`src-tauri/src/updater.rs`）**：Obsidian 笔记库支持 macOS/Windows 系统原生文件夹弹窗选择；设置页支持一键检查 GitHub Releases 最新版本并仅允许打开官方域名链接。
  - **克制去黑话设置与引导**：设置页首屏展示离线词典就绪状态，高级 API 配置默认折叠（已保存密钥自动展开），收词后不再反复催促配置 API，macOS `tccutil` 重置命令收进故障排查折叠区。
- 官网 `site/release.js`、`site/index.html`、`site/app.js`、双语 README、`docs/GETTING_STARTED*.md` 与 `tests/site-release.test.mjs` 已同步钉牢真实核验的 `v0.4.0` 资产。

## 历史检查点：v0.3.0 旗舰正式发布、三安装包 SHA-256 核验与官网/README 钉牢

- 公开 Release 发布：已合并 `master` 并打标签 `v0.3.0`，统一发布流水线 [`#48068294483`](https://github.com/DilzatAzat/PaperVocab/actions/runs/48068294483) 全部绿灯通过（`windows` 5m27s、`macOS aarch64` 2m36s、`macOS x64` 9m50s、`publish` 12s），公开页 `https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.3.0`。
- 公开资产真实下载与 `SHA256SUMS.txt` 复核（3/3 `OK`）：
  - `PaperVocab_0.3.0_x64-setup.exe`：4,260,768 字节，SHA-256 `a9ae8de1c61466ed636d2c5a1eacb8c41404dd4fb39a7ffe95d2b4d4fa747828`（未签名）
  - `PaperVocab_0.3.0_aarch64.dmg`：7,055,504 字节，SHA-256 `63934f400bcfe75c8bde1b9356471e01003cd81d255d6fb7c23793505bceafd2`（ad-hoc 签名未公证）
  - `PaperVocab_0.3.0_x64.dmg`：7,435,868 字节，SHA-256 `6e9a9344ac796b9b61bc4406424c81278189dd7d73fa706b8f9f2cc3edc580db`（ad-hoc 签名未公证）
- 官网 `site/release.js`、`site/index.html`、`site/app.js`、双语 README 与 `tests/site-release.test.mjs` 已全部钉牢真实核验的 `v0.3.0` 资产与说明；临时开发分支 `v0.3.0-flagship` 已清理，仓库保持唯一 `master` 主干。
- 本机 `/Applications/PaperVocab.app` 已安装最新 `v0.3.0`（19.25 MiB，`arm64`，`codesign --verify --deep --strict` 通过，已执行 `tccutil reset Accessibility com.papervocab.app`），待勾选一次辅助功能后可重拍展示“自动原句提取 + FSRS-5 论文原句挖空 + 一键跳回原页”的 `v0.3.0` 演示视频。

## 历史检查点：v0.3.0 旗舰升级（真原句捕获、FSRS-5 原句挖空复习、跳回原页与 Obsidian Vault 同步）

- 工作分支：`v0.3.0-flagship`（版本号已在 `package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 升级至 `0.3.0`，双语发布说明 `docs/releases/v0.3.0.md` 与 `docs/GETTING_STARTED*.md` 已同步）。
- Rust 后端核心升级（`src-tauri/`）：
  - `capture.rs`：新增 `clean_pdf_text` 自动修复 PDF 跨行断词连字符（`repre-\nsentation`）与连字字符（`ﬁ`/`ﬂ`/`ﬀ`/`ﬃ`/`ﬄ`）。
  - `capture/macos.rs`：新增 `AXDocument` 本地 PDF 路径解码 + 窗口标题页码解析 + 原生 `PDFKit` 单页无歧义完整原句提取（零剪贴板、零新增 crate），并记录 `source_path` 与 `source_page`。
  - `capture/windows.rs`：接入 Windows UI Automation `TextPattern` 尝试读取周围原句，不支持的阅读器平滑降级到剪贴板。
  - `fsrs.rs` & `lib.rs`：纯 Rust 实现标准 FSRS-5 引擎（4 档评分 `again`/`hard`/`good`/`easy` + 旧评分向后兼容），数据库增量迁移 `source_path`/`source_page` 与 FSRS 字段（兼容既有 v0.2.0 SQLite 与 JSON 备份），`list_due_reviews` 返回实时 `review_intervals` 分钟数；明确无 API Key（`has_api_key = 0`）的离线取词直接跳过钥匙串读取（含可计数凭据单测）。
  - `sources.rs` & `exports/markdown.rs`：新增安全校验的 `open_encounter_source`（校验存在且为 `.pdf` 后打开，macOS Preview 支持跳页、Windows `ShellExecuteW`）与 `sync_obsidian_vault`（校验目录、写入设置并幂等更新 `PaperVocab Glossary.md` 保留手写笔记）。
  - `lexicon.rs` & `data/academic_lexicon.tsv`：原创 MIT 双语学术词典扩充至 **3,272 条**（290 KB），新增拉丁/希腊学术复数、不规则动词、英美拼写与连字符词回退匹配，实测 80 词论文基准集命中率达 100%。
- 前端升级（`src/`、`tests/frontend.test.mjs`）：
  - `ReviewPage.tsx`、`encounters.ts`、`review-keys.ts`：上线 **FSRS-5 论文原句挖空复习**（`maskWordInSentence`、`canCloze` 防未匹配泄密降级、`formatInterval` 支持分/时/天/月/年、`1`/`2`/`3`/`4` 快捷键）。
  - `CapturePopup.tsx` & `EncounterHistory.tsx`：每次新取词自动 `scrollTop = 0` 回顶，来源展示页码标签。
  - `LibraryPage.tsx` & `SettingsPage.tsx`：展开遇见时间线支持点击「打开原论文 · 第 N 页 ↗」；设置页支持 Obsidian Vault 目录一键同步。
- 本轮本地验证：`node --check site/app.js && node --check site/release.js`、`node --test tests/*.test.mjs` **101/101 通过**、`tsc --noEmit`、`vite build`、`git diff --check`、`cargo fmt --check`、`cargo clippy --locked --all-targets -- -D warnings`、`cargo test --locked` **45/45 通过**。待远端 `windows-latest` + `macos-15`/`macos-15-intel` CI 全绿后合并 `master` 并发布 `v0.3.0`。

## 历史检查点：v0.2.0 统一双平台正式发布、公开包 SHA-256 核验与官网/README 同步

- 公开 Release 发布：`master` 已快进合并至 `f3dc519` 并打标签 `v0.2.0`，GitHub Actions 统一发布工作流 [`Release Windows and macOS installers #47794643359`](https://github.com/DilzatAzat/PaperVocab/actions/runs/47794643359) 全部通过（`windows` 3m54s、`macOS aarch64` 9m19s、`macOS x64` 13m1s、`publish` 14s），公开页面为 `https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.2.0`。
- 公开资产真实下载与 SHA-256 复核（下载至 `/tmp/papervocab-v020-verify/`，`shasum -a 256 -c SHA256SUMS.txt` 3/3 `OK`）：
  - `PaperVocab_0.2.0_x64-setup.exe`：4,214,443 字节，SHA-256 `9c3bdeae20438a2fd38f41d13193bfcd7e9e7cbb8a3184136c88acd04d88c0f8`（未签名）
  - `PaperVocab_0.2.0_aarch64.dmg`：6,415,478 字节，SHA-256 `3d2af52cd5e86f12a850c130b46cd541b4701a0fb67b25f3c175c4c5b55387c1`（ad-hoc 签名，未公证）
  - `PaperVocab_0.2.0_x64.dmg`：6,745,469 字节，SHA-256 `bbedcbc8cebac33d7be490bda5734a6e8f4141cb29cf8342bd901a0250bf43be`（ad-hoc 签名，未公证）
- GitHub 仓库元数据（About 简介、Homepage `https://dilzat.com/PaperVocab/`、12 个 Topics）已更新；`site/release.js`、`site/index.html`、`site/app.js`、`README.md`、`README.zh.md` 与 `tests/site-release.test.mjs` 已同步钉牢真实核验的 `v0.2.0` 下载链接、校验值与三协议/双语/离线词典说明，同时保持未签名说明、示意非录屏标注与待补齐真机验收边界。
- 本机 `v0.2.0` `PaperVocab.app`（17.41 MiB，`arm64`，`codesign --verify --deep --strict` 通过）已重编安装至 `/Applications/PaperVocab.app` 并完成用户亲手授权辅助功能后的真实双论文实机录屏（Preview 阅读 `Deep_Residual_Learning.pdf` 与 `Attention_Is_All_You_Need.pdf`，双击选中 `residual` 触发 `⌃⇧L` 离线词典与 `Encounter 2 · from 2 papers` 遇见史，点击 `Open in library` 展开按论文分组时间线）；录制前备份的个人 SQLite 数据库已逐字节还原（SHA-256 `6334df0e...` 一致）。
- 已产出并验收双语电影级演示素材：`site/media/demo-v020-en.gif`（2.8 MB，已嵌入 `README.md` 顶图）、`site/media/demo-v020-zh.gif`（3.0 MB，已嵌入 `README.zh.md` 顶图），以及两份 1080p60 3.8 MB 高清 MP4（位于被 `.gitignore` 忽略的 `output/demos/` 供社交与视频平台首发）。
- 仍待完成：多阅读器/真实 API/Windows 完整桌面安装卸载验收、SignPath 免费代码签名申请（及后续 Apple Developer ID 公证）、按 `docs/LAUNCH.md` 启动外部社区传播。

## 历史检查点：v0.2.0 统一三平台发布准备与全量门禁通过

- 词库与前端细节增强：
  - 原创 MIT 许可离线学术词典 `src-tauri/data/academic_lexicon.tsv` 从 878 条扩充至 **2,817** 条学术高频词头与短语（保留大小写缩写区分），同步更新 `tests/lexicon.test.mjs` 与 `src-tauri/src/lib.rs` 恢复测试用例。
  - `src/presets.ts` 将 `keyHint` 对齐后端 `same_provider` 的 origin（scheme + host + port）比对逻辑，避免跨端口或协议误判可复用旧密钥。
- 统一 `v0.2.0` 双平台 Release 管线与文档：
  - `package.json`、`src-tauri/Cargo.toml`、`src-tauri/Cargo.lock`、`src-tauri/tauri.conf.json` 版本号统一升至 `0.2.0`，新增双语发布说明 `docs/releases/v0.2.0.md`。
  - `.github/workflows/release.yml` 升级为 `v*.*.*` 单标签并行构建 Windows x64 NSIS、macOS Apple Silicon (`aarch64`) DMG、macOS Intel (`x64`) DMG（含 `lipo` / `codesign` / `hdiutil` / 8 秒启动烟测），并在 `publish` 任务汇总 3 个安装包生成同一份 `SHA256SUMS.txt` 发布统一 Release。
  - `site/app.js`、`site/index.html` 与 `tests/site-release.test.mjs` 支持同一 `v*.*.*` Release 同时驱动 Windows 与双架构 Mac 下载（稳定版优先于旧 `macos-v*-beta.*`，且保留 v0.1.0 离线兜底校验与旧版兼容）。
  - 全面更新 `docs/GETTING_STARTED.md`、`docs/GETTING_STARTED.en.md` 与 `docs/LAUNCH.md` 以匹配 `v0.2.0` 零配置离线查词、7 主流预设 3 协议、遇见史、Obsidian/Anki 导出及 `tccutil reset` 排障。
- 本轮验证：`node --check site/app.js && node --check site/release.js`、`node --test tests/*.test.mjs` **89/89 通过**、`tsc --noEmit`、`vite build`、`git diff --check`、`cargo fmt --check`、`cargo test --locked` **41/41 通过**、`cargo clippy --locked --all-targets -- -D warnings` 全部通过。

## 历史检查点：Phase 2 核心落地（离线学术词典、原句遇见史、纸感统一与 Obsidian/Anki 导出）

- 工作分支：`phase2-encounter-moat`（基于已通过 Windows x64 + macOS arm64/x64 全量 CI 的 Phase 1 提交 `bcc850e` 切出；Phase 1 远端 CI 运行：`Windows #47614197512` 10m29s 通过并产出 `PaperVocab-windows-x64`，`macOS #47614197532` 双架构通过并产出 `PaperVocab-macos-aarch64` / `PaperVocab-macos-x64`）。
- 原创 MIT 许可离线学术词库：
  - 新增 `src-tauri/data/academic_lexicon.tsv`（700+ 条学术/科研高频词头与短语，保留 `mAP`/`MAP` 等大小写缩写区分，含中英文简明学术释义）与 `tests/lexicon.test.mjs`。
  - 新增 `src-tauri/src/lexicon.rs`：编译期嵌入 + `OnceLock` 内存索引，支持精确大小写优先、规范化小写、短语匹配与英文屈折还原。
- 双层释义与原句遇见史闭环（`src-tauri/src/`）：
  - `lib.rs`、`translation.rs`、`popup.rs`、`backup.rs`：扩展 `Word`（`translation_source`、`dictionary_pos`、`dictionary_meaning`、`latest_source_app/title/sentence`、`distinct_sources`）、`Encounter`（`source_app`、`source_title`、`context_meaning`、`capture_method`）与 `CaptureEvent`（`source_sentence`、`recent_encounters`、`distinct_sources`），含数据库增量迁移与旧备份向后兼容。
  - 无 API Key 且离线命中时 0 延迟直接返回 `translation_source = "dictionary"`（0 报错、0 外发请求）；有 API Key 时先展示离线义再异步带原句请求 LLM，按 `encounter_id` 精确写回 `context_meaning`，LLM 失败时平滑保底离线词典义。
  - `capture/macos.rs` 接入 `AXSelectedTextRange` + `AXStringForRange` 原句窗口读取与断句；`capture/windows.rs` 补齐前台应用/窗口标题采集与 `CF_HDROP` 文件剪贴板保护。
  - 新增 `src-tauri/src/exports/`：Obsidian Markdown 分组导出与幂等合并（保留用户手写笔记），以及纯 Rust 无新增依赖生成的标准 Anki `.apkg` 牌组导出（稳定 Note GUID 防重复导入）；注册 `list_word_encounters`、`export_markdown`、`export_anki_apkg`。
- 前端学术纸感统一与交互升级（`src/`、`index.html`、`tests/frontend.test.mjs`）：
  - 统一为暖纸色 + 深森林绿 + 英文衬线词头视觉系统，移除玻璃模糊割裂感。
  - 新增 `src/components/EncounterHistory.tsx` 与 `src/encounters.ts`：浮窗展示双层来源徽标与「第 N 次遇见 · 来自 M 篇论文」遇见史卡片（高亮原句目标词，无原句安静降级）；词本支持按论文分组与按需展开完整遇见时间线；设置页接通 Obsidian `.md` 与 Anki `.apkg` 一键导出；首次引导不再把 API Key 设为使用前提。
- 2026-12-07 多原生协议与主流模型预设升级：
  - 后端 `src-tauri/src/translation.rs` 与 `lib.rs` 接入三大原生协议：`openai`（Chat Completions）、`anthropic`（Messages `/v1/messages` + `x-api-key` + `anthropic-version`）、`gemini`（`generateContent` + `x-goog-api-key` Header，密钥绝不拼进 URL），并阻止跨 origin 重定向转发凭据；`save_settings` 与 `test_api_connection` 严格校验协议与 origin，切换服务商/协议时禁止静默复用旧密钥。
  - 前端 `src/presets.ts`、`src/pages/SettingsPage.tsx`、`src/messages.ts` 移除冷门预设（`SiliconFlow`/`Ollama`），改为 **DeepSeek · OpenAI · Claude · Gemini · 通义千问 · Kimi · 智谱 GLM · 自定义** + 三协议联动选择与跨服务商密钥提示。
  - 本轮验证：`node --test tests/*.test.mjs` **81/81 通过**、`tsc` / `vite build` / `git diff --check` 通过；`cargo fmt --check`、`cargo test --locked` **41/41 通过**（含三协议本机 mock HTTP 端到端测试与跨服务商密钥零外发断言）、`cargo clippy -D warnings` 通过。
- 2026-12-07 macOS 真机首测修复（3 项）：
  - 启动零钥匙串密码弹窗：`get_settings` 优先内存缓存，冷启动仅读 SQLite 非敏感布尔标记 `has_api_key`（不触碰 Keychain、不存密钥原文）；macOS 覆盖写入改走 `Security.framework` 直接新增/更新，避免 `keyring::set_password` 内部先查旧密钥触发弹窗。
  - 原生 macOS 浮窗适配：`src/components/CapturePopup.tsx` 在 macOS 下将关闭键移至左上角（`12px` 珊瑚红点 + 悬停现 `×` + `24px` 非激活首击热区，Windows 保持右上角 `×`）、收紧 `38px` 顶栏与 `0.5px` 细边框；`src-tauri/src/popup.rs` 启用圆角裁切与 `invalidateShadow()`，浮窗默认高度增至 `340px`。
  - 辅助功能重置引导：设置页在 macOS 未授权时展示可一键全选复制的 `tccutil reset Accessibility com.papervocab.app` 提示（单测与 `tauri.conf.json` identifier 联动核对）。
  - 本轮验证：`node --test tests/*.test.mjs` **73/73 通过**、`tsc` / `vite build` / `git diff --check` 通过；`cargo fmt --check`、`cargo test --locked` **37/37 通过**（含 4 项可计数凭据冷启动单测）、`cargo clippy -D warnings` 通过；重编 `PaperVocab.app`（17.27 MiB，`codesign --verify --deep --strict` 通过）已安装至 `/Applications/PaperVocab.app` 并执行 `tccutil reset Accessibility com.papervocab.app`。
- 本轮实际本地与远端 CI 验证：
  - `node --test tests/*.test.mjs` **69/69 通过**（含词库校验、遇见史/双层释义/导出单测、英文优先 README 及官网可交互遇见史预览单测）；`node --check site/app.js && node --check site/release.js`、`./node_modules/.bin/tsc --noEmit`、`./node_modules/.bin/vite build`、`git diff --check` 全部通过。
  - `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check`、`cargo test --locked`（**33/33 通过**，含本机 `127.0.0.1` mock HTTP 端到端测试、断网 0 请求断言与 `.apkg` SQLite 反向读取校验）、`cargo clippy --locked --all-targets -- -D warnings` 全部通过。
  - **远端双平台 GitHub Actions CI（提交 `c152a80`）全部通过**：`Windows Checks and Installer`（`#47738076192`，产出 `PaperVocab-windows-x64`）与 `macOS checks and installers`（`#47738076188`，产出 `PaperVocab-macos-aarch64` 与 `PaperVocab-macos-x64`）。
  - 本机 Phase 2 `PaperVocab.app` 构建通过并已安装至 `/Applications/PaperVocab.app`（`arm64`，17.24 MiB，内嵌词库与 Phase 2 全功能主程序仅增 348 KB / +2.01%，`codesign --verify --deep --strict` 通过，ad-hoc 签名）。
  - 英文优先 `README.md` + 完整中文 `README.zh.md` + `README.en.md` 兼容入口及 `site/` 可交互「遇见史 + 离线/语境双层释义」预览已完成，Playwright 实测 1280/390/320px 中英文全部 16 种互动状态无横向溢出，下载校验/未签名声明保持原样。
- 仍待实测：真实 PDF 阅读器中的 macOS AX 原句提取与重复遇见浮窗实测、真实 API 与 Anki 导入体验、15 秒真机实拍 GIF、Windows 真机完整验收与代码签名申请。

## 历史检查点（2026-12-06）：Phase 1 跨平台单主干与 macOS/UI 升级改造收尾

- 工作分支：`phase1-cross-platform`（基于 `master` `a1afff2` 切出；基线提交 `0abcd73` 已将 `origin/codex/macos` 的双平台基础与 `master` 主页/文档统一到单主干）。工作目录已迁移至 `/Users/dilzay/projects/PaperVocab`，`.playwright-mcp/` 已加入 `.gitignore`。
- 后端与 macOS 底层改造（`src-tauri/` & `.github/workflows/`）：
  - 新增 `src-tauri/src/popup.rs`：macOS 原生非激活 `NSPanel` 浮窗、光标旁定位 + 显示器可见区夹边（支持负坐标外接屏）、后端托管 `PopupState` 防止关闭浮窗后被迟到译文重新弹开，新增 `start_capture_drag`、`dismiss_capture_popup`、`get_latest_capture`、`open_main_window`。
  - 新增 `src-tauri/src/translation.rs` 与 `src-tauri/src/lib.rs` 改造：强健 LLM JSON 提取（剥离 `<think>` 与代码围栏）、异步 `retry_translation`、启动回收异常遗留 `pending` 词条并写入 `translation_message`、修复 `list_due_reviews` 按最近一次复习判断到期、`upsert_word` 单事务 + 4096 字节校验、Keychain 内存缓存、新增 `get_library_stats` 与 `test_api_connection`。
  - `src-tauri/src/capture/macos.rs` 优先 `AXSelectedText` 无痕取词并保留受控 `⌘C` 剪贴板快照恢复，同时采集来源应用/窗口标题；默认快捷键统一为 `CTRL+SHIFT+L`；macOS 主窗启用原生 `Overlay` 标题栏；`.github/workflows/macos.yml` 与 `windows.yml` 已接入 `master` 与 `phase1-cross-platform`。
- 前端模块化与体验改造（`src/`、`index.html`、`tests/frontend.test.mjs`）：
  - 拆分 `src/components/`、`src/pages/`、`src/i18n.ts`、`src/messages.ts`、`src/preferences.ts`、`src/presets.ts`、`src/shortcut.ts`、`src/speech.ts`、`src/hooks.ts` 等模块；新增 Mac 原生标题栏适配、自适应深浅色主题、中英文 UI 切换、首次上手引导、AI 服务商预设与测试连接、快捷键录制器、浮窗就地操作（朗读/复制/忽略/跳词本/重试）、5 秒撤销删除 Toast、复习快捷键与 JSON 导入导出 UI。
  - 已完成 3 处前后端联调对齐：`CapturePopup` 拖动调用 `start_capture_drag`（并保留 webview 回退）、`useTauriEvent` 按当前窗口 label 过滤事件（防止 `emit_to("main", ...)` 串入浮窗）、`Word.translation_message` 在词本与浮窗失败态优先展示。
- 本轮实际本地验证（macOS Apple Silicon `arm64`）：
  - `node --test tests/*.test.mjs` 45/45 通过；`./node_modules/.bin/tsc --noEmit` 通过；`./node_modules/.bin/vite build` 通过；`git diff --check` 通过。
  - `cargo fmt --manifest-path src-tauri/Cargo.toml --all -- --check` 通过；`cargo test --locked --manifest-path src-tauri/Cargo.toml` 24/24 通过；`cargo clippy --locked --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings` 通过。
  - Tauri v2 capability/ACL 与密钥边界复核通过：两扇窗口通过 `core:default` 具备事件监听/定向发送权限，浮窗新增命令已全部注册，前端 `localStorage` 仅保存主题/语言偏好，不含 API 密钥。
  - `pnpm exec tauri build --bundles app` 成功产出 `src-tauri/target/release/bundle/macos/PaperVocab.app`（16.91 MiB），`lipo -archs` 确认 `arm64`，`codesign --verify --deep --strict` 通过（ad-hoc 签名）；本机 5 秒启动烟测通过（PID 35184 存活 5.005s，stdout/stderr 为 0 字节，无崩溃或 panic，SIGTERM 正常回收）。
- 仍待实测：macOS 交互式桌面验收（按 `docs/MACOS_TEST.md` 实测原生红绿灯/拖动/真实 PDF `⌃⇧L` 无痕取词/浮窗不抢焦点与拖动/真实 API/导入导出）、Windows 平台编译 CI 与真机完整验收（按 `docs/WINDOWS_TEST.md`）、代码签名与公证均保持待实测，不提前宣称通过。

## 历史检查点（2026-10-01）：README 与宣传主页更新

- 本轮在 `C:/Users/ROG/.codex/worktrees/download-trust/paperVocab`、`codex/launch-refresh` 工作，起点 `0dbcd64` 与 origin/master 一致。Desktop 项目的 Mac 分支和已有未提交修改保留。
- 双语 README 改为用途、平台下载、第一个词、实用功能、FAQ 和反馈优先；新增双语首次使用指南、公开反馈表单、1200×630 分享图及可编辑 SVG。图示明确标为示意，不是真实软件录屏或 API 验收证据。
- 宣传页改为暖纸色与深绿色，加入可关闭/恢复的选词、释义、复习三阶段示意、配置指南、FAQ 与反馈。完整双语、Windows/Mac 下载、精确版本校验和网络失败备用入口保留，未签名说明直接可见。
- `docs/LAUNCH.md` 包含首批 20 位试用者目标、两周行动顺序、真实演示脚本、渠道策略和中英文文案。目标数字不是已有用户；没有发社交帖、联系他人或投广告。GitHub About/topics/social preview 是待维护者设置的建议。
- 实际本地验证：`pnpm test` 27/27、两份主页 JS 语法、TypeScript、Vite、`git diff --check` 通过。新鲜只读 Reviewer 独立复验 27/27、相对链接、SVG XML 和事实声明，无阻断发现。主线程浏览器验证中英文 1280/390/320px 无横向溢出，三阶段、关闭/恢复、主动揭示、双语指南与完整哈希均正确。
- 本轮没有改变桌面业务或安装包；真实 PDF、真实 API、完整卸载、Windows 签名和 Mac 真机验收继续待完成。
- 提交 `c3f4dd3` 已正常推送 master；Pages `36851903616` 和 Windows Checks/Installer `36851903701` 成功。正式主页和分享图 HTTP 200；浏览器已核对正式站复习主动揭示/双语指南、两个 README 1200×630 横幅加载与语言互相切换。
- 公开反馈表单实际渲染正常，未填写或提交 Issue。发现 GitHub 默认预选首项，已将“还未尝试”移到第一项，避免默认值误算成功；YAML 解析和独立复核通过。正式站截图为忽略的 `output/playwright/launch-refresh-live.jpg`。
- 产品介绍与主页任务完成。下一条可执行动作：按 `docs/LAUNCH.md` 先补真实 PDF/API 全流程验收并录制 30–45 秒演示，再邀请首批论文读者。签名申请和完整卸载验收继续使用既有清单；没有声称会话结束后自动发帖或继续执行。

## 已验证

- Windows 10/11、Node/npm/pnpm、Rust/MSVC、WebView2、SQLite CLI 可用。
- node_modules/.bin/tsc.cmd --noEmit 通过。
- node_modules/.bin/vite.cmd build 通过。
- cargo check --manifest-path src-tauri/Cargo.toml 通过。
- cargo test --locked --manifest-path src-tauri/Cargo.toml 通过（11 个测试，含目标语言规范化、旧设置迁移、语言切换 stale、翻译响应别名、翻译 generation 竞态、剪贴板旧内容/恢复条件判断和备份导入导出）。
- cargo fmt --all -- --check、node --test tests/*.test.mjs 通过。
- cargo clippy --locked --all-targets -- -D warnings 通过。
- Tauri NSIS 构建已通过，生成 x64 安装包；最新 release exe 的 PE Subsystem 为 2 (Windows GUI)。
- 当前本地安装包：`src-tauri/target/release/bundle/nsis/PaperVocab_0.1.0_x64-setup.exe`，SHA-256 为 `FFF47C55EDA27DE7A9F27A6B6B875F0097551BCADABAC808B3F36F75A2F67FC7`；release exe PE Subsystem 为 2（Windows GUI）。
- 已用 Windows 桌面启动 release exe，进程存在且主窗口标题为 PaperVocab；此前已检查中文工作台显示正常。
- 已完成独立宣传主页 `site/`：中文默认、中英文切换、产品流程说明、GitHub 仓库入口和 Release 下载入口；新增 GitHub Pages 工作流，部署时自动写入真实仓库地址。
- 已补充 GitHub 发布、自定义域名和双语宣传文案文档；主页本地静态服务器首屏、桌面布局和移动断点已检查。
- 公开仓库 `https://github.com/DilzatAzat/PaperVocab` 已创建，`master` 已推送；GitHub Pages 已启用，第二次工作流运行成功，`https://dilzatazat.github.io/PaperVocab/` 返回 HTTP 200。
- 主页在浏览器中确认无 Release 时显示“安装包尚未发布”并链接 Releases；新增 4 项发布入口测试，总计 `pnpm test` 7 项通过。Release 工作流已加入 tag/package/Tauri/Cargo 版本校验。
- 首轮 GitHub Windows CI 运行 `36543891519` 成功，包含前端构建、Rust 检查、NSIS 构建；上传了 `PaperVocab-windows-x64` 临时工件（14 天保留，非公开 Release）。
- 390×844 移动视口和 1280×720 桌面视口的中英文首屏均显示下一段内容，页面无横向溢出，释义预览不遮挡正文。
- 宣传页文案已改为“使用流程”和阅读/翻译主线，移除导航和整段开源宣传；GitHub 仓库入口保留在页脚。API 协议和目标语言均按当前实现表述，手机复习、跨设备接续及更多 API 协议标为后续方向。
- 本轮本地验证：`pnpm test` 7/7、`node --check site/app.js`、`pnpm exec tsc --noEmit`、`pnpm exec vite build`、`cargo check`、`cargo test` 11/11、`cargo fmt --check`、`cargo clippy -D warnings`、`git diff --check` 通过；宣传页文案已更新为目标语言和 OpenAI Chat Completions 兼容协议说明。
- 本轮界面更新已将“今日收词”和“全部单词”合并为“收词汇总”，默认展示全部词，日期筛选可选并可清除，同时展示当前筛选结果和本地词库总数。
- 桌面主窗改为自绘无边框标题栏，侧栏、收词区、统计区、列表和设置页采用轻量玻璃材质；导航、搜索、日期、状态、删除和关闭操作改用 Lucide 图标。主窗关闭仍交由现有 Tauri close handler 驻留托盘。
- 浏览器视口复验：1280×720 和 390×844 无横向溢出，移动端手动收词输入高度正常；设置页在窄视口可滚动展示。
- 本轮修复标题栏权限和交互：主窗 capability 现在允许最小化、最大化/还原、关闭和拖动；标题栏改为标准三按钮，整条标题栏可拖动。浮窗单独使用隐藏/拖动权限，内容区支持滚动，关闭按钮固定在底部。
- 已将 PaperVocab 图标升级为论文书页与光标星芒标记，重新生成 `src-tauri/icons/icon.ico`，应用内品牌标记同步使用 `public/brand-mark.png`。
- 本轮将取词浮窗顶部改为从窗口上沿开始的 62px 有色拖动区，正文仍独立滚动。Windows 11 实测标题区中部拖动位移 `(+120,+64)`，靠近上沿 8px 拖动位移 `(-80,-40)`；实际浮窗顶部关闭按钮点击后隐藏。
- 品牌标记改为深色底纸页字母 P，已同步 SVG、ICO 和应用内 PNG。Cargo `build.rs` 现追踪 `icons/icon.ico`，避免图标变更时复用旧 Windows 资源库。重建并静默覆盖安装后，从 release exe 与已安装 exe 提取的 32px 图标逐像素一致，桌面快捷方式指向新 exe 且 Windows 快捷方式图标提取结果为新 P 标记。
- Windows 11 上使用无选区测试触发真实浮窗，提示“没有新的可复制文本”，未创建单词或遇见记录；两个临时测试窗口已关闭，测试时意外产生的一条收词已按精确时间和 ID 清理，数据库复核为 0 词、0 遇见。
- 2026-10-01 品牌图改为单枚 Berkshire Swash 装饰性 P，去掉横线和底部蓝色；SVG、ICO、应用内 PNG、宣传页标记同步。字体轮廓的 SIL OFL 许可文本已收入仓库。NSIS 重建成功，静默覆盖安装退出码 0；release 与已安装 exe 提取图标的 PNG SHA-256 一致。已安装程序可启动，进程和主窗口标题均为 PaperVocab。
- 宣传页新增与当前软件一致的收词汇总预览：搜索、首次收录日期筛选、词库总数、重复遇见次数；中英文文案同时更新，并明确选中文本会发送至自选翻译 API。Playwright 检查 1280px、390px 和 320px，词库预览完整、无横向溢出；320×700 首屏露出下一段。公开安装包仍未发布，主页正确显示待发布状态。
- 日期筛选已修复 WebView2 原生空值显示 `yyyy/mm/日` 的混合语言问题：可见空值统一为“年 / 月 / 日”，选中后显示“2026年10月01日”；内部仍用 `YYYY-MM-DD`，未增加时区转换。浏览器及已安装 Windows 桌面版实测日历打开、Enter/Space 选择、Escape 取消和清除均正常；筛选 10 月 2 日为 0 条，清除后恢复 4 条，现有数据保留。`pnpm test` 7/7、TypeScript、Vite、NSIS 构建通过，覆盖安装退出码 0；独立只读审查无阻断发现。
- `v0.1.0` 已公开发布：Release 工作流 `36815368756` 和提交 `d462035` 的 Windows CI `36815352581` 均成功。公开资产 `PaperVocab_0.1.0_x64-setup.exe` 为 3,976,305 字节，真实下载 SHA-256 `97556ea2fcba7f92618017ac8795beeaec43a2e72bd495de6c28a1ae163c4efe` 与 `SHA256SUMS.txt` 一致；与此前本机构建的哈希不同，公开版本以此值为准。
- 已用下载的公开安装包执行静默覆盖安装，退出码 0；安装前后已有 SQLite 文件 SHA-256 一致。安装版成功启动，进程窗口标题 PaperVocab，EXE Subsystem 为 2（Windows GUI），现有数据保持 4 词、4 遇见、2 复习。此为安装/启动烟测，不包含完整卸载和真实 PDF 验收。
- 首屏与下载区使用同一真实安装包地址；静态已验证版本可在 GitHub API 失败时保留下载。`site/release.js` 已填写上述真实版本，双语 README 已加入直接下载和首次配置步骤，12 项测试、JavaScript 语法和差异检查通过。
- Pages 部署 `36816148025` 成功，`https://dilzat.com/PaperVocab/` 返回 HTTP 200。Playwright 在正式主页点击中文首屏和英文下载区按钮，均取得 3,976,305 字节安装包，SHA-256 与公开校验文件一致；中英文切换保持同一下载 URL。用路由拦截模拟 GitHub API 网络失败后，静态 `v0.1.0` 下载仍可用（仅版本查询使用 mock，下载文件为真实公开安装包）。

## 当前实现

Tauri 2 + React/TypeScript + Rust。后端实现托盘、单实例、全局快捷键、模拟复制、剪贴板序号判断、SQLite、Windows 凭据管理器、OpenAI Chat Completions 兼容请求和基础复习。捕获过程先保存原词，再异步翻译。

## 未验证/阻塞

- 真实 PDF 选区、快捷键冲突实际占用、托盘菜单、浮窗不抢焦点、翻译 API、剪贴板图片/并发保护和完整安装/退出流程仍需人工验收；本轮只验证了浮窗拖动/关闭、无选区提示和覆盖安装后的图标。
- JSON 导入导出后端命令已实现，备份已保留目标语言字段；完整导入/导出 UI 仍待补齐。
- 未使用真实 API 做翻译验证；未在真实 PDF、托盘、浮窗和安装包完整退出流程上重复人工验收；后续代码提交的 GitHub CI 结果仍需核对。此轮只完成静默覆盖安装和启动烟测，未测试卸载。
- 当前直接下载安装任务已完成，无下载发布阻塞。尚未进行代码签名，Windows 可能显示未知发布者或 SmartScreen 提示。
- 当前提交和远端状态以实际 Git 状态为准。本机旧构建与公开 CI 构建的校验值不同，使用时应核对对应包的校验文件。
- Playwright 生成的本地截图和会话目录不纳入版本控制。先前出现的根目录 `papervocab.exe` 与 `uninstall.exe` 没有纳入任何提交。

## 下一步

本轮直接下载安装任务已完成：公开 Release、主页、双语 README、真实下载校验及公开包安装/启动烟测均有证据。下一条可执行动作是按 `docs/WINDOWS_TEST.md`，使用真实可复制 PDF 和用户自己的 API 验收取词→释义→重启持久化→一次复习；不要把此次下载/安装烟测视为完整桌面验收。


## 2026-10-01 macOS 版与双平台下载

- 已建立并推送 `codex/windows`（保留 Windows 基线 `293e33e`）与 `codex/macos`；`master` 维护宣传主页，Mac 开发先切换对应分支。
- Mac 版共用现有界面、词库、翻译、目标语言、遇见和复习逻辑；实现 Command+C 取词、AX 应用/窗口焦点检查、修饰键等待、pasteboard 变化/有条件恢复、原生 Keychain、辅助功能授权入口、不抢焦点浮窗、Mac 菜单与日期回退。最低目标 macOS 11，CI 系统为 macOS 15。
- 本地 TypeScript、Vite、Node 19/19、Windows Cargo check/test 13/13/fmt/Clippy 均通过；Windows CI `36818234016` 与首轮双架构 Mac CI `36818234145` 成功。
- 独立审查发现并修复 Mac 浮窗首次点击和 DMG 校验写死版本两项；第二轮复核无新增阻断。
- 最终发布流程 `36819037816` 全部成功；tag `macos-v0.1.0-beta.1` 对应 `6101609`。两种架构前端/Rust 检查、DMG 构建、lipo、ad-hoc 签名、DMG 完整性和 8 秒启动均通过。
- 公开 DMG 已真实下载校验：Apple Silicon 6,351,305 字节，SHA-256 `92843639bd31e39a7066d038c4d39feeb4f026691959f521b0a6c0c7945812d3`；Intel 6,689,310 字节，SHA-256 `6592fb026881e0a1834fd5459f71309fa603d952efd2147eb7388b682feec4d3`；均与 Mac Release 的 SHA256SUMS 一致。Windows v0.1.0 下载保留。
- 双语主页与 README 已增加两种 Mac 芯片下载和真实备用元数据；主页提交 `d934927` 已推送，Pages `36820540213` 成功；正式站中文 Apple Silicon 和英文 Intel 下载实点击得到的两个 DMG 哈希均匹配，双语 1280/390/320px 无横向溢出。模拟 GitHub 版本 API 失败后，Windows 与两个 Mac 的真实备用下载仍可用。
- Mac 测试版仅有 ad-hoc 签名，无 Developer ID/Apple 公证。完整 PDF、权限授权、剪贴板并发、浮窗焦点/全屏、真实 API、安装卸载继续按 docs/MACOS_TEST.md 标为待桌面实测，不能将 CI 启动等同全部实测。
- 并行 Windows 签名/验收文档的本地修改已保留，未混入 Mac 提交或发布包。

## 2026-10-01 Windows 下载信誉与免费签名准备

- 当前工作位于独立 worktree `C:/Users/ROG/.codex/worktrees/download-trust/paperVocab`、`codex/download-trust`，基于 master `8136a3a`。原 Desktop 项目的 Mac 分支及未提交签名准备修改保留；没有修改博客、全局配置或替换已发布安装包。
- 用户选择优先免费开源签名审批。官方资料确认：SignPath 需要项目声誉、许可条件、MFA、团队角色和逐次人工批准；免费 Store MSIX 可作备选，但需要重新打包及兼容验收。详见 `docs/DOWNLOAD_TRUST.md`。
- 再次核查公开 Windows v0.1.0：3,976,305 字节，SHA-256 `97556ea2fcba7f92618017ac8795beeaec43a2e72bd495de6c28a1ae163c4efe` 与同 Release 校验文件匹配，Authenticode `NotSigned`。截图的 Edge 提示是少下载信誉提示，不能据此说已检出病毒或已证明安全。
- 新增 SignPath 实际表单对应的英文申请草稿、双语 `CODE_SIGNING_POLICY.md` 和 `PRIVACY.md`。截至核查：仓库 1 star/0 fork、Windows 包 5 次下载（含开发者验证），没有已核实广泛使用或媒体证据。MFA、本人联系人、角色和完整组件许可审计未完成。**未提交申请、未获批、未接入签名。**
- 官网中英文 Windows 下载区新增可展开说明、对应版本 Release/校验文件入口、真实大小和完整 SHA-256；未知新版清除旧版本的哈希/签名结论，API verification 不作为签名证据。Windows/Mac 双架构入口保留。双语 README 已链接签名与隐私说明。
- 已引入此前准备的 Windows 签名/真实验收文档和只读检查脚本，增加显式 `-AssetName` 支持浏览器 `(1)` 重名，不自动模糊匹配；未签名包仍被 `-RequireSigned` 拒绝。
- 本轮实际验证：`pnpm test` 24/24、两份主页 JS 语法、TypeScript、Vite、`git diff --check` 通过。PowerShell 5.1/7 均完成真实公开包校验及 11 个正/负例（重命名成功；缺失/错误条目、篡改字节、重复/坏格式、路径资产名、缺应用、重复文件、真实未签名门禁拒绝）。临时回归脚本 `C:/Users/ROG/AppData/Local/Temp/papervocab-check-trust.ps1` 不纳入仓库。
- 浏览器本地 1280px、390px、320px 中英文无横向溢出，下载说明、哈希及 Mac 链接正确；980px 也检查无横向溢出并保存真实截图至忽略的 `output/playwright/`。独立只读审查无新增阻断，独立 Node 24/24 与真实包校验通过。
- 本轮不改桌面业务代码，未在本机重新跑 Rust/安装器构建或真实 PDF/API/卸载流程；以前的未验收项继续保留。提交 `4bffc68` 已正常推送 master；Pages `36826644245` 和 Windows Checks/Installer `36826644274` 成功。
- 正式站 `https://dilzat.com/PaperVocab/` 返回 HTTP 200。浏览器确认中英文版本说明、完整哈希、隐私/签名政策和双平台下载地址正确；实际点击校验文件链接得到 `C:/Users/ROG/Downloads/SHA256SUMS.txt`，内容与真实 v0.1.0 包再次 MATCH。一次辅助 `downloadMedia` 获取超时，改用实际点击和 download 事件后成功，不将超时记成通过。截图保存于 `output/playwright/download-trust-live.jpg`（不纳入 Git）。

本轮工程任务已完成并发布。下一条签名动作：维护者阅读 `docs/SIGNPATH_APPLICATION.md`，补联系人/MFA/角色/许可与真实声誉证据，本人阅读协议后提交；服务审核未完成前继续明确未签名。审批后再按真实服务配置接入签名及新版本验收；会话结束后不会自行等待审批或继续运行。
