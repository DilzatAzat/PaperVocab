# Start with one word

[中文](GETTING_STARTED.md) · [English](GETTING_STARTED.en.md) · [Back to README](../README.md)

This guide covers **v0.4.0**. `v0.1.0` has no offline dictionary, encounter history or export; if you installed an older build, upgrade first.

PaperVocab is free and needs no account. A bundled academic dictionary answers without any API setup. Add your own API key to also get the sense a word carries in the paper you are reading. Switch the desktop interface between 中文 and English under Settings → Appearance → Interface language.

## 1. Install

Download from the [product site](https://dilzat.com/PaperVocab/#download) or the [GitHub Releases](https://github.com/DilzatAzat/PaperVocab/releases) page:

| Platform | Installer |
| --- | --- |
| Windows 10/11 x64 | `PaperVocab_0.4.0_x64-setup.exe` |
| Mac · M series | `PaperVocab_0.4.0_aarch64.dmg` |
| Mac · Intel | `PaperVocab_0.4.0_x64.dmg` |

The SHA-256 of all three installers is listed in one `SHA256SUMS.txt` in the same release. Check your download against the line for its exact filename. The Windows installer is unsigned and may trigger SmartScreen or an uncommon-download warning. The Mac app is ad-hoc signed only and not notarized by Apple. The [download notes](DOWNLOAD_TRUST.md) explain the current status; you do not need to turn off system security for this.

Mac: drag the app into Applications. Open it, go to Settings → Capture, click Request, enable PaperVocab under Accessibility in System Settings, then return and click Refresh.

## 2. Look up a word with no API at all

1. Open an English PDF or web page whose text can be copied, and select `robust`.
2. Press `Ctrl+Shift+L` (shown as `⌃⇧L` on Mac) and release all keys. Use the shortcut actually saved in Settings.
3. A popup appears with an "Offline dictionary" badge, showing the part of speech and meaning from the bundled dictionary. The word is saved to your local library at the same time.

The bundled dictionary covers common academic terms, phrases and inflected forms. It is not a complete general dictionary. Words it does not know are still saved and can be translated once an API is configured.

If nothing is selected, use Quick capture in the main window to type a word. A manual entry only shows that the library works, not that global capture does.

## 3. Add an API for contextual senses

Open Settings → Translation and click a provider. The protocol, address and a recommended model are filled in together; you only add the key.

| Provider | Protocol | Prefilled Base URL | Prefilled model |
| --- | --- | --- | --- |
| DeepSeek | OpenAI-compatible | `https://api.deepseek.com/v1` | `deepseek-chat` |
| OpenAI | OpenAI-compatible | `https://api.openai.com/v1` | `gpt-4o-mini` |
| Claude | Anthropic | `https://api.anthropic.com/v1` | `claude-haiku-4-5` |
| Gemini | Google Gemini | `https://generativelanguage.googleapis.com/v1beta` | `gemini-2.5-flash` |
| Qwen (通义千问) | OpenAI-compatible | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-plus` |
| Kimi | OpenAI-compatible | `https://api.moonshot.cn/v1` | `moonshot-v1-8k` |
| Zhipu GLM | OpenAI-compatible | `https://open.bigmodel.cn/api/paas/v4` | `glm-4-flash` |

Model IDs are suggestions. Providers rename and retire models, so use what your account's console lists. The presets and protocols are implemented, but not every provider and model has been tested with a real account.

**Other services** (OpenRouter, Ollama, a self-hosted gateway): click Custom, choose the protocol and enter the address. PaperVocab completes the request path for that protocol:

- OpenAI-compatible: requests `{Base URL}/chat/completions`
- Anthropic: requests `{Base URL}/messages`
- Gemini: requests `{Base URL}/models/{model}:generateContent`

If you paste a full endpoint, it is used as-is without adding the suffix again.

**About keys:**

- Keys are stored in Windows Credential Manager or the macOS Keychain, never in the database, exports or logs.
- With the same provider, leaving the key blank keeps the saved one. **When you switch to another provider or protocol, you must enter that provider's key.** Otherwise saving is refused, so an old key is never sent to a new provider.
- A chat subscription is not API credit. Set a small budget in your provider's console before the first request.

**Click Test connection first.** "Settings saved" only means the configuration was written, not that the key works.

Then look up `significant` again. The popup shows a "Context · AI" badge with the meaning in the original sentence. When it differs from the dictionary meaning, a "Base sense" line below gives the dictionary meaning for comparison. If the cloud request fails, the dictionary meaning stays, with a retry option.

## 4. Encounter history: where you met a word before

When you capture the same word again, the popup shows "Encounter N · from M papers" and lists the source titles and sentences of the latest encounters.

**Whether a sentence is available depends on platform and reader:**

- **macOS**: reads the sentence through Accessibility first; when a local PDF reader (such as Preview) does not expose text ranges, PaperVocab reads the window’s local `AXDocument` PDF and page number via native `PDFKit` (extracting the verbatim sentence when the word appears unambiguously on that page) and saves the PDF path and page.
- **Windows**: attempts UI Automation `TextPattern` sentence extraction where supported, falling back smoothly to clipboard capture. You can also type a sentence into "Sentence (optional)" when adding a word manually.

When no sentence is available, the popup quietly shows the meaning only and does not report a failure.

In the library:

- Switch between All words and By paper at the top. Words are grouped by the paper of their latest encounter; words without a source go under Unfiled.
- Click the source under a word to expand its full timeline: date, paper, page, sentence and contextual sense of every encounter. Encounters captured from a local PDF include an **Open paper ↗** button to jump back to the file.

## 5. Export to Obsidian and Anki

Settings → Backup & migration:

- **Sync to Obsidian Vault** lets you choose a local Obsidian vault directory and idempotently writes/updates `PaperVocab Glossary.md` in place while preserving your handwritten notes.
- **Export Obsidian Markdown** downloads `papervocab-glossary-YYYYMMDD.md`, grouped by paper.
- **Export Anki deck** writes `papervocab-anki-YYYYMMDD.apkg`; import it in Anki with File → Import. The front shows the word; the back shows the meaning and any available sentence. Reimporting lets Anki recognize existing notes.
- **JSON backup** is a full backup with merge import. It never contains your API key.

## 6. FSRS-5 review & paper-context cloze

Due reviews use the **FSRS-5** spaced-repetition scheduler. When a word has a captured sentence containing it, the card opens in cloze mode showing the real sentence from your paper with the word masked (`[ ______ ]`), with a toggle back to word-only mode. Press Space or Enter to reveal the meaning, then press `1` Again / `2` Hard / `3` Good / `4` Easy (each button previews its live next interval). Meeting a word again does not count as a review.

Closing the main window keeps the app in the tray or menu bar. Choose Quit from its icon menu to exit completely.

## When something goes wrong

| What you see | Next step |
| --- | --- |
| The shortcut does nothing, or says there is no copyable text | Check that the reader lets you copy this text by hand. Scanned and copy-protected PDFs cannot be captured; PaperVocab has no OCR |
| Shortcut registration failed | Pick a combination no other app uses, save, and confirm the error is gone |
| On Mac, Accessibility stays off after reinstalling a newer version | See "Reset Mac Accessibility" below |
| Offline meaning appears, but no contextual sense after adding an API | Click Test connection for the exact error; a cloud failure does not affect the offline meaning |
| Saving asks for the key again | You switched provider or protocol; enter the new provider's key |
| 401 / 403 | Wrong key, missing permission, or wrong protocol (for example a Claude key with the OpenAI-compatible protocol) |
| 404 / the response is HTML | The Base URL is a web page or has the wrong path, or the protocol does not match the provider |
| 429 | Rate limit or exhausted credit; retry a few times later |
| Timeout / 5xx | Check the network and the provider status, then retry; the word and its offline meaning are kept |
| Meanings stay in the old language after switching | Retranslate from the library; each word keeps only its latest target language |

### Reset Mac Accessibility

After installing a newer version over an older one, macOS may still remember the old app's signature, so turning PaperVocab off and on in System Settings has no effect. Then:

1. Quit PaperVocab completely (menu bar icon → Quit).
2. Open Terminal and run:

   ```bash
   tccutil reset Accessibility com.papervocab.app
   ```

3. Open PaperVocab again, click Request under Settings → Capture, and enable it in System Settings.

The command resets only PaperVocab's own Accessibility permission and does not affect other apps. The Settings page also shows it while permission is missing.

Still stuck? [Report a bug](https://github.com/DilzatAzat/PaperVocab/issues/new?template=bug_report.yml) or [share your first-run experience](https://github.com/DilzatAzat/PaperVocab/issues/new?template=onboarding_feedback.yml). Include the version, OS, reader, a redacted error and steps to reproduce. Never post keys, your database or full paper text. See the [Privacy policy](../PRIVACY.md) for how data flows.
