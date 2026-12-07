<p align="center"><a href="README.md"><strong>English</strong></a> · <a href="README.zh.md">简体中文</a></p>

# PaperVocab

![PaperVocab: Understand a word. Keep it for next time.](site/media/readme-en.png)

<p align="center"><strong>Not another popup translator.<br>PaperVocab remembers which paper you met every word in.</strong></p>

<p align="center"><a href="https://dilzat.com/PaperVocab/">Product site</a> · <a href="#download">Download</a> · <a href="docs/GETTING_STARTED.en.md">Getting started</a> · <a href="https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml">Share your experience</a></p>

Every other lookup tool forgets the word the moment you close the popup. PaperVocab keeps the encounter: the sentence you met it in, the paper it came from, and how many times you have looked it up before.

### Three things it does that a translator does not

- **Encounter history with the original sentence.** The fourth time you look up `robust`, the popup tells you it is the fourth time, across three papers, and shows you the sentences.
- **An offline academic lexicon, then a paper-context sense on top.** A bundled, curated lexicon answers instantly with no API key and no network. Add your own API key and the same word gets the sense it carries *in your paper* — `significant` as "statistically significant", not "important".
- **One-click export to Obsidian and Anki.** Markdown entries for your vault, or an `.apkg` deck with the paper sentence on the front. PaperVocab feeds the tools you already use instead of replacing them.

> **Version status, read this before downloading.** The three features above are implemented on the `phase2-encounter-moat` branch and pass the automated gates, but they are **not in the installers below**. The downloadable `v0.1.0` (Windows) and `macos-v0.1.0-beta.1` (Mac) builds are the earlier release: global capture, local library, and review, with translation requiring your own API key. Desktop acceptance on real PDFs is still outstanding for both.

The banner above is a **flow illustration, not a screen recording**, and its example explanation is not an API acceptance record. A 15-second real-capture GIF will replace it once desktop acceptance is complete.

## Download

Use a packaged installer. You do not need Node.js, Rust or a development terminal.

| Platform | Installer | Requirements and version |
| --- | --- | --- |
| Windows | [Download Windows x64](https://github.com/DilzatAzat/PaperVocab/releases/download/v0.1.0/PaperVocab_0.1.0_x64-setup.exe) | Windows 10/11 · v0.1.0 |
| Mac · M series | [Download Apple Silicon](https://github.com/DilzatAzat/PaperVocab/releases/download/macos-v0.1.0-beta.1/PaperVocab_0.1.0_aarch64.dmg) | macOS 11+ · Preview |
| Mac · Intel | [Download Intel Mac](https://github.com/DilzatAzat/PaperVocab/releases/download/macos-v0.1.0-beta.1/PaperVocab_0.1.0_x64.dmg) | macOS 11+ · Preview |

Windows: run the installer and launch from the desktop or Start menu. If WebView2 is missing, installation needs internet access to download it. Mac: choose the DMG for your chip, move the app into Applications, and follow Settings to grant Accessibility access before capturing words.

**This is an early release.** The Windows package is unsigned and may trigger Edge's uncommon-download warning, an unknown publisher message or SmartScreen. The Mac preview has no Developer ID signing or notarization. See the [Windows release and checksums](https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.1.0), [Mac release and checksums](https://github.com/DilzatAzat/PaperVocab/releases/tag/macos-v0.1.0-beta.1), and [download notes](docs/DOWNLOAD_TRUST.md). Verify the SHA-256 of what you downloaded against the `SHA256SUMS.txt` published in the same release. Full real PDF, real API and install/uninstall acceptance is still being completed; compatibility with every reader is not claimed.

## Start with one word

In `v0.1.0` an API key is required for any explanation. Offline lookup arrives with the next release.

1. **Configure translation.** Open Settings and enter your provider's API Base URL, model ID and API key. Choose a target language and save.
2. **Capture a selection.** Select a word in a copyable English PDF or browser. The default shortcut is `Ctrl+Shift+L` on Windows or `⌘+Shift+L` on Mac. Release the keys and wait for the explanation; use the shortcut actually registered in Settings.
3. **Revisit and review.** Open the word library (收词汇总), search or filter by first collection date. In due reviews (到期复习), reveal the meaning and choose Unknown / Somewhat familiar / Known.

If capture fails, the main window offers manual input as a fallback. Closing the main window keeps the app in the tray/menu bar; choose Quit from its menu to exit completely.

Unsure what to enter? The [getting started guide](docs/GETTING_STARTED.en.md) explains the fields and common failures. **Saving settings does not verify the API.** Start with a public test word such as `robust` and complete one translation.

## Useful while reading

| What you need | What PaperVocab does |
| --- | --- |
| Understand a word and keep reading | A global shortcut and compact popup with part of speech, meaning and a brief explanation |
| Keep the word when a request fails | Saves to local SQLite before translating; the original remains available for retry |
| Notice the same word again | Reuses successful cached explanations and adds an encounter |
| Find yesterday's words | One library, total word count, search and first collection date filter |
| Remember what you read | Due reviews, reveal on request, and three ratings; an encounter is separate from a review |
| Choose your own translation service | Configure a service compatible with the OpenAI Chat Completions protocol |

Explanation languages: **Chinese, English, German, French and Japanese**, with Chinese as the default. The source is English paper text. This setting changes the explanation language, not the app interface. Each word currently keeps its latest explanation in one target language and can be translated again after switching.

The desktop interface currently uses Chinese. This README being in English does not mean the app ships an English UI.

## Questions

**Does it require OpenAI?** It implements the **OpenAI Chat Completions compatible protocol**, rather than requiring OpenAI as the provider. Other services can be configured if their request and response formats are compatible. Native Anthropic Messages, native Gemini APIs and other protocols are not supported directly. Protocol support does not mean every provider or model has been tested.

**Can I use it offline?** Saved vocabulary and explanations can be viewed and reviewed offline. In `v0.1.0`, every new explanation needs your configured API and a network connection; no offline dictionary is bundled. The next release adds a bundled academic lexicon that answers without a key or a network, while contextual senses still require the API.

**Where do my words and keys go?** The library stays on your device. Keys use Windows Credential Manager or macOS Keychain. Translation sends the collected text to your chosen provider, whose privacy and billing policies apply. The app does not continuously upload clipboard history. Read the [Privacy policy](PRIVACY.md).

**Does it work with scanned PDFs?** There is no OCR. Capture requires selectable, copyable text. Scanned images and PDFs that prohibit copying may fail; manual input does not validate global capture.

**Is there a mobile app or sync?** There are no mobile apps, accounts or cloud sync, and PaperVocab does not include a PDF reader. JSON backup commands exist in `v0.1.0`; Markdown and Anki export arrive with the next release.

## Help it grow

If PaperVocab helps your reading, share the [product site](https://dilzat.com/PaperVocab/) with someone who reads papers, or Star the repository to follow future versions.

One real experience is especially useful: your OS and reader, whether your first translation worked, and where you got stuck. [Share your experience](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml) · [Report a bug](https://github.com/DilzatAzat/PaperVocab/issues/new?template=bug_report.yml). Keep API keys, private libraries and full paper text out of public reports.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before contributing code and use [SECURITY.md](SECURITY.md) for private security reports. Reader testing, a clearer setup flow and additional API protocols are welcome contributions.

<details>
<summary>Development, builds and verification</summary>

Tauri 2 + React / TypeScript + Rust + SQLite. `master` mainly maintains the public site. Choose the platform branch for desktop work: [Windows](https://github.com/DilzatAzat/PaperVocab/tree/codex/windows) / [macOS](https://github.com/DilzatAzat/PaperVocab/tree/codex/macos), and run desktop builds on that platform.

```bash
git clone https://github.com/DilzatAzat/PaperVocab.git
cd PaperVocab
git switch codex/windows  # Use codex/macos for Mac
pnpm install --frozen-lockfile
pnpm test
pnpm exec tsc --noEmit
pnpm tauri dev
```

Build with `pnpm tauri build`: NSIS on Windows, app/DMG on Mac. See [AGENTS.md](AGENTS.md) for real commands and the recovery entry point, and the [Windows](docs/WINDOWS_TEST.md) / [Mac](docs/MACOS_TEST.md) acceptance checklists. A build is not a substitute for desktop acceptance. Signing status is documented in the [Code signing policy](CODE_SIGNING_POLICY.md).

</details>

## License

[MIT](LICENSE). The icon's font outlines have a separate [Berkshire Swash font license](src-tauri/icons/BerkshireSwash-OFL.txt).
