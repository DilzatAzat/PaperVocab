const copy = {
  zh: {
    pageTitle: "PaperVocab | 读懂这个词，也记住它", metaDescription: "不是又一个翻译浮窗：PaperVocab 记得你在哪篇论文里遇见过每一个词。内置 3,200+ 离线学术词典、PDF 原句自动捕获、FSRS-5 论文原句挖空复习与 Obsidian/Anki 导出。", ogTitle: "PaperVocab | 读懂这个词，也记住它", ogDescription: "内置离线学术词典与跨论文遇见史，支持 Windows 与 macOS，一键导出 Obsidian 和 Anki。", socialAlt: "PaperVocab：论文选词、本地收词、复习。产品界面示意。",
    demoWordsLabel: "示例词", demoModeOffline: "仅离线词典", demoModeContext: "加上 API 语境", demoBadgeOffline: "离线词典", demoBadgeContext: "语境释义 · AI", demoBaseSense: "基础词典义", demoColon: "：", demoOfflineHint: "配置 API 可补充论文原句语境义。", demoHistoryWithSources: "第 {count} 次遇见 · 来自 {sources} 篇论文", demoHistoryCountOnly: "第 {count} 次遇见", demoVersionNote: "v0.3.0 已内置 3,200+ 离线学术词典、原句捕获、FSRS-5 挖空复习与 Obsidian/Anki 导出；此处示例论文与原句为虚构演示内容，非真实录屏。", skipLink: "跳到正文", navWorkflow: "使用流程", navFaq: "常见问题", navDownload: "下载",
    heroEyebrow: "给读英文论文的你", heroTitle: "读懂这个词。<br><em>也记住它。</em>", heroTagline: "从论文选词，到你的本地词库。", heroLede: "选中英文词或短语，按快捷键查看释义。生词自动收好，读完再复习。", heroPrimary: "下载 Windows 版 <span aria-hidden=\"true\">↗</span>", heroMac: "下载 macOS 版 <span aria-hidden=\"true\">↗</span>", heroRequirement: "内置离线学术词典，免配 API 即可查词<br>按需配置自带 API 解锁论文语境义 · 无需注册账号", heroGuide: "第一次使用？看看配置指南 <span aria-hidden=\"true\">→</span>",
    previewLabel: "网页互动预览 · 非真实录屏", demoReset: "重新演示 ↺", paperMeta: "示例论文片段", lookupSaved: "已收录到本地词库 · 示意", lookupClose: "关闭", selectionNote: "选中英文词或短语", demoSelect: "选词", demoLookup: "查看释义", demoReview: "留待复习", demoReviewLabel: "到期复习 · 示意", demoReveal: "查看释义", demoReviewHint: "在软件中选择认识程度，安排下次复习。", demoSelectionStatus: "选词示意：在可复制的 PDF 中选中英文词。", demoLookupStatus: "网页互动预览：切换示例词，或在“仅离线词典”与“加上 API 语境”之间切换。", demoReviewStatus: "复习示意：先回想词义，再主动查看释义。", demoClosedStatus: "示意浮窗已关闭。选择步骤或重新演示即可恢复。",
    workflowEyebrow: "一条自然的阅读路径", workflowTitle: "查过的词，不再散落。", workflowLede: "把查词、记录和复习连在一起，减少来回切换和手动整理。", stepOneTitle: "在阅读中查词", stepOneBody: "在可复制的 PDF 或浏览器中选词，按快捷键呼出小浮窗。快捷键可在设置中修改。", stepTwoTitle: "原词先留下", stepTwoBody: "先保存原词，再请求翻译。网络失败可以重试；再次遇见同一个词，会留下新的遇见记录。", stepSaved: "本地词库 · robust", stepThreeTitle: "读完，再记牢", stepThreeBody: "先回想英文，再主动查看释义。用“不认识 / 有点印象 / 认识”安排下一次复习。", reviewDemoStatus: "有点印象",
    libraryEyebrow: "你的词，放在一起", libraryTitle: "读过的论文，<br>留下自己的词库。", libraryLede: "一个收词汇总页，搜索单词或释义、按首次收录日期筛选、查看总数。重复遇见和完成复习分开记录。", libraryNoteLocal: "词库保存在设备本地。", libraryNoteLanguage: "目标语言：中文、英语、德语、法语、日语。", libraryNoteContext: "可以补充原句，帮助判断词义。", libraryPreviewLabel: "收词汇总示意 · 非软件截图", libraryNav: "收词汇总", libraryReview: "到期复习", librarySettings: "设置", libraryFiltered: "当前筛选结果", libraryTotal: "本地词库总数", librarySearch: "搜索单词或释义", libraryDate: "首次收录日期", libraryMeaningOne: "稳健的", libraryMeaningTwo: "表征；表示", libraryEncounter: "遇见 2 次", libraryEncounterOne: "遇见 1 次",
    startEyebrow: "第一次使用", startTitle: "零配置查第一个词，<br>按需接入你的 API。", startLede: "v0.3.0 内置 3,200+ 离线学术词典与 FSRS-5 原句挖空复习，安装即可用。按需配置自己的 API（原生支持 OpenAI 兼容、Anthropic Claude、Google Gemini）即可叠加论文语境义。", startGuide: "查看逐步配置指南 <span aria-hidden=\"true\">→</span>", setupOneTitle: "安装并打开", setupOneBody: "选择对应系统的安装包。macOS 需在系统设置中授予辅助功能权限。", setupTwoTitle: "离线先查第一个词", setupTwoBody: "在可复制文本的 PDF 中选中 robust，按 Ctrl+Shift+L 即可看到离线学术释义与本地收词。", setupThreeTitle: "按需接入 API 语境义", setupThreeBody: "内置 DeepSeek、OpenAI、Claude、Gemini、通义千问、Kimi、智谱 GLM 预设，填写密钥并测试连接即可启用语境释义。",
    downloadEyebrow: "开始使用", downloadTitle: "下一篇论文，<br>带上 PaperVocab。", downloadLede: "选择你的系统，直接下载 v0.3.0 安装包。桌面界面支持中文与 English 切换，内置离线词典、原句遇见史、FSRS-5 挖空复习与 Obsidian/Anki 导出。", feedbackLink: "告诉我你的首次使用体验 <span aria-hidden=\"true\">→</span>", testingNote: "v0.3.0 为开源早期版本：Windows 包未签名、Mac 为 ad-hoc 签名未公证；各类 PDF 阅读器兼容性与完整安装/卸载验收仍在持续补齐。", downloadStatus: "最新公开版本", downloadChecking: "正在检查安装包", downloadPending: "安装包尚未发布", downloadUnknown: "请在 GitHub 查看发布状态", downloadButton: "下载 Windows 安装包 <span aria-hidden=\"true\">↗</span>", downloadFallback: "查看发布进度 <span aria-hidden=\"true\">↗</span>", downloadReleasePage: "查看 GitHub Release 页面", downloadMeta: "Windows 10/11 · x64 · NSIS installer",
    windowsHelpTitle: "下载说明与文件校验", windowsUnsignedNotice: "当前 {version} Windows 安装包未签名。Edge 可能提示“通常不会下载”，Windows 也可能显示 SmartScreen 提示。", windowsReleaseNotice: "此版本的签名状态和校验信息以对应发布说明为准。", windowsTrustAdvice: "请先确认下载来自本项目 GitHub Release，并核对 SHA-256；确认后由你决定是否打开。文件校验用于确认文件一致性，并不等于安全审查。", windowsChecksums: "下载 SHA256SUMS.txt", windowsBytes: "字节",
    macPreview: "测试版", macStable: "正式版", macAvailableStable: "Mac 正式版已发布", macChecksums: "下载 SHA256SUMS.txt", macChecking: "正在检查 Mac 安装包", macAvailable: "Mac 测试版已发布", macPending: "Mac 安装包尚未发布", macUnknown: "请在 GitHub 查看 Mac 发布状态", macApple: "Apple Silicon · M 系列 <span aria-hidden=\"true\">↗</span>", macIntel: "Intel Mac <span aria-hidden=\"true\">↗</span>", macFallback: "查看 Mac 发布进度 <span aria-hidden=\"true\">↗</span>", macMeta: "macOS 11 及以上 · DMG", macInstall: "选择对应芯片的安装包，将应用拖入“应用程序”。首次打开可能需要在“隐私与安全性”中允许运行；取词前在软件设置中授权辅助功能。", macValidation: "Mac 安装包未获 Apple Developer ID 签名与公证；完整 PDF 取词、权限和浮窗行为仍待 Mac 桌面实测。", macReleasePage: "Mac 发布说明与校验文件",
    faqEyebrow: "先了解，再开始", faqTitle: "你可能想问。", faqCostTitle: "软件和翻译都免费吗？需要注册吗？", faqCostBody: "PaperVocab 可免费下载和使用，无需注册 PaperVocab 账号，内置的 3,200+ 离线学术词典也不收任何费用。如需基于论文原句的 AI 语境释义，才需自备 API 密钥（服务商可能收费）；软件不附赠翻译额度。", faqProtocolTitle: "只能用 OpenAI 吗？", faqProtocolBody: "不是。v0.3.0 原生支持 OpenAI 兼容、Anthropic Messages（Claude）与 Google Gemini 三大协议，并内置 DeepSeek、OpenAI、Claude、Gemini、通义千问、Kimi、智谱 GLM 预设与自定义端点。预设与协议已实现，但并非每家服务商和每个模型都经过真实账号逐一实测。", faqPdfTitle: "扫描 PDF 可以用吗？", faqPdfBody: "当前取词依赖源应用能复制选中文本。扫描图片、复制受限的 PDF 或部分阅读器可能无法取词；当前版本不提供 OCR，可以手动输入或粘贴。", faqOfflineTitle: "没有网络时还能做什么？", faqOfflineBody: "v0.3.0 内置 3,200+ 学术高频词与短语的离线词典，无网络、无密钥也能即时查词、记录遇见、FSRS-5 挖空复习与导出 Obsidian/Anki；未收录词会先留存原词，联网配置 API 后可补充或重试语境释义。", faqPrivacyTitle: "我的密钥、单词和原句放在哪里？", faqPrivacyBody: "词库保存在本机 SQLite；密钥保存在 Windows 凭据管理器或 macOS Keychain。离线查词零网络外发；仅在启用 API 语境翻译时，所选文本与原句会发送给配置的 API 服务。PaperVocab 不上传剪贴板历史，服务商的数据政策需自行核对。", faqWarningTitle: "为什么下载或启动时有安全提示？", faqWarningBody: "已核对的 v0.3.0 Windows 安装包未签名，可能出现 Edge 少下载或 SmartScreen 提示；macOS 安装包仅有 ad-hoc 签名，未经 Developer ID 签名与 Apple 公证。请核对官方 Release 和 SHA256SUMS.txt。不能通过关闭系统安全保护来代替签名与验收。", faqLanguageTitle: "网页能切英文，软件也是双语吗？", faqLanguageBody: "是的。v0.3.0 桌面界面支持中文与 English 切换（设置 → 外观 → 界面语言）；释义的目标语言可选中文、英语、德语、法语或日语。同一个词当前只保留最近目标语言的释义。",
    privacyPolicy: "隐私政策", signingPolicy: "代码签名政策", footerText: "让每次阅读，都留下积累。", footerRepo: "GitHub", footerFeedback: "反馈"
  },
  en: {
    pageTitle: "PaperVocab | Read it. Remember it.", metaDescription: "Not another popup translator — PaperVocab remembers which paper you met every word in. Built-in 3,200+ offline academic lexicon, PDF sentence capture, FSRS-5 cloze review, and Obsidian & Anki export.", ogTitle: "PaperVocab | Read it. Remember it.", ogDescription: "Offline academic dictionary, cross-paper encounter history, FSRS-5 cloze review, and Obsidian/Anki export on Windows and macOS.", socialAlt: "PaperVocab: select a word, save locally, and review. Illustrated product interface.",
    demoWordsLabel: "Example words", demoModeOffline: "Offline only", demoModeContext: "With API context", demoBadgeOffline: "Offline dictionary", demoBadgeContext: "Context · AI", demoBaseSense: "Base sense", demoColon: ": ", demoOfflineHint: "Add an API key to see the sense from your paper.", demoHistoryWithSources: "Encounter {count} · from {sources} papers", demoHistoryCountOnly: "Encounter {count}", demoVersionNote: "v0.3.0 ships the 3,200+ offline academic lexicon, PDF sentence capture, FSRS-5 cloze review, and Obsidian/Anki export. Example papers and sentences here are invented for this interactive web preview, not a screen recording.", skipLink: "Skip to content", navWorkflow: "Workflow", navFaq: "FAQ", navDownload: "Download",
    heroEyebrow: "FOR READERS OF ENGLISH PAPERS", heroTitle: "Read it.<br><em>Remember it.</em>", heroTagline: "A vocabulary companion for your next paper.", heroLede: "Select an English word or phrase, press a shortcut, and see its meaning. It lands in your local library, ready to review after reading.", heroPrimary: "Download for Windows <span aria-hidden=\"true\">↗</span>", heroMac: "Download for macOS <span aria-hidden=\"true\">↗</span>", heroRequirement: "Bundled offline academic lexicon works with zero API setup<br>Optional own API for paper-context senses · No account needed", heroGuide: "New here? See the setup guide <span aria-hidden=\"true\">→</span>",
    previewLabel: "Interactive web preview · Not a screen recording", demoReset: "Replay ↺", paperMeta: "ILLUSTRATIVE PAPER EXCERPT", lookupSaved: "Saved to the local library · Illustration", lookupClose: "Close", selectionNote: "Select an English word or phrase", demoSelect: "Select", demoLookup: "Look up", demoReview: "Review later", demoReviewLabel: "DUE REVIEW · ILLUSTRATION", demoReveal: "Show meaning", demoReviewHint: "In the app, rate your recall to schedule the next review.", demoSelectionStatus: "Selection illustration: highlight an English word in a copyable PDF.", demoLookupStatus: "Interactive web preview: switch example words, or toggle between Offline only and With API context.", demoReviewStatus: "Review illustration: recall the word, then reveal its meaning.", demoClosedStatus: "Illustration closed. Choose a step or replay to bring it back.",
    workflowEyebrow: "A SIMPLE READING ROUTINE", workflowTitle: "Give every lookup a place to stay.", workflowLede: "Connect lookup, collection, and review with less tab switching and manual note taking.", stepOneTitle: "Look up while reading", stepOneBody: "Select text in a copyable PDF or browser and use the shortcut for a compact popup. Change the shortcut in settings.", stepTwoTitle: "Keep the original word", stepTwoBody: "Words are saved before translation. Retry failed requests later; finding the same word adds an encounter record.", stepSaved: "Local library · robust", stepThreeTitle: "Read now. Review later.", stepThreeBody: "Recall the English first, then reveal the meaning. Choose Unknown, Somewhat familiar, or Known to set the next review.", reviewDemoStatus: "Somewhat familiar",
    libraryEyebrow: "YOUR WORDS, TOGETHER", libraryTitle: "A paper read.<br>A vocabulary kept.", libraryLede: "One word library: search words or meanings, filter by first collection date, and see your total. Encounters and completed reviews are recorded separately.", libraryNoteLocal: "Your word library stays on your device.", libraryNoteLanguage: "Targets: Chinese, English, German, French, Japanese.", libraryNoteContext: "Add a source sentence for a more useful explanation.", libraryPreviewLabel: "Library illustration · Not an app screenshot", libraryNav: "Word library", libraryReview: "Due reviews", librarySettings: "Settings", libraryFiltered: "Filtered results", libraryTotal: "Words in library", librarySearch: "Search words or meanings", libraryDate: "First collected date", libraryMeaningOne: "resilient; robust", libraryMeaningTwo: "representation", libraryEncounter: "Seen twice", libraryEncounterOne: "Seen once",
    startEyebrow: "YOUR FIRST LOOKUP", startTitle: "Start offline in seconds.<br>Add your API anytime.", startLede: "v0.3.0 bundles a 3,200+ term offline academic dictionary and FSRS-5 cloze review out of the box. Add your own key (OpenAI-compatible, Anthropic Claude, or Google Gemini) whenever you want paper-context definitions.", startGuide: "Open the step by step guide <span aria-hidden=\"true\">→</span>", setupOneTitle: "Install and open", setupOneBody: "Choose your platform's installer. macOS also needs Accessibility permission in System Settings.", setupTwoTitle: "Look up your first word offline", setupTwoBody: "Select robust in a copyable PDF and press Ctrl+Shift+L for an instant offline academic definition and local save.", setupThreeTitle: "Add your own API for context", setupThreeBody: "Pick from DeepSeek, OpenAI, Claude, Gemini, Qwen, Kimi, Zhipu GLM, or Custom, enter your key, and test the connection.",
    downloadEyebrow: "MAKE IT YOURS", downloadTitle: "Take PaperVocab<br>to your next paper.", downloadLede: "Choose your platform and download v0.3.0 directly. The desktop app supports English and Chinese UI, offline lookup, PDF sentence history, FSRS-5 cloze review, and Obsidian/Anki export.", feedbackLink: "Share your first run experience <span aria-hidden=\"true\">→</span>", testingNote: "v0.3.0 is an early open-source release: Windows is unsigned, macOS is ad-hoc signed without notarization, and reader/install/uninstall acceptance is ongoing.", downloadStatus: "Latest public release", downloadChecking: "Checking for an installer", downloadPending: "Installer not yet published", downloadUnknown: "Check release status on GitHub", downloadButton: "Download the Windows installer <span aria-hidden=\"true\">↗</span>", downloadFallback: "View release progress <span aria-hidden=\"true\">↗</span>", downloadReleasePage: "View the GitHub Release page", downloadMeta: "Windows 10/11 · x64 · NSIS installer",
    windowsHelpTitle: "Download notes & file verification", windowsUnsignedNotice: "The current {version} Windows installer is unsigned. Edge may flag it as not commonly downloaded, and Windows may show a SmartScreen prompt.", windowsReleaseNotice: "See this version's release notes for its signature status and checksum information.", windowsTrustAdvice: "Confirm the download comes from this project's GitHub Release and compare its SHA-256 before deciding whether to open it. A matching checksum confirms file integrity; it is not a security review.", windowsChecksums: "Download SHA256SUMS.txt", windowsBytes: "bytes",
    macPreview: "Preview", macStable: "Stable", macAvailableStable: "Mac stable release available", macChecksums: "Download SHA256SUMS.txt", macChecking: "Checking for Mac installers", macAvailable: "Mac preview available", macPending: "Mac installers not yet published", macUnknown: "Check Mac release status on GitHub", macApple: "Apple Silicon · M series <span aria-hidden=\"true\">↗</span>", macIntel: "Intel Mac <span aria-hidden=\"true\">↗</span>", macFallback: "View Mac release progress <span aria-hidden=\"true\">↗</span>", macMeta: "macOS 11 or later · DMG", macInstall: "Choose your Mac's chip, then drag the app into Applications. You may need to allow the first launch in Privacy & Security. Grant Accessibility access in the app's settings before capturing words.", macValidation: "The Mac builds have no Apple Developer ID signature or notarization. PDF capture, permission flows, and popup behavior still await interactive Mac desktop testing.", macReleasePage: "Mac release notes & checksums",
    faqEyebrow: "BEFORE YOU START", faqTitle: "A few useful answers.", faqCostTitle: "Are the app and translations free? Do I need an account?", faqCostBody: "PaperVocab is free to download and use, with no account and a bundled 3,200+ term offline academic lexicon. Optional AI paper-context senses require your own API key (provider fees may apply); no translation credits are included.", faqProtocolTitle: "Does it only work with OpenAI?", faqProtocolBody: "No. v0.3.0 natively supports OpenAI-compatible Chat Completions, Anthropic Messages (Claude), and Google Gemini, with presets for DeepSeek, OpenAI, Claude, Gemini, Qwen, Kimi, Zhipu GLM, and custom endpoints. Protocol support is implemented, though not every provider or model has been tested with a live paid account.", faqPdfTitle: "Can it read scanned PDFs?", faqPdfBody: "Capture depends on the source app being able to copy selected text. Scanned images, restricted PDFs, and some readers may not work. This release has no OCR; manual input or pasting is available.", faqOfflineTitle: "What works without a network?", faqOfflineBody: "v0.3.0 bundles a 3,200+ term academic dictionary that answers offline with zero API setup, alongside local encounter history, FSRS-5 cloze review, and Obsidian/Anki export. Unlisted words are saved locally and can be translated once you configure an API.", faqPrivacyTitle: "Where do my key, words, and sentences go?", faqPrivacyBody: "Words stay in local SQLite. Keys stay in Windows Credential Manager or macOS Keychain. Offline lookups send zero network requests. When API translation is enabled, your selected text and available source sentence are sent to your configured provider. PaperVocab does not upload clipboard history; check your provider's data policy.", faqWarningTitle: "Why are there download or launch warnings?", faqWarningBody: "The verified v0.3.0 Windows installer is unsigned and may trigger Edge or SmartScreen prompts. The macOS packages are ad-hoc signed without Developer ID signing or Apple notarization. Check the official Release and SHA256SUMS.txt. Turning off system protections is not a substitute for signing or testing.", faqLanguageTitle: "Is the desktop app bilingual like this website?", faqLanguageBody: "Yes. v0.3.0 supports switching the desktop UI between English and Chinese under Settings → Appearance → Interface language. Meaning targets include Chinese, English, German, French, and Japanese. A word currently keeps only its most recent target language explanation.",
    privacyPolicy: "Privacy policy", signingPolicy: "Code signing policy", footerText: "Make each paper part of your vocabulary.", footerRepo: "GitHub", footerFeedback: "Feedback"
  }
};
// Interactive preview data. Offline meanings are the verbatim rows of the bundled academic
// lexicon (src-tauri/data/academic_lexicon.tsv); the contextual senses and encounter
// sentences are illustrative examples written for this page, not captured user data.
const demoWords = {
  robust: {
    pos: { zh: "adj.", en: "adj." },
    offline: { zh: "稳健的；鲁棒的；抗噪声或分布偏移强的", en: "performing reliably despite noise, outliers, or perturbations" },
    context: { zh: "（统计）对离群值不敏感的：此处指估计量在重尾噪声下仍然可靠", en: "(statistics) insensitive to outliers: here, an estimator that stays reliable under heavy-tailed noise" },
    paper: "A useful representation should remain <mark>robust</mark> when the available labels are sparse.",
    encounters: [
      { sentence: "a <mark>robust</mark> estimator under heavy-tailed noise", title: { zh: "示例论文 A · 鲁棒估计", en: "Example paper A · Robust estimation" } },
      { sentence: "<mark>robust</mark> to distribution shift at test time", title: { zh: "示例论文 B · 分布偏移", en: "Example paper B · Distribution shift" } },
    ],
    count: 4, sources: 3,
  },
  power: {
    pos: { zh: "n.", en: "n." },
    offline: { zh: "统计检验功效；功率；幂次", en: "probability of detecting a true effect, energy rate, or exponent" },
    context: { zh: "（统计）检验功效：此处指样本量不足时漏掉真实效应的风险", en: "(statistics) statistical power: here, the risk of missing a real effect when the sample is too small" },
    paper: "The study may lack the statistical <mark>power</mark> to detect a small effect.",
    encounters: [
      { sentence: "insufficient statistical <mark>power</mark> for subgroup analysis", title: { zh: "示例论文 C · 随机对照试验", en: "Example paper C · Randomized trial" } },
    ],
    count: 2, sources: 2,
  },
  significant: {
    pos: { zh: "adj.", en: "adj." },
    offline: { zh: "统计显著的；显著重要的", en: "unlikely to have occurred by chance, or notably large in impact" },
    context: { zh: "（统计）统计显著的：此处是 p 值结论，不等于效应很大或很重要", en: "(statistics) statistically significant: a claim about the p-value here, not about the size or importance of the effect" },
    paper: "The improvement was statistically <mark>significant</mark> (p &lt; 0.01).",
    encounters: [
      { sentence: "no statistically <mark>significant</mark> difference between groups", title: { zh: "示例论文 D · 医学统计", en: "Example paper D · Medical statistics" } },
      { sentence: "a <mark>significant</mark> gain on three benchmarks", title: { zh: "示例论文 E · 基准评测", en: "Example paper E · Benchmarks" } },
    ],
    count: 6, sources: 4,
  },
  ablation: {
    pos: { zh: "n.", en: "n." },
    offline: { zh: "消融（实验）；移除组件以评估其贡献", en: "systematic removal of a component to measure its contribution" },
    context: { zh: "（实验方法）消融实验：逐一去掉模块，用性能下降衡量它的贡献", en: "(methodology) ablation study: removing modules one by one and reading each contribution off the performance drop" },
    paper: "Our <mark>ablation</mark> study removes each module in turn.",
    encounters: [
      { sentence: "the <mark>ablation</mark> confirms the attention term matters most", title: { zh: "示例论文 F · 模型结构", en: "Example paper F · Model architecture" } },
    ],
    count: 3, sources: 2,
  },
};
const demoWordOrder = Object.keys(demoWords);
let demoWord = "robust";
let demoMode = "offline";

function readStorage(key) {
  try { return window.localStorage?.getItem(key); } catch { return null; }
}

function writeStorage(key, value) {
  try { window.localStorage?.setItem(key, value); } catch { /* Storage can be unavailable in private contexts. */ }
}

const storedLanguage = readStorage("papervocab-language");
let language = ["zh", "en"].includes(storedLanguage) ? storedLanguage : (navigator.language.toLowerCase().startsWith("zh") ? "zh" : "en");
let releaseState = "checking";
let installerUrl = "";
let releaseVersion = "";
let checksumUrl = "";
let verifiedWindowsInstaller = null;
let verifiedWindowsMetadata = null;
let macState = "checking";
let macRelease = null;
let demoStage = "lookup";
let demoClosed = false;
let demoRevealed = false;

function inferRepository() {
  if (window.PAPERVOCAB_REPO) return window.PAPERVOCAB_REPO;
  const host = window.location.hostname;
  const parts = window.location.pathname.split("/").filter(Boolean);
  if (host.endsWith(".github.io")) {
    const owner = host.split(".")[0];
    const repo = parts[0] || "PaperVocab";
    return `https://github.com/${owner}/${repo}`;
  }
  return "";
}

function applyLanguage() {
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.title = copy[language].pageTitle;
  document.querySelector('meta[name="description"]')?.setAttribute("content", copy[language].metaDescription);
  document.querySelector('meta[property="og:title"]')?.setAttribute("content", copy[language].ogTitle);
  document.querySelector('meta[property="og:description"]')?.setAttribute("content", copy[language].ogDescription);
  document.querySelector('meta[property="og:image:alt"]')?.setAttribute("content", copy[language].socialAlt);
  document.querySelector('meta[property="og:locale"]')?.setAttribute("content", language === "zh" ? "zh_CN" : "en_US");
  document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", copy[language].ogTitle);
  document.querySelector('meta[name="twitter:description"]')?.setAttribute("content", copy[language].ogDescription);
  document.querySelector(".site-nav")?.setAttribute("aria-label", language === "zh" ? "主要导航" : "Primary navigation");
  document.querySelector(".brand")?.setAttribute("aria-label", language === "zh" ? "PaperVocab 首页" : "PaperVocab home");
  document.querySelector(".hero-visual")?.setAttribute("aria-label", language === "zh" ? "PaperVocab 产品流程示意" : "Illustrated PaperVocab workflow");
  document.querySelector(".library-preview")?.setAttribute("aria-label", language === "zh" ? "PaperVocab 收词汇总示意" : "Illustrated PaperVocab word library");
  document.querySelector(".lookup-top [data-preview-close]")?.setAttribute("aria-label", language === "zh" ? "关闭示意浮窗" : "Close illustrated popup");
  document.querySelector(".demo-controls")?.setAttribute("aria-label", language === "zh" ? "产品流程示意步骤" : "Illustrated workflow steps");
  document.querySelector(".demo-words")?.setAttribute("aria-label", language === "zh" ? "示例词" : "Example words");
  document.querySelector(".demo-modes")?.setAttribute("aria-label", language === "zh" ? "释义模式" : "Meaning mode");
  document.querySelector(".site-footer-links")?.setAttribute("aria-label", language === "zh" ? "项目信息" : "Project information");
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const value = copy[language][element.dataset.i18n];
    if (value !== undefined) element.innerHTML = value;
  });
  const toggle = document.querySelector("[data-language-toggle]");
  toggle.textContent = language === "zh" ? "EN" : "中";
  toggle.setAttribute("aria-label", language === "zh" ? "Switch to English" : "切换到中文");
  document.querySelectorAll("[data-getting-started]").forEach((link) => {
    if (repository) link.href = `${repository}/blob/${encodeURIComponent(window.PAPERVOCAB_BRANCH || "master")}/docs/GETTING_STARTED${language === "en" ? ".en" : ""}.md`;
  });
  renderDemo();
  renderRelease();
  renderMacRelease();
  writeStorage("papervocab-language", language);
}

const repository = inferRepository();
const releasePageLink = repository ? `${repository}/releases` : "#download";

function renderDemo() {
  const visual = document.querySelector(".hero-visual");
  if (!visual) return;
  visual.dataset.demoStage = demoStage;
  const card = document.querySelector(".lookup-card");
  if (card) card.hidden = demoClosed || demoStage === "selection";
  const lookup = document.querySelector("[data-demo-lookup]");
  const review = document.querySelector("[data-demo-review]");
  const answer = document.querySelector("[data-demo-answer]");
  if (lookup) lookup.hidden = demoStage !== "lookup";
  if (review) review.hidden = demoStage !== "review";
  if (answer) answer.hidden = !demoRevealed;
  const reveal = document.querySelector("[data-demo-reveal]");
  if (reveal) {
    reveal.setAttribute("aria-expanded", String(demoRevealed));
    reveal.textContent = demoRevealed ? (language === "zh" ? "收起释义" : "Hide meaning") : copy[language].demoReveal;
  }
  document.querySelectorAll("[data-demo-step]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.demoStep === demoStage));
  });
  renderDemoWord();
  const status = document.querySelector("[data-demo-status]");
  if (status) status.textContent = copy[language][demoClosed ? "demoClosedStatus" : { selection: "demoSelectionStatus", lookup: "demoLookupStatus", review: "demoReviewStatus" }[demoStage]];
}

/** Renders the selected example word in the selected meaning mode. Illustrative data only. */
function renderDemoWord() {
  const entry = demoWords[demoWord];
  if (!entry) return;
  const contextual = demoMode === "context";
  const meaning = contextual ? entry.context[language] : entry.offline[language];

  document.querySelectorAll("[data-demo-word]").forEach((element) => { element.textContent = demoWord; });
  const badge = document.querySelector("[data-demo-badge]");
  if (badge) {
    badge.textContent = copy[language][contextual ? "demoBadgeContext" : "demoBadgeOffline"];
    badge.dataset.demoBadgeKind = contextual ? "context" : "offline";
  }
  const pos = document.querySelector("[data-demo-pos]");
  if (pos) pos.textContent = entry.pos[language];
  const meaningElement = document.querySelector("[data-demo-meaning]");
  if (meaningElement) meaningElement.textContent = meaning;
  const reviewMeaning = document.querySelector("[data-demo-review-meaning]");
  if (reviewMeaning) reviewMeaning.textContent = meaning;

  // The plain lexicon sense is worth repeating only when the contextual one differs from it.
  const base = document.querySelector("[data-demo-base]");
  if (base) {
    base.hidden = !contextual;
    base.textContent = contextual ? `${copy[language].demoBaseSense}${copy[language].demoColon}${entry.offline[language]}` : "";
  }
  const hint = document.querySelector("[data-demo-hint]");
  if (hint) {
    hint.hidden = contextual;
    hint.textContent = contextual ? "" : copy[language].demoOfflineHint;
  }

  const paper = document.querySelector("[data-demo-paper-sentence]");
  if (paper) paper.innerHTML = entry.paper;

  const history = document.querySelector("[data-demo-history]");
  const historyTitle = document.querySelector("[data-demo-history-title]");
  const historyRows = document.querySelector("[data-demo-history-rows]");
  const rows = entry.encounters || [];
  if (history) history.hidden = rows.length === 0;
  if (historyTitle) {
    historyTitle.textContent = entry.sources > 0
      ? copy[language].demoHistoryWithSources.replace("{count}", entry.count).replace("{sources}", entry.sources)
      : copy[language].demoHistoryCountOnly.replace("{count}", entry.count);
  }
  if (historyRows) {
    historyRows.innerHTML = "";
    for (const row of rows) {
      const item = document.createElement("li");
      const quote = document.createElement("q");
      quote.innerHTML = row.sentence;
      const cite = document.createElement("cite");
      cite.textContent = row.title[language];
      item.append(quote, cite);
      historyRows.append(item);
    }
  }

  document.querySelectorAll("[data-demo-word-choice]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.demoWordChoice === demoWord));
  });
  document.querySelectorAll("[data-demo-mode]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.demoMode === demoMode));
  });
}

function renderRelease() {
  const stateKey = { checking: "downloadChecking", available: "downloadStatus", pending: "downloadPending", unknown: "downloadUnknown" }[releaseState];
  document.querySelector("[data-release-status]").textContent = copy[language][stateKey];
  const versionElement = document.querySelector("[data-release-version]");
  versionElement.textContent = releaseVersion;
  versionElement.hidden = !releaseVersion;
  const button = document.querySelector("[data-installer-link]");
  button.href = installerUrl || releasePageLink;
  button.innerHTML = copy[language][installerUrl ? "downloadButton" : "downloadFallback"];
  const heroButton = document.querySelector("[data-hero-installer-link]");
  heroButton.href = installerUrl || "#download";
  heroButton.innerHTML = copy[language].heroPrimary;
  document.querySelectorAll("[data-release-page-link]").forEach((link) => {
    link.href = installerUrl ? `${repository}/releases/tag/${releaseVersion}` : releasePageLink;
  });
  renderWindowsVerification();
  renderMacRelease();
}

function renderWindowsVerification() {
  const status = document.querySelector("[data-windows-trust-status]");
  if (!status) return;
  // Only locally recorded verification can describe a signature or digest.
  // A newer API release must never inherit an older installer's verification.
  const matchesVerified = verifiedWindowsInstaller?.url === installerUrl
    && verifiedWindowsInstaller?.version === releaseVersion;
  const verification = matchesVerified ? verifiedWindowsMetadata : null;
  status.textContent = verification?.signatureStatus === "unsigned"
    ? copy[language].windowsUnsignedNotice.replace("{version}", releaseVersion)
    : copy[language].windowsReleaseNotice;
  const metadata = document.querySelector("[data-windows-file-meta]");
  metadata.hidden = !verification;
  metadata.textContent = verification
    ? `${verifiedWindowsInstaller.name} · ${verification.size.toLocaleString(language === "zh" ? "zh-CN" : "en-US")} ${copy[language].windowsBytes}`
    : "";
  document.querySelector("[data-windows-checksum-row]").hidden = !verification;
  document.querySelector("[data-windows-sha256]").textContent = verification?.sha256 || "";
  const link = document.querySelector("[data-windows-checksum-link]");
  const availableChecksum = checksumUrl || (matchesVerified ? verifiedWindowsInstaller?.checksumUrl : "");
  link.hidden = !availableChecksum;
  link.href = availableChecksum || "#download";
}

function renderMacRelease() {
  const status = document.querySelector("[data-mac-release-status]");
  if (!status) return;
  const stable = macRelease?.channel === "stable";
  const key = { checking: "macChecking", available: stable ? "macAvailableStable" : "macAvailable", pending: "macPending", unknown: "macUnknown" }[macState];
  status.textContent = copy[language][key];
  const badge = document.querySelector("[data-mac-channel-badge]");
  if (badge) badge.textContent = copy[language][stable ? "macStable" : "macPreview"];
  const checksum = document.querySelector("[data-mac-checksum-link]");
  if (checksum) {
    checksum.hidden = !macRelease?.checksumUrl;
    checksum.href = macRelease?.checksumUrl || "#mac-download";
    checksum.innerHTML = copy[language].macChecksums;
  }
  const version = document.querySelector("[data-mac-release-version]");
  version.textContent = macRelease?.version || "";
  version.hidden = !macRelease;
  for (const architecture of ["aarch64", "x64"]) {
    const button = document.querySelector(`[data-mac-installer-link="${architecture}"]`);
    button.href = macRelease?.urls[architecture] || releasePageLink;
    button.innerHTML = copy[language][macRelease ? (architecture === "aarch64" ? "macApple" : "macIntel") : "macFallback"];
  }
  document.querySelector("[data-mac-release-page-link]").href = macRelease ? `${repository}/releases/tag/${macRelease.version}` : releasePageLink;
}

// A unified `v<x.y.z>` release carries the Windows installer and both DMGs; the older
// Mac-only `macos-v<x.y.z>-beta.<n>` tags stay recognized so already published previews resolve.
// A final release outranks every preview of the same version, hence the sentinel build number.
const MAC_TAG_FORMS = [
  { pattern: /^v(\d+\.\d+\.\d+)$/, channel: "stable", build: () => Number.MAX_SAFE_INTEGER },
  { pattern: /^macos-v(\d+\.\d+\.\d+)-beta\.(\d+)$/, channel: "preview", build: (tag) => Number(tag[2]) },
];

function validatedMacRelease(release) {
  if (!repository || !Array.isArray(release?.assets)) return null;
  for (const form of MAC_TAG_FORMS) {
    const tag = form.pattern.exec(release.tag_name);
    if (!tag) continue;
    // Both architectures must be present, or the panel would offer half a platform.
    const urls = {};
    for (const architecture of ["aarch64", "x64"]) {
      const name = `PaperVocab_${tag[1]}_${architecture}.dmg`;
      const url = `${repository}/releases/download/${release.tag_name}/${name}`;
      if (!release.assets.some((asset) => asset?.name === name && asset.browser_download_url === url)) return null;
      urls[architecture] = url;
    }
    const checksumUrl = `${repository}/releases/download/${release.tag_name}/SHA256SUMS.txt`;
    const hasChecksums = release.assets.some((asset) => asset?.name === "SHA256SUMS.txt" && asset.browser_download_url === checksumUrl);
    return {
      version: release.tag_name,
      channel: form.channel,
      numbers: [...tag[1].split(".").map(Number), form.build(tag)],
      urls,
      checksumUrl: hasChecksums ? checksumUrl : "",
    };
  }
  return null;
}

function useMacRelease(candidate) {
  if (!candidate) return false;
  if (macRelease) {
    // A stable release always outranks a preview, whatever the version numbers say.
    if (macRelease.channel === "stable" && candidate.channel !== "stable") return false;
    const channelUpgrade = macRelease.channel !== "stable" && candidate.channel === "stable";
    const changed = candidate.numbers.findIndex((part, index) => part !== macRelease.numbers[index]);
    if (!channelUpgrade && changed !== -1 && candidate.numbers[changed] < macRelease.numbers[changed]) return false;
  }
  macRelease = candidate;
  macState = "available";
  return true;
}

async function checkMacRelease() {
  if (!document.querySelector("[data-mac-release-status]")) return;
  if (!repository) { macState = "unknown"; renderMacRelease(); return; }
  try {
    const path = new URL(repository).pathname;
    const response = await fetch(`https://api.github.com/repos${path}/releases?per_page=20`, { headers: { Accept: "application/vnd.github+json" } });
    if (!response.ok) throw new Error(`Mac release lookup failed: ${response.status}`);
    const releases = await response.json();
    let found = false;
    if (Array.isArray(releases)) {
      for (const release of releases) {
        if (!release.draft && useMacRelease(validatedMacRelease(release))) found = true;
      }
    }
    if (!found && !macRelease) macState = "pending";
  } catch {
    if (!macRelease) macState = "unknown";
  } finally { renderMacRelease(); }
}

function validatedInstaller(release) {
  if (!repository || !/^v\d+\.\d+\.\d+$/.test(release?.tag_name) || !Array.isArray(release.assets)) return null;
  const asset = release.assets.find((item) => {
    const match = /^PaperVocab_(\d+\.\d+\.\d+)_x64-setup\.exe$/.exec(item?.name);
    return match && release.tag_name === `v${match[1]}`
      && item.browser_download_url === `${repository}/releases/download/${release.tag_name}/${item.name}`;
  });
  if (!asset) return null;
  const checksumAsset = release.assets.find((item) => item?.name === "SHA256SUMS.txt"
    && item.browser_download_url === `${repository}/releases/download/${release.tag_name}/SHA256SUMS.txt`);
  return { url: asset.browser_download_url, version: release.tag_name, name: asset.name, checksumUrl: checksumAsset?.browser_download_url || "" };
}

function validatedWindowsVerification(verification) {
  if (!verification || !/^[a-f0-9]{64}$/.test(verification.sha256)
    || !Number.isSafeInteger(verification.size) || verification.size <= 0
    || verification.signatureStatus !== "unsigned") return null;
  return { sha256: verification.sha256, size: verification.size, signatureStatus: verification.signatureStatus };
}

function useRelease(candidate) {
  if (!candidate) return false;
  const next = candidate.version.slice(1).split(".").map(Number);
  const current = releaseVersion.slice(1).split(".").map(Number);
  const changedPart = next.findIndex((part, index) => part !== current[index]);
  if (releaseVersion && changedPart !== -1 && next[changedPart] < current[changedPart]) return false;
  installerUrl = candidate.url;
  releaseVersion = candidate.version;
  checksumUrl = candidate.checksumUrl;
  releaseState = "available";
  return true;
}

async function checkRelease() {
  if (!repository) { releaseState = "unknown"; renderRelease(); return; }
  try {
    const path = new URL(repository).pathname;
    const response = await fetch(`https://api.github.com/repos${path}/releases/latest`, { headers: { Accept: "application/vnd.github+json" } });
    if (response.status === 404) { if (!installerUrl) releaseState = "pending"; return; }
    if (!response.ok) throw new Error(`Release lookup failed: ${response.status}`);
    const release = await response.json();
    if (!useRelease(validatedInstaller(release)) && !installerUrl) releaseState = "pending";
  } catch {
    if (!installerUrl) releaseState = "unknown";
  } finally {
    renderRelease();
  }
}

document.querySelectorAll("[data-release-page-link]").forEach((link) => { link.href = releasePageLink; });
document.querySelectorAll("[data-repo-link]").forEach((link) => { link.href = repository || "#top"; });
document.querySelectorAll("[data-feedback-link]").forEach((link) => {
  if (repository) link.href = `${repository}/issues/new?template=onboarding_feedback.yml`;
});
document.querySelectorAll("[data-project-document]").forEach((link) => {
  const name = link.dataset.projectDocument;
  if (["PRIVACY.md", "CODE_SIGNING_POLICY.md"].includes(name) && repository) {
    link.href = `${repository}/blob/${encodeURIComponent(window.PAPERVOCAB_BRANCH || "master")}/${name}`;
  }
});
document.querySelector("[data-language-toggle]").addEventListener("click", () => { language = language === "zh" ? "en" : "zh"; applyLanguage(); });
document.querySelectorAll("[data-preview-close]").forEach((button) => {
  button.addEventListener("click", () => {
    demoClosed = true;
    renderDemo();
    document.querySelector("[data-preview-reset]")?.focus();
  });
});
document.querySelectorAll("[data-demo-step]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!["selection", "lookup", "review"].includes(button.dataset.demoStep)) return;
    demoStage = button.dataset.demoStep;
    demoClosed = false;
    demoRevealed = false;
    renderDemo();
  });
});
document.querySelector("[data-preview-reset]")?.addEventListener("click", () => {
  demoStage = "selection";
  demoClosed = false;
  demoRevealed = false;
  renderDemo();
});
document.querySelectorAll("[data-demo-word-choice]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!demoWordOrder.includes(button.dataset.demoWordChoice)) return;
    demoWord = button.dataset.demoWordChoice;
    demoClosed = false;
    demoRevealed = false;
    renderDemo();
  });
});
document.querySelectorAll("[data-demo-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    if (!["offline", "context"].includes(button.dataset.demoMode)) return;
    demoMode = button.dataset.demoMode;
    demoClosed = false;
    renderDemo();
  });
});
document.querySelector("[data-demo-reveal]")?.addEventListener("click", () => {
  demoRevealed = !demoRevealed;
  renderDemo();
});
verifiedWindowsInstaller = validatedInstaller(window.PAPERVOCAB_RELEASE);
verifiedWindowsMetadata = verifiedWindowsInstaller ? validatedWindowsVerification(window.PAPERVOCAB_RELEASE?.verification) : null;
useRelease(verifiedWindowsInstaller);
useMacRelease(validatedMacRelease(window.PAPERVOCAB_MAC_RELEASE));
applyLanguage();
checkRelease();
checkMacRelease();
