<p align="center"><a href="README.md"><strong>English</strong></a> · <a href="README.zh.md">简体中文</a></p>

# PaperVocab

![PaperVocab v0.2.0 real macOS demo: offline lookup and cross-paper encounter history](site/media/demo-v020-en.gif)

<p align="center"><strong>Not another popup translator.<br>PaperVocab remembers which paper you met every word in.</strong></p>

<p align="center"><a href="https://dilzat.com/PaperVocab/">Product site</a> · <a href="#download">Download v0.4.0</a> · <a href="docs/GETTING_STARTED.en.md">Getting started</a> · <a href="https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml">Share your experience</a></p>

Every other lookup tool forgets the word the moment you close the popup. PaperVocab keeps the encounter: the sentence you met it in (where the reader exposes it), the paper it came from, and how many times you have looked it up before.

### Three things it does that a translator does not

- **Encounter history with automatic PDF sentences + jump back to page.** The second time you look up a word, the popup tells you which papers used it and shows captured sentences (via macOS Accessibility or native `AXDocument + PDFKit` on local PDFs, and Windows UI Automation `TextPattern` where supported). Click **Open paper · p. N ↗** in the library timeline to jump back to the PDF.
- **A 6,300+ term cross-discipline offline academic lexicon, then a paper-context sense on top.** A bundled MIT-licensed bilingual dictionary covering CS, medicine, biology, chemistry, physics, economics, finance, law, psychology, and humanities answers instantly with no API key and no network — plus a **30-second interactive tryout** on first launch, native **launch at login**, native Obsidian folder picker, and built-in update checking. Add your own key (OpenAI-compatible, Anthropic Claude, or Google Gemini) anytime for paper-context senses.
- **FSRS-5 paper-context cloze review + Obsidian Vault sync & Anki export.** Review due words inside the real sentences from your own papers (`[ ______ ]` cloze cards scheduled with FSRS-5 `Again / Hard / Good / Easy`), sync directly into your Obsidian Vault folder (preserving handwritten notes), or export a standard `.apkg` Anki deck.

*Above: real macOS desktop recording of PaperVocab `v0.2.0` reading two public arXiv PDFs (`Deep_Residual_Learning.pdf` and `Attention_Is_All_You_Need.pdf`) in Preview with the bundled offline academic lexicon (zero API setup), with editorial step captions, `⌃⇧L` keycap overlay, and zoom callout added in post-production. Multi-reader, live API, and Windows desktop acceptance are ongoing.*

## Download

Use a packaged `v0.4.0` installer. You do not need Node.js, Rust, or a development terminal.

| Platform | Installer | Requirements and version |
| --- | --- | --- |
| Windows | [Download Windows x64](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64-setup.exe) | Windows 10/11 · v0.4.0 |
| Mac · M series | [Download Apple Silicon](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_aarch64.dmg) | macOS 11+ · v0.4.0 |
| Mac · Intel | [Download Intel Mac](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64.dmg) | macOS 11+ · v0.4.0 |

Windows: run the installer and launch from the desktop or Start menu. If WebView2 is missing, installation needs internet access to download it. Mac: choose the DMG for your chip, move the app into Applications, and grant Accessibility access under Settings before capturing words.

**Verification and signing.** One `SHA256SUMS.txt` in the [v0.4.0 release](https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0) covers all three installers. Compare the SHA-256 of your download against the line for its exact filename. The Windows installer is **unsigned** and may trigger Edge's uncommon-download warning, an unknown publisher message, or SmartScreen. The macOS apps are **ad-hoc signed** without Apple Developer ID signing or notarization. See [download notes](docs/DOWNLOAD_TRUST.md) and the [Code signing policy](CODE_SIGNING_POLICY.md). Full real PDF, real API, and install/uninstall desktop acceptance across readers is ongoing; compatibility with every PDF reader is not claimed.

## Start with one word

No API key or account is required to get started.

1. **Look up your first word offline.** Select `robust` in a copyable English PDF or browser and press `Ctrl+Shift+L` (`⌃⇧L` on Mac, customizable in Settings). Release the keys — the popup shows the offline academic definition immediately and saves the encounter locally.
2. **Optional: add your own API for paper-context senses.** Open Settings → Translation service and pick a preset (**DeepSeek, OpenAI, Claude, Gemini, Qwen, Kimi, Zhipu GLM**) or **Custom** across three native protocols (**OpenAI-compatible, Anthropic Messages, Google Gemini**). Paste your key and click **Test connection**.
3. **Revisit, review with FSRS-5, and sync.** Group your word library by paper, expand any word's encounter timeline to jump back to the original PDF page, review due words with paper-context cloze cards (`Space`/`Enter` + `1`/`2`/`3`/`4`), or sync directly to Obsidian and export Anki `.apkg`.

If capture fails, the main window offers manual input (with an optional sentence field) as a fallback. Closing the main window keeps the app in the tray/menu bar; choose Quit from its menu to exit completely.

Need details on endpoints, protocols, or macOS Accessibility reset (`tccutil reset Accessibility com.papervocab.app`)? Read the [getting started guide](docs/GETTING_STARTED.en.md). **Saving settings does not verify the API** — always click **Test connection** first.

## Useful while reading

| What you need | What PaperVocab v0.4.0 does |
| --- | --- |
| Instant meaning without setup | Bundled 6,372-term MIT cross-discipline academic dictionary + 30-second interactive tryout on first launch, working offline with zero network calls |
| Context-aware meaning for your paper | Optional two-layer lookup: offline sense appears immediately, then your chosen AI adds a sense grounded in the captured sentence |
| Remember which papers used a word | Encounter history shows repeat counts, source titles, and captured sentences (via macOS Accessibility; Windows records source title and supports manual sentences) |
| Choose any mainstream model | Native OpenAI-compatible, Anthropic Messages (Claude), and Google Gemini protocols with 7 mainstream presets and cross-provider key isolation |
| Keep reading without losing focus | Non-activating rounded macOS `NSPanel` (native top-left close dot) and Windows floating HUD; paper-toned light/dark theme |
| Review or export to your own tools | FSRS-5 paper-context cloze review (`1`/`2`/`3`/`4`), native folder-picker Obsidian sync, pure-Rust Anki `.apkg` export, launch at login, and built-in update checker |

The desktop interface supports **English and Chinese** (Settings → Appearance → Interface language). Explanation target languages include **Chinese, English, German, French, and Japanese**. Each word currently keeps its latest explanation in one target language and can be retranslated after switching.

## Questions

**Does it only work with OpenAI?** No. `v0.4.0` natively speaks **OpenAI-compatible Chat Completions**, **Anthropic Messages (Claude)**, and **Google Gemini** (sending the key via `x-goog-api-key` header, never in the URL), with presets for DeepSeek, OpenAI, Claude, Gemini, Qwen, Kimi, Zhipu GLM, and custom endpoints. Protocol support is implemented and verified against local mock HTTP servers; not every provider or model has been tested with a live paid account.

**Can I use it offline?** Yes. The bundled 6,372-term cross-discipline academic dictionary answers offline with zero API key and zero outbound requests, and your saved library, encounter history, review schedule, and Obsidian/Anki exports all work locally. Unlisted words are saved locally and can be translated once you configure an API.

**Where do my words and keys go?** The library stays in local SQLite on your device. Keys are stored in Windows Credential Manager or macOS Keychain (and cold startup does not prompt for Keychain access). Offline lookup sends zero network requests. When AI translation is enabled, the selected text and available source sentence are sent to your chosen provider, whose privacy and billing policies apply. PaperVocab does not continuously upload clipboard history. Read the [Privacy policy](PRIVACY.md).

**Does it work with scanned PDFs?** There is no OCR. Capture requires selectable, copyable text. Scanned images and copy-restricted PDFs may fail; manual input does not validate global capture.

**Is there a mobile app or cloud sync?** There are no mobile apps, accounts, or cloud sync, and PaperVocab is not a PDF reader. Use Obsidian Markdown export, Anki `.apkg` export, or JSON backup/merge to move your vocabulary between tools or machines.

## Help it grow

If PaperVocab helps your reading, share the [product site](https://dilzat.com/PaperVocab/) with someone who reads papers, or Star the repository to follow future releases.

Real-world feedback is especially valuable: your OS and PDF reader, whether your first offline and API lookups worked, and where you got stuck. [Share your experience](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml) · [Report a bug](https://github.com/DilzatAzat/PaperVocab/issues/new?template=bug_report.yml). Keep API keys, private libraries, and full paper text out of public reports.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing code and use [SECURITY.md](SECURITY.md) for private security reports. Reader compatibility testing, Windows UIA sentence capture, and lexicon additions are welcome contributions.

<details>
<summary>Development, builds and verification</summary>

Tauri 2 + React / TypeScript + Rust + SQLite. `master` is the unified cross-platform branch for Windows, macOS, and the public site.

```bash
git clone https://github.com/DilzatAzat/PaperVocab.git
cd PaperVocab
pnpm install --frozen-lockfile
pnpm test
pnpm exec tsc --noEmit
cargo test --locked --manifest-path src-tauri/Cargo.toml
pnpm tauri dev
```

Build with `pnpm tauri build`: NSIS on Windows, `.app`/`.dmg` on macOS. See [AGENTS.md](AGENTS.md) for real commands and the recovery entry point, and the [Windows](docs/WINDOWS_TEST.md) / [Mac](docs/MACOS_TEST.md) acceptance checklists. A build is not a substitute for desktop acceptance. Signing status is documented in the [Code signing policy](CODE_SIGNING_POLICY.md).

</details>

## License

[MIT](LICENSE). The icon's font outlines have a separate [Berkshire Swash font license](src-tauri/icons/BerkshireSwash-OFL.txt).
