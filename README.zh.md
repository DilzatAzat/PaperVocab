<p align="center"><a href="README.md">English</a> · <a href="README.zh.md"><strong>简体中文</strong></a></p>

# PaperVocab

![PaperVocab v0.2.0 macOS 实机录屏：离线学术查词与跨论文遇见史](site/media/demo-v020-zh.gif)

<p align="center"><strong>不是又一个翻译浮窗。<br>PaperVocab 记得你在哪篇论文里遇见过每一个词。</strong></p>

<p align="center"><a href="https://dilzat.com/PaperVocab/">产品主页</a> · <a href="#下载">下载 v0.4.0</a> · <a href="docs/GETTING_STARTED.md">首次使用指南</a> · <a href="https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml">反馈使用体验</a></p>

其他查词工具在浮窗关闭的那一刻就忘了这个词。PaperVocab 留下这次遇见：你在哪句话里读到它（当阅读器提供文本时）、来自哪篇论文、此前查过几次。

### 翻译器做不到的三件事

- **自动原句遇见史 + 一键跳回原论文页码。** 再次查到同一个词时，浮窗列出它在哪些论文里出现过及捕获的原句（macOS 支持辅助功能与本地 PDF 原生 `AXDocument + PDFKit` 无痕提取，Windows 支持 UI Automation `TextPattern`）。在时间线点 **「打开原论文 · 第 N 页 ↗」** 可直接跳回原 PDF。
- **6,300+ 跨学科离线学术词典，零门槛即开即用。** 内置原创 MIT 双语学术词典（覆盖计算机、医学、生物、理化、经管、法律、心理与社科），首次打开自带 **30 秒互动论文试划体验**，支持开机静默自启、Obsidian 原生文件夹选择与应用内更新检查；按需接入自带 API 即可叠加论文语境义。
- **FSRS-5 论文原句挖空复习 + Obsidian Vault 一键同步 & Anki 导出。** 直接拿你读过的论文原句挖空复习（`[ ______ ]` + FSRS-5 四档科学记忆曲线），一键幂等同步到本地 Obsidian 仓库目录（保留手写笔记），或导出标准 `.apkg` 牌组。

*顶部为 PaperVocab `v0.2.0` 在 macOS 桌面使用“预览”阅读两篇公开 arXiv 论文（`Deep_Residual_Learning.pdf` 与 `Attention_Is_All_You_Need.pdf`）的真实离线取词与跨论文遇见史录屏（内置离线学术词典，无需配置 API），后期叠加了步骤微标、`⌃⇧L` 按键提示与推近特写。多阅读器兼容、真实 API 与 Windows 完整桌面验收仍在持续补齐。*

**适合经常读英文论文的学生、研究者和工程师。** 软件免费、MIT 开源，无需 PaperVocab 账号，桌面界面支持**中文与 English** 切换。

## 下载

普通用户直接下载 `v0.4.0` 安装包，无需安装 Node.js、Rust 或打开开发终端。

| 平台 | 安装包 | 系统要求与版本 |
| --- | --- | --- |
| Windows | [下载 Windows x64](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64-setup.exe) | Windows 10/11 · v0.4.0 |
| Mac · M 系列 | [下载 Apple Silicon](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_aarch64.dmg) | macOS 11+ · v0.4.0 |
| Mac · Intel | [下载 Intel Mac](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64.dmg) | macOS 11+ · v0.4.0 |

Windows：双击安装，从桌面或开始菜单打开。缺少 WebView2 时，安装器需要联网下载运行时。Mac：选择对应芯片的 DMG，将应用拖入“应用程序”；取词前按设置指引授予辅助功能权限。

**校验与签名说明。** [v0.4.0 发布页](https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0)中的同一份 `SHA256SUMS.txt` 覆盖全部三个安装包，请按完整文件名核对你下载的文件。Windows 包**未签名**，可能出现 Edge“通常不会下载”、未知发布者或 SmartScreen 提示；Mac 应用仅使用 **ad-hoc 签名**，尚无 Apple Developer ID 签名和公证。详见[下载说明](docs/DOWNLOAD_TRUST.md)与[代码签名政策](CODE_SIGNING_POLICY.md)。各类 PDF 阅读器兼容性、真实 API 与完整安装/卸载验收仍在持续补齐，不承诺所有阅读器均兼容。

## 从第一个词开始

无需配置 API 或注册账号，安装即可查词。

1. **零配置离线查第一个词。** 在可复制文本的英文 PDF 或浏览器中选中 `robust`，按 `Ctrl+Shift+L`（Mac 显示为 `⌃⇧L`，可在设置中修改）并松开按键。浮窗会立刻展示离线学术释义，并将原词与这次遇见存入本地词本。
2. **按需配置自己的 API 解锁语境义。** 打开“设置 → 翻译服务”，直接点选 **DeepSeek、OpenAI、Claude、Gemini、通义千问、Kimi、智谱 GLM** 预设，或在三大原生协议（OpenAI 兼容、Anthropic Messages、Google Gemini）下自定义端点，填写密钥后先点**测试连接**。
3. **回看、FSRS-5 挖空复习与同步。** 在“收词汇总”按论文分组或展开时间线一键跳回原 PDF 页码；在“到期复习”体验论文原句挖空与 FSRS-5 四档评分（`1`/`2`/`3`/`4`）；随时一键同步到本地 Obsidian Vault 或导出 Anki `.apkg`。

没选到文本？可使用主窗口的手动输入备用入口（支持填入原句）。关闭主窗口会继续在托盘/菜单栏运行，从图标菜单选择退出才完全结束。

需要接口地址说明或 macOS 覆盖安装后的辅助功能重置命令（`tccutil reset Accessibility com.papervocab.app`）？详见[首次使用指南](docs/GETTING_STARTED.md)。**“设置已保存”不代表 API 已调用成功**，配置后请先点“测试连接”。

## 阅读时用得上的功能

| 阅读中的需要 | PaperVocab v0.4.0 的做法 |
| --- | --- |
| 不想折腾配置，先查词 | 内置 6,372 词跨学科 MIT 双语词典 + 首次打开 30 秒互动试划体验，断网 0 请求即时作答 |
| 想要结合论文语境的释义 | 双层释义流：先秒出离线词典义，再由自选 AI 结合捕获原句补充语境义；云端失败时平滑保底词典义 |
| 记住这个词在哪些论文里见过 | 遇见史卡片展示遇见次数、来源标题与原句（macOS 通过辅助功能采集原句；Windows 记录来源标题并支持手动补句） |
| 自由选择主流大模型 | 原生支持 OpenAI 兼容、Anthropic Messages（Claude）、Google Gemini 三大协议与 7 个主流预设，跨服务商密钥严格隔离 |
| 不打断阅读节奏 | macOS 非激活圆角 `NSPanel`（左上角原生关闭点）与 Windows 小浮窗，暖纸色浅/深色主题统一 |
| 接入你已经在用的工具 | FSRS-5 原句挖空复习（`1`/`2`/`3`/`4`）、原生选文件夹同步 Obsidian、纯 Rust Anki `.apkg` 导出、开机自启与应用内检查更新 |

桌面界面可在“设置 → 外观 → 界面语言”切换**中文 / English**。释义目标语言可选 **中文、English、Deutsch、Français、日本語**，默认中文。目前每个词保留最近一种目标语言释义，切换后可重新翻译。

## 常见问题

**只能用 OpenAI 吗？** 不是。`v0.4.0` 原生支持 **OpenAI 兼容 Chat Completions**、**Anthropic Messages（Claude）** 与 **Google Gemini**（通过 `x-goog-api-key` 请求头传密钥，不拼入 URL）三大协议，内置 DeepSeek、OpenAI、Claude、Gemini、通义千问、Kimi、智谱 GLM 预设与自定义端点。协议实现已通过本机 mock HTTP 端到端测试，但并非每家服务商和每个模型都经过真实付费账号逐一实测。

**可以离线使用吗？** 可以。内置的 6,372 词跨学科学术词典无需密钥与网络即可直接查词（0 网络外发），已保存词库、遇见史、复习和 Obsidian/Anki 导出也完全在本地运行。词典未收录的词会先保留原词，配置 API 后即可翻译或重试。

**我的词库和密钥会上传吗？** 词库保存在本机 SQLite，密钥由 Windows 凭据管理器或 macOS Keychain 保存（冷启动不会触发钥匙串密码弹窗）。离线查词零网络请求；启用 AI 语境翻译时，所选文本和可获取的原句会发送给你配置的服务商，适用对应服务商的隐私与计费政策。程序不持续上传剪贴板历史。详见[隐私政策](PRIVACY.md)。

**扫描 PDF 能取词吗？** 当前没有 OCR，需要阅读器里可选中、可复制的文本。扫描图片、禁止复制的 PDF 可能失败，不能靠手动入口证明全局取词正常。

**可以在手机上用或自动同步吗？** 当前没有手机端、账号或云同步，也不是自带 PDF 阅读器。可通过 Obsidian Markdown、Anki `.apkg` 导出或 JSON 备份合并在你的其他工具或设备间流转词库。

## 一起把它做得更好

如果 PaperVocab 对你的阅读有帮助，欢迎分享[产品主页](https://dilzat.com/PaperVocab/)给同样读论文的人，或给项目一个 Star，方便关注后续版本。

更有价值的反馈是一次真实使用：你用什么系统和 PDF 阅读器、离线与 API 查词是否顺利、卡在哪一步。[提交使用体验](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml) · [报告问题](https://github.com/DilzatAzat/PaperVocab/issues/new?template=bug_report.yml)。不要公开提交密钥、私人词库或论文全文。

代码贡献请先读 [贡献指南](CONTRIBUTING.md)；安全问题按 [SECURITY.md](SECURITY.md) 私下报告。欢迎帮助测试不同阅读器、完善 Windows UIA 原句捕获与扩充学术词库。

<details>
<summary>开发、构建与验证</summary>

Tauri 2 + React / TypeScript + Rust + SQLite。`master` 是 Windows、macOS 与宣传主页统一的单主干分支。

```bash
git clone https://github.com/DilzatAzat/PaperVocab.git
cd PaperVocab
pnpm install --frozen-lockfile
pnpm test
pnpm exec tsc --noEmit
cargo test --locked --manifest-path src-tauri/Cargo.toml
pnpm tauri dev
```

打包：`pnpm tauri build`，Windows 生成 NSIS，Mac 生成 `.app`/`.dmg`。实际命令和恢复入口见 [AGENTS.md](AGENTS.md)，系统交互验证见 [Windows 清单](docs/WINDOWS_TEST.md) / [Mac 清单](docs/MACOS_TEST.md)。构建成功不等于这些项目已验收。签名状态见 [Code signing policy](CODE_SIGNING_POLICY.md)。

</details>

## 许可证

[MIT](LICENSE)。图标使用的字体轮廓许可另见 [Berkshire Swash 字体许可](src-tauri/icons/BerkshireSwash-OFL.txt)。
