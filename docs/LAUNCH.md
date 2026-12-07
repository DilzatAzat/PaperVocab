# PaperVocab 推广执行手册

更新：2026-12-07。对应版本：**v0.2.0**。本文件是计划和可直接改用的文案。没有替维护者发帖、联系他人、投广告或提交榜单。文中的人数都是目标，不是现有用户，也不是效果保证。

## 核心定位

> **Not another popup translator. PaperVocab remembers which paper you met every word in.**
>
> **不是又一个翻译浮窗。PaperVocab 记得你在哪篇论文里遇见过每一个词。**

别的查词工具在浮窗关闭时就忘了这个词。PaperVocab 记下这次遇见：读到它的句子、所在的论文、此前查过几次。要讲的只有三点，不和翻译器比功能数量：

1. **带原句的遇见史。** 第 4 次查 `robust`，浮窗告诉你这是第 4 次、来自 3 篇论文，并列出原句。
2. **离线学术词典即刻作答，论文语境义叠加其上。** 不配置 API 也能查词；配置后，`significant` 会被解释为“统计显著的”，而不是“重要的”。
3. **一键导出 Obsidian Markdown 与 Anki `.apkg`。** 给读者已经在用的工具供料，不替代它们。

优先人群：每周读英文论文的研究生、科研人员和工程师，尤其是已经用 Obsidian 或 Anki 的人。

## 发帖前的硬门槛

以下全部满足之前，只邀请身边真实读者试用，**不在公开渠道放量**：

- [ ] `v0.2.0` Release 已发布，三个安装包都已实际下载，哈希与同一 Release 的 `SHA256SUMS.txt` 一致，`site/release.js` 已据此更新。
- [ ] 按 [Windows 验收](WINDOWS_TEST.md) 和 [Mac 验收](MACOS_TEST.md) 完成至少一次真实 PDF + 离线查词 + 真实 API + 重复遇见 + 导出的端到端流程。
- [ ] **15 秒实拍 GIF 已录制并嵌入 README 首屏**，替换现在标为“示意”的横幅。GIF 里每一帧都来自这次真实验收。
- [ ] README、官网和下方文案中的每个功能，都已在 GIF 或验收记录里出现过。

还没有 GIF 就发帖，读者只能看到“示意图”，评论区会把它当成又一个概念项目。用没验证过的流程录演示更糟：第一个真实用户几分钟内就会发现对不上。

## 每次发布都要说清楚的事实

| 不能说 | 应该说 |
| --- | --- |
| 已签名 / 安全无提示 | Windows 安装包未签名，可能出现 SmartScreen 提示；Mac 应用仅 ad-hoc 签名，未经 Apple 公证 |
| 所有 PDF 都能取词 | 需要可复制文本；扫描 PDF 和禁止复制的 PDF 不行，没有 OCR |
| 每次都能抓到原句 | macOS 通过辅助功能读取原句，部分阅读器取不到；**Windows 当前不读取原句**，遇见史只有次数和来源窗口标题 |
| 支持所有大模型 | 实现了 OpenAI 兼容、Anthropic、Gemini 三种协议和七个预设；并非每家服务商、每个模型都实测过 |
| 完全免费 | 软件免费、离线词典免费；语境义用自己的 API，服务商可能收费 |
| 完整词典 | 内置约 2,800 条学术词条和短语，不是通用词典 |
| 已有 X 位用户 | 没有分析数据，不写用户数。Release 下载次数包含重复和开发验证下载，不等于用户数 |
| Zotero 插件 | PaperVocab 是独立桌面应用，不是 Zotero 插件；在 Zotero 内置阅读器里取词尚未实测 |

“来源论文”实际记录的是取词时前台窗口的标题，阅读器通常把文件名或论文标题放在窗口标题里，但不保证每个阅读器都这样做。

## 15 秒 GIF 拍什么

三个连续镜头，镜头 2 是全部卖点：

1. **0–5 秒**：在一篇公开 arXiv 论文中选中 `robust`，按 `⌃⇧L`，浮窗在光标旁出现，带“离线词典”徽标。阅读器保持焦点。
2. **5–11 秒**：切到另一篇论文，选中同一个词。浮窗显示“第 N 次遇见 · 来自 M 篇论文”和上一次的真实原句。
3. **11–15 秒**：打开词本，切到“按论文来源”，点一下导出 Anki。

录制规则：

- 用 macOS 录，原句功能只在 macOS 上有。README 里写明“macOS 录制”。
- 用公开论文，不用自己未发表的稿件。
- 不录密钥，不加速，不剪掉浮窗出现前那几百毫秒的真实延迟。
- 不叠“AI 神器”之类的花字。

## 渠道和首发稿

每次只认真做 1–2 个渠道，并在当天回复评论。不要群发同一稿，不要刷 Star、买评论、买下载或伪造评价。先读每个社区的自荐规则；有的版块要求先参与讨论或只允许特定日期发帖。

### Show HN

规则要点：项目必须能让人直接试用；标题用 `Show HN:` 开头；正文像讲给同行听，不写营销语。

**Title**

> Show HN: PaperVocab – a lookup tool that remembers which paper you met each word in

**Post**

> I read a lot of English papers as a non-native speaker, and every lookup tool I tried forgets the word the moment the popup closes. The fourth time I looked up "robust" I had no idea I'd seen it three times before, or in which papers.
>
> PaperVocab is a small desktop app (Tauri, Rust, SQLite, all local). Select text in a PDF reader, press a shortcut, and it saves the encounter: the word, the window title of the paper, and on macOS the sentence around the selection (read through the Accessibility API). The next time you look the word up, the popup shows "encounter 4 · from 3 papers" with the earlier sentences.
>
> A bundled academic lexicon (about 2,800 entries) answers offline with no API key. If you add your own key (OpenAI-compatible, Anthropic or Gemini), it also asks the model for the sense in that sentence, so "significant" in a stats paper comes back as "statistically significant", not "important". You can export everything as Markdown for Obsidian or as an Anki .apkg.
>
> Honest limitations: the Windows installer is unsigned and the Mac app is not notarized. Windows captures through the clipboard and does not get the surrounding sentence yet. No OCR, so scanned PDFs don't work. It's MIT licensed and free; model calls go to your own provider.
>
> GIF and downloads: https://github.com/DilzatAzat/PaperVocab
>
> I'd especially like to hear which PDF readers fail to expose the selected sentence on macOS.

### r/GradSchool

先确认版规是否允许自荐，必要时在每周自荐帖或询问版主。语气是同学分享，不是产品发布。

**Title**

> I built a free tool that remembers which paper you saw each unfamiliar word in

**Post**

> English isn't my first language, and reading papers meant looking up the same terms over and over without noticing. So I made PaperVocab: select a word in your PDF reader, press a shortcut, and it explains the word and keeps a record of where you met it. Next time, it tells you "4th time, from 3 papers" and shows the earlier sentences (macOS for now; on Windows you get the count and the paper).
>
> It works offline with a built-in academic dictionary. If you have an API key for DeepSeek, OpenAI, Claude, Gemini or similar, it adds the meaning in context. You can export your words to Anki or Obsidian.
>
> It's free and open source. Early version: the installers are not signed, and scanned PDFs don't work. GIF and download: https://github.com/DilzatAzat/PaperVocab
>
> If you try it, I'd love to know which PDF reader you use and whether the first lookup worked.

### r/Zotero

只在规则允许时发，并明确它**不是** Zotero 插件。这里最有价值的是请读者测试 Zotero 内置阅读器，不要假装已经支持。

**Title**

> Not a plugin, but a vocabulary companion that might pair with Zotero – would anyone test it in the Zotero reader?

**Post**

> PaperVocab is a standalone desktop app, not a Zotero plugin. You select a word in any PDF reader with copyable text and press a shortcut; it explains the word (offline dictionary, plus an optional AI contextual sense with your own key) and records which paper and sentence you met it in. You can export the vocabulary as Markdown or an Anki deck.
>
> I have not tested capture inside Zotero's built-in PDF reader yet. On macOS it depends on whether the reader exposes the selection through Accessibility; on Windows it uses the clipboard. If anyone is willing to try it in Zotero 7 and tell me whether the word and the paper title come through, that would help a lot.
>
> Free, MIT licensed, early version (unsigned installers): https://github.com/DilzatAzat/PaperVocab

### 知乎

适合写成回答或文章，挂在“读英文文献有什么好用的工具”这类问题下。先写阅读场景和问题，再写工具，限制写在正文里，不藏在评论区。

**标题**

> 读英文论文时，我做了一个会记住“这个词在哪篇论文里见过”的查词工具

**正文**

> 读英文论文最烦的不是生词多，而是同一个词反复查、反复忘。查过 `robust` 四次，每次都像第一次，也想不起上次是在哪篇论文、哪句话里见到的。
>
> 市面上的划词翻译工具大多是“查完即走”：浮窗一关，这次查询就没了。所以我做了 PaperVocab，重点不是翻得更准，而是把每次遇见记下来：
>
> - **遇见史**：再次查到同一个词时，浮窗显示“第 4 次遇见 · 来自 3 篇论文”，并列出当时的原句（目前 macOS 可以读取原句；Windows 记录次数和来源论文，暂时取不到原句）。
> - **离线学术词典 + 语境义**：内置约 2,800 条学术词条，不配置 API 也能查。配置 DeepSeek、通义千问、Kimi、智谱、OpenAI、Claude 或 Gemini 的密钥后，会结合原句解释，比如统计论文里的 `significant` 是“统计显著的”而不是“重要的”。
> - **导出**：一键导出 Obsidian Markdown 或 Anki 牌组，接进你已有的笔记和复习流程。
>
> 需要说明的限制：Windows 安装包未签名，Mac 应用未经 Apple 公证，首次打开会有系统提示；扫描版 PDF 无法取词；软件免费开源，语境义调用的是你自己的 API，服务商可能收费。
>
> 演示 GIF 和下载：https://github.com/DilzatAzat/PaperVocab
>
> 如果你试用了，欢迎告诉我你用的是哪个阅读器、第一个词有没有成功。

### 小红书

图文笔记。封面放 GIF 里镜头 2 的截图（“第 4 次遇见 · 来自 3 篇论文”那一帧），不要用示意图当封面。

**标题**

> 读文献查过的词，终于不会白查了

**正文**

> 研究生读英文文献的老问题：同一个词查了好几次，每次都像第一次 😮‍💨
>
> 自己做了个小工具 PaperVocab，选中单词按快捷键就能查，而且它会记住：
> 📍 这个词你第几次遇见、在哪几篇论文里
> 📖 离线就能查，自带学术词典
> 🤖 配了 API（DeepSeek / 通义 / Kimi / Claude 等）会按原句解释语境义
> 📤 一键导出到 Anki、Obsidian
>
> 免费开源，Windows 和 Mac 都有。
> ⚠️ 早期版本：安装包没签名，打开时系统会提示；扫描版 PDF 用不了；原句功能目前只在 Mac 上有。
>
> GitHub 搜 PaperVocab
>
> #科研工具 #读文献 #研究生日常 #英语学习 #Anki

小红书正文里的外链通常不可点击，按平台规则放链接，不要用诱导私信的写法。

### V2EX

发在“分享创造”节点。开发者读者关心技术取舍，可以多讲实现。

**标题**

> [分享创造] PaperVocab：会记住“在哪篇论文里见过这个词”的论文查词工具（Tauri + Rust，本地存储）

**正文**

> 读英文论文时反复查同一个词，查完就忘，于是做了这个工具。和划词翻译工具的区别是它会把每次遇见存下来：词、来源窗口标题、原句，再次查到时直接显示“第 N 次遇见 · 来自 M 篇论文”。
>
> 一些实现细节：
>
> - Tauri 2 + React + Rust，数据全在本地 SQLite，密钥存在系统凭据管理器 / Keychain，不进数据库和导出文件。
> - macOS 通过 Accessibility 读选区和周边句子，浮窗是非激活 NSPanel，不抢阅读器焦点；Windows 目前走受控剪贴板取词，会恢复原剪贴板，但拿不到原句。
> - 内置约 2,800 条学术词条，离线即时返回；配了 key 再叠加 LLM 语境义。原生支持 OpenAI 兼容、Anthropic Messages、Gemini 三种协议。
> - 导出 Obsidian Markdown（稳定区块标记，重复导出结果一致）和 Anki .apkg（稳定笔记 ID，重复导入能识别）。
>
> 限制：Windows 未签名，Mac 未公证；没有 OCR；阅读器兼容性还在实测。MIT 开源。
>
> https://github.com/DilzatAzat/PaperVocab
>
> 欢迎提 Issue，尤其是 macOS 上取不到原句的阅读器。

## 发帖后怎么做

- 当天回复所有具体问题。有人报告失败时，先感谢、再要复现步骤，不辩解。
- 把可复现的问题建成 Issue，修复后在原帖下回复修复版本。
- 不在评论区争论“为什么不用 Bob / 沉浸式翻译”。回答一次：“它们翻得很好；PaperVocab 的重点是记住你在哪里见过这个词。”然后不再展开。
- 一个渠道的反馈处理完，再去下一个渠道。

## 用什么判断是否有效

第一轮目标：20 位愿意尝试的论文读者中，至少 10 位完成第一个词，5 位一周后还在用。这些只是目标。

维护一张本地汇总表：渠道、知道才填的咨询数、自愿反馈人数、完成第一个词的人数、下载 / 安装 / 权限 / 快捷键 / API 各自失败的人数、继续使用的人数和原因。没有配置分析就不编访问量或转化率。真实评价需征得作者同意并注明来源，才能放到首页。

**Star 数不是目标。** 如果 Star 主要来自看技术栈的开发者而不是读论文的人，数字会涨，Issue 和留存却是空的。看的是“完成第一个词”和“一周后还在用”。

## 已准备的入口

- [README（English）](../README.md) / [README（中文）](../README.zh.md)
- [中文上手指南](GETTING_STARTED.md) / [English guide](GETTING_STARTED.en.md)
- [产品主页](https://dilzat.com/PaperVocab/)：可交互的“遇见史 + 离线查词”网页预览，明确标注为网页预览、非真实录屏
- [首次体验反馈](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml)
- `site/media/social-card.png`：1200×630 分享图，是示意图，不能称作软件截图

GitHub 仓库 About 建议（待维护者设置，不是已经改好的远端属性）：

> Not another popup translator. A desktop vocabulary companion that remembers which paper you met every word in. Offline academic dictionary, contextual AI senses with your own key, Obsidian and Anki export.

Topics 建议：`vocabulary`、`research-tools`、`academic-reading`、`anki`、`obsidian`、`pdf`、`tauri`、`windows`、`macos`。

## 下一轮产品优先级

1. Windows 原句捕获（UI Automation `TextPattern`），让遇见史在两个平台对等。
2. 免费代码签名审批和完整安装 / 卸载验收，减少下载信任阻力。
3. 根据反馈扩充离线词典覆盖，优先补读者实际查不到的词。
4. 主流 PDF 阅读器（含 Zotero 内置阅读器）的取词兼容性实测清单。
