# 从第一个词开始

[中文](GETTING_STARTED.md) · [English](GETTING_STARTED.en.md) · [回到 README](../README.zh.md)

本指南对应 **v0.3.0**。`v0.1.0` 没有离线词典、遇见史和导出；如果你装的是旧版，请先升级。

PaperVocab 软件免费、无需账号。内置离线学术词典，不配置任何 API 也能查词；配置自己的 API 后，还能得到这个词在当前论文里的语境义。桌面界面可在“设置 → 外观 → 界面语言”切换中文或 English。

## 1. 安装

在[官网](https://dilzat.com/PaperVocab/#download)或 [GitHub Release](https://github.com/DilzatAzat/PaperVocab/releases) 下载对应平台：

| 平台 | 安装包 |
| --- | --- |
| Windows 10/11 x64 | `PaperVocab_0.3.0_x64-setup.exe` |
| Mac · M 系列 | `PaperVocab_0.3.0_aarch64.dmg` |
| Mac · Intel | `PaperVocab_0.3.0_x64.dmg` |

三个安装包的 SHA-256 列在同一 Release 的 `SHA256SUMS.txt` 中，请按完整文件名核对你下载的文件。Windows 安装包未签名，可能出现 SmartScreen 或“通常不会下载”提示；Mac 应用仅有 ad-hoc 签名，未经 Apple 公证。[下载提示说明](DOWNLOAD_TRUST.md)解释了当前状态，不需要为此关闭系统安全保护。

Mac：把应用拖入“应用程序”，打开后在“设置 → 取词”中点击“请求授权”，在系统设置里开启 PaperVocab 的辅助功能权限，再回到软件点“刷新状态”。

## 2. 不配置任何 API，先查一个词

1. 打开一个可以复制文字的英文 PDF 或网页，选中 `robust`。
2. 按 `Ctrl+Shift+L`（Mac 上显示为 `⌃⇧L`），然后松开所有按键。以“设置”里实际保存的快捷键为准。
3. 浮窗出现，带“离线词典”徽标，显示内置学术词典的词性和释义。原词同时存入本地词本。

内置词典收录常见学术词、短语和常见词形变化，不是完整的通用词典。没收录的词会保存原词，配置 API 后可以翻译。

没选中文字时，可以在主窗口“快速收词”里手动输入。手动输入成功只说明词库正常，不代表全局取词正常。

## 3. 按需配置 API，解锁语境义

打开“设置 → 翻译服务”，点一个服务商，协议、地址和推荐模型会一起填好；你只需填密钥。

| 服务商 | 接口协议 | 预填 Base URL | 预填模型 |
| --- | --- | --- | --- |
| DeepSeek | OpenAI 兼容 | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | OpenAI 兼容 | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Claude | Anthropic | `https://api.anthropic.com/v1` | `claude-haiku-4-5` |
| Gemini | Google Gemini | `https://generativelanguage.googleapis.com/v1beta` | `gemini-2.5-flash` |
| 通义千问 (Qwen) | OpenAI 兼容 | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi | OpenAI 兼容 | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| 智谱 GLM | OpenAI 兼容 | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |

模型 ID 是建议值，服务商会更名或下线模型，请以你账号控制台里的可用模型为准。预设和协议已实现，但并非每家服务商、每个模型都经过真实账号实测。

**其他服务**（OpenRouter、Ollama、自建网关等）：点“自定义”，选择协议后填写地址。软件按协议补全请求路径：

- OpenAI 兼容：请求 `{Base URL}/chat/completions`
- Anthropic：请求 `{Base URL}/messages`
- Gemini：请求 `{Base URL}/models/{模型}:generateContent`

如果你粘贴的已经是完整端点，软件会直接使用，不重复添加后缀。

**关于密钥：**

- 密钥存入 Windows 凭据管理器或 macOS 钥匙串，不写入数据库、导出文件或日志。
- 同一服务商下留空密钥表示保留已保存的密钥。**切换到另一个服务商或协议时，必须填写新服务商的密钥**，否则保存会被拒绝，避免把旧密钥发给新服务商。
- 网页聊天订阅不等于 API 额度。首次请求前建议在服务商控制台设置较小预算。

**先点“测试连接”**。“设置已保存”只代表配置写入成功，不代表密钥可用。

配置成功后再查一次 `significant`：浮窗显示“语境释义 · AI”徽标，给出这个词在原句里的意思；如果与词典义不同，下方会附一行“基础词典义”作对照。云端请求失败时，词典义仍然保留，并提供重试。

## 4. 遇见史：同一个词，在哪些论文里见过

同一个词再次取词时，浮窗会显示“第 N 次遇见 · 来自 M 篇论文”，并列出最近几次的来源标题和原句。

**原句能否获取取决于平台和阅读器：**

- **macOS**：优先通过辅助功能读取选区所在句子；在预览等本地 PDF 阅读器未暴露文本范围时，会通过 `AXDocument + PDFKit` 无痕读取当前页文本（当该词在该页唯一出现时提取完整原句），并记录原 PDF 路径与页码。
- **Windows**：优先通过 UI Automation (`TextPattern`) 尝试读取周围原句，不支持的阅读器自动回退为剪贴板取词。需要补录原句时，也可在主窗口手动收词时填进“原句（可选）”。

取不到原句时，浮窗会安静地只显示释义，不会提示失败。

在“收词汇总”里：

- 顶部切换“全部词条 / 按论文来源”，按最近一次遇见的论文分组；没有来源的词归入“未标注来源”。
- 点击词条下方的来源，展开完整遇见时间线：每次遇见的日期、论文、页码、原句和当时的语境义；带有本地 PDF 路径的记录支持点击 **“打开原论文 ↗”** 跳回原文件。

## 5. 导出到 Obsidian 和 Anki

“设置 → 备份与迁移”：

- **Obsidian Vault 目录一键同步**：填入本地 Obsidian 仓库目录，一键幂等写入/更新 `PaperVocab Glossary.md`（保留你的手写笔记）。
- **导出 Obsidian Markdown**：手动下载 `papervocab-glossary-YYYYMMDD.md`，按论文分组。
- **导出 Anki 牌组**：生成 `papervocab-anki-YYYYMMDD.apkg`，在 Anki 中“文件 → 导入”。正面是单词，背面是释义和可获取的原句。重复导入时 Anki 能识别已有词条。
- **JSON 备份**：完整备份和合并导入，不包含 API 密钥。

## 6. FSRS-5 复习与论文原句挖空

“到期复习”采用 **FSRS-5** 科学记忆曲线：当词条带有可匹配的论文原句时，正面默认展示原句挖空（`[ ______ ]`）与论文出处，可随时切换为“仅看单词”。按空格或回车揭示释义，再按 `1` 重来 / `2` 困难 / `3` 良好 / `4` 简单（按钮实时显示下一次复习间隔）。重复遇见不等于完成复习。

关闭主窗口后应用继续在托盘或菜单栏运行；从图标菜单选择退出才完全结束。

## 遇到问题

| 现象 | 下一步 |
| --- | --- |
| 按快捷键没反应或提示没有可复制文本 | 先确认阅读器能手动复制这段文字；扫描 PDF 和禁止复制的 PDF 无法取词，PaperVocab 没有 OCR |
| 快捷键注册失败 | 换一个未被占用的组合键，保存后确认错误提示消失 |
| Mac 覆盖安装新版后，辅助功能反复勾选仍无效 | 见下方“Mac 辅助功能重置” |
| 离线有释义，配置 API 后没有语境义 | 点“测试连接”看具体错误；云端失败不影响离线义 |
| 保存时提示需要重新填写密钥 | 你切换了服务商或协议，请填写新服务商的密钥 |
| 401 / 403 | 密钥错误、权限不足或协议选错（例如把 Claude 密钥用在 OpenAI 兼容协议上） |
| 404 / 响应是 HTML | Base URL 填成了网页地址或路径错误，或协议与服务商不匹配 |
| 429 | 服务商限流或额度用尽；稍后有限重试 |
| 网络超时 / 5xx | 检查网络和服务状态，稍后重试；原词和离线义保留 |
| 切换目标语言后释义还是旧语言 | 在词本中点击重新翻译；每个词只保留最近一种目标语言 |

### Mac 辅助功能重置

覆盖安装新版后，macOS 可能还记着旧版应用的签名，导致在系统设置里取消、重新勾选 PaperVocab 都无效。这时：

1. 完全退出 PaperVocab（菜单栏图标 → 退出）。
2. 打开“终端”，执行：

   ```bash
   tccutil reset Accessibility com.papervocab.app
   ```

3. 重新打开 PaperVocab，在“设置 → 取词”中点“请求授权”，到系统设置里重新开启。

这条命令只重置 PaperVocab 自己的辅助功能授权，不影响其他应用。软件在未授权时也会在设置页显示这条命令。

仍无法使用？[报告问题](https://github.com/DilzatAzat/PaperVocab/issues/new?template=bug_report.yml)，或[提交首次使用体验](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml)。只提供版本、系统、阅读器、脱敏后的错误和复现步骤，不要公开密钥、数据库或论文全文。数据流见[隐私政策](../PRIVACY.md)。
