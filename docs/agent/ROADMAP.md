# PaperVocab 路线

## Phase 1：跨平台单主干与桌面体验升级（`phase1-cross-platform`）

- [x] 单主干整合 macOS/Windows 平台基础与双平台 CI 工作流（基线提交 `0abcd73`）
- [x] macOS 原生非激活 `NSPanel` 浮窗、光标旁定位夹边、`AXSelectedText` 优先取词、原生 `Overlay` 标题栏与 `CTRL+SHIFT+L` 默认快捷键
- [x] 后端可靠性升级：强健 LLM JSON 解析、异步 `retry_translation`、启动回收 `pending` 词条、修复 `list_due_reviews` 漏卡查询、`test_api_connection` 与 Keychain 缓存
- [x] 前端模块化重构：Mac 标题栏与自适应深色模式、中英文 UI、服务商预设/测试连接、快捷键录制器、浮窗快捷操作、撤销删除 Toast、复习快捷键与 JSON 导入导出 UI
- [x] 前后端 3 处联调对齐（原生面板拖动、窗口级事件 `target`、失败态 `translation_message`）、45 项前端单测、24 项 Rust 单测、Clippy 及本机 macOS `arm64` `.app` 构建与签名校验
- [ ] macOS 本机交互式桌面实测（`docs/MACOS_TEST.md`：真实 PDF 取词、焦点与拖动、真实 API、安装/重启恢复）与 Windows CI/真机回归验收
- [x] Phase 2 核心落地（`phase2-encounter-moat`）：内置原创 MIT 离线学术词典、双层释义流、macOS AX 原句提取与 Windows 来源/文件剪贴板保护、浮窗遇见史卡片、按论文分组词本、学术纸感视觉统一、Obsidian Markdown & Anki `.apkg` 导出，及本机 mock HTTP 端到端测试（69 前端/站点 + 33 Rust 全绿，Windows x64 + macOS arm64/x64 双平台 CI 全部通过）
- [x] Phase 2 门面与互动体验：英文优先 `README.md` + `README.zh.md` + `README.en.md` 兼容跳转，官网 `site/` 可交互「遇见史 + 双层释义」预览（Playwright 1280/390/320px 双语全态无溢出）
- [x] Phase 2 多原生协议与主流预设：接入 OpenAI 兼容 + Anthropic Messages (Claude) + Google Gemini 原生协议（Header 传 Key、跨 origin 隔离与防重定向泄漏），设置页升级为 DeepSeek / OpenAI / Claude / Gemini / 通义千问 / Kimi / 智谱 GLM / 自定义（81 前端 + 41 Rust 全绿）
- [x] `v0.2.0` 统一双平台发布准备：原创 MIT 离线学术词典扩充至 2,817 词，统一 `.github/workflows/release.yml` 三平台构建与共享 `SHA256SUMS.txt`，升级 `site/app.js` 稳定版解析与双语上手/推广指南（89 前端/站点 + 41 Rust 全绿）
- [x] `v0.2.0` 统一双平台发布与官网同步：合并 `master`、更新 GitHub 仓库 About/Website/Topics、发布统一 `v0.2.0` Release（Windows x64 + macOS Apple Silicon/Intel + 共享 `SHA256SUMS.txt`）、真实下载核对三安装包 SHA-256 并钉牢官网/README 链接
- [x] `v0.2.0` 真机双语电影级演示录制与 README 替换：在 macOS 真实 Preview + PaperVocab 录制中英文释义双版本 1080p60 MP4 与 `< 4MB` 高清 GIF，已替换 `README.md` 与 `README.zh.md` 顶图并无痕还原用户本地数据库
- [x] `v0.3.0` 旗舰打磨核心落地（`v0.3.0-flagship`）：PDF 跨行断词/连字清洗、macOS `AXDocument + PDFKit` 无痕原句与页码提取、Windows UIA `TextPattern` 原句提取、一键跳回原论文页码、纯 Rust FSRS-5 论文原句挖空四档复习、Obsidian Vault 目录一键同步、离线零钥匙串读取修复、浮窗回顶及 3,272 词双语词库（101 前端/站点 + 45 Rust 全绿）
- [x] `v0.3.0` 统一双平台正式发布与官网/README 钉牢：Windows x64 + macOS Apple Silicon/Intel 全绿通过并公开上线，三安装包 SHA-256 逐一核验，仓库保持唯一 `master` 主干
- [ ] `v0.3.0` 真原句+FSRS挖空实拍视频与冲刺大渠道：重新勾选本机辅助功能后重拍展示“双论文自动完整原句 + FSRS-5 原句挖空复习 + 一键跳回原页”的 `v0.3.0` 视频，同步推进 SignPath 签名与社区首发
- [ ] Phase 3：Windows UIA 原句捕获、离线词库继续扩充至 5,000 词、FSRS 间隔重复算法、Homebrew Cask / winget 与 Zotero / 浏览器扩展

## README 与宣传主页更新

- [x] 双语 README、首次使用指南、产品示意与公开首次体验反馈表单
- [x] 宣传主页视觉与交互更新，保留双平台下载和文件校验
- [x] 推广执行手册：真实演示、首批试用、渠道文案与反馈指标
- [x] 本地 27 项测试、构建、三个视口双语浏览器验证和新鲜独立审查
- [x] 本轮 master 推送、Pages/Windows CI 与正式站核验

验收：读者能看懂用途、找到对应平台安装包和 API 配置指南；示意与真实验收、免费软件与 API 收费、网页双语与中文桌面界面清楚区分。推广计划不得把目标人数当作实际用户，也不得未经授权发帖。

- [x] Harness：独立目录、状态入口、真实验证命令
- [x] M1 原型：单实例、托盘、全局快捷键、模拟复制、剪贴板序号和并发保护
- [x] M2 基础：SQLite 先保存、OpenAI 兼容翻译、密钥环、重试和竞态按记录写回
- [x] M3 工作台：收词汇总（全部词、可选日期筛选、搜索、删除）、复习、设置页面
- [x] M4 基础复习：三档评分和确定间隔
- [ ] M5：Windows 真机 PDF、安装包安装启动退出、mock 翻译服务和导入导出完整验收（代码门禁与 NSIS 构建已通过，桌面交互仍待人工执行；导入/导出 UI 尚未补齐）

## 发布主页

- [x] 独立双语宣传主页：`site/index.html`、`site/styles.css`、`site/app.js`
- [x] GitHub Pages 自动部署：`.github/workflows/pages.yml`
- [x] Release 下载入口、双语 README、发布/域名/宣传文档
- [x] 创建公开仓库 `DilzatAzat/PaperVocab`，推送 `master`，启用并验证 GitHub Pages
- [x] 品牌标记改为单枚艺术化 P；主页同步收词汇总、首次收录日期筛选和真实翻译 API 数据流
- [x] 发布首个 `v0.1.0` tag，公开 NSIS 安装包与 SHA-256 校验文件，真实下载并核对校验和
- [x] 正式宣传主页中英文按钮直接下载安装包，公开包安装/启动烟测通过；API 查询失败备用下载已验证
- [ ] 完成 `docs/WINDOWS_TEST.md` 中尚未验收的完整 Windows 系统交互，继续改进后续版本

## 后续方向（不属于当前桌面版）

- [ ] 支持更多翻译 API 协议；当前仅支持兼容 OpenAI Chat Completions 的服务。
- [ ] 支持更多目标语言或为同一单词保留多语言释义；当前可选中文、English、Deutsch、Français、日本語，单词只保留最近目标语言释义。
- [ ] 评估手机端复习和跨设备接续，先明确账号、同步和隐私模型。

## 第一版验收

配置 API 后，在可复制 PDF 中选中文本按 Ctrl+Shift+L，看到浮窗释义，重启仍能查看，并完成一次复习。


## macOS 版

- [x] 建立 Windows / macOS 平台分支，复用现有工作台和业务逻辑
- [x] 原生 Command+C/AX 焦点/pasteboard 保护、Keychain、辅助功能入口和浮窗适配
- [x] Apple Silicon 与 Intel CI：测试、Clippy、DMG、签名与启动烟测
- [x] 发布 macos-v0.1.0-beta.1，下载并核对两个 DMG 的 SHA-256
- [x] 宣传主页双语 Mac 下载和网络失败备用入口
- [ ] 交互式 Mac 桌面完成 docs/MACOS_TEST.md 的真实 PDF、权限、焦点、剪贴板、API 和安装卸载验收
- [ ] 取得 Apple Developer 签名凭据，完成 Developer ID 签名与 Apple 公证

## Windows 下载信誉与免费签名

- [x] 核查少下载提示、真实包哈希与未签名状态，比较免费及付费分发路线
- [x] 官网双语下载说明、精确版本元数据与校验入口，保留 Mac 两种下载
- [x] Windows 签名和真实 PDF/API/隔离卸载验收文档、只读检查脚本及 `(1)` 重名处理
- [x] SignPath 英文申请草稿、双语代码签名政策与隐私政策；本地验证和独立审查
- [x] 本轮官网正式部署与生产校验（Pages/Windows CI 成功，校验文件实际点击下载与真实安装包匹配）
- [ ] 本人核对联系人/MFA/团队角色/组件许可并补真实项目声誉，提交 SignPath 申请（未提交）
- [ ] 获批后接入可追溯 CI 与人工签名批准、验证 EXE/setup/实际卸载程序及时间戳，发布新版本（未获批、未签名）
- [ ] 如免费签名不可用，评估 Microsoft Store MSIX，完成数据迁移与桌面兼容验收

验收：签名及版本声明与实际文件相符，最终公开哈希可复核；签名不代替完整 Windows 功能验收，也不承诺新文件立即免 SmartScreen。
