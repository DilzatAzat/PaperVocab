import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

// Loads a dependency-free TypeScript module from src/ (type-only imports are erased).
async function load(path) {
  const source = readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: false } }).outputText;
  assert.doesNotMatch(compiled, /^import\s/m, `${path} must stay free of runtime imports`);
  return import(`data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`);
}

const messages = await load("messages.ts");
const shortcut = await load("shortcut.ts");
const presets = await load("presets.ts");
const captureFilter = await load("capture-filter.ts");
const reviewKeys = await load("review-keys.ts");

const key = (code, mods = {}, keyName) => ({
  key: keyName ?? (code.startsWith("Key") ? code.slice(3).toLowerCase() : code),
  code,
  ctrlKey: false, altKey: false, shiftKey: false, metaKey: false,
  ...mods,
});

test("every message key exists in both Chinese and English", () => {
  const { zh, en } = messages._dictionaries;
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort());
  for (const [name, value] of Object.entries(en)) {
    assert.ok(value.trim(), `en.${name} is empty`);
    const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    assert.deepEqual(placeholders(value), placeholders(zh[name]), `placeholders differ for ${name}`);
  }
});

test("translate interpolates values and leaves unknown placeholders", () => {
  assert.equal(messages.translate("en", "library.encounters", { count: 3 }), "Seen 3×");
  assert.equal(messages.translate("zh", "library.encounters", { count: 3 }), "遇见 3 次");
  assert.equal(messages.translate("en", "library.deleted"), "Deleted “{word}”");
});

test("locale detection follows the first preferred language", () => {
  assert.equal(messages.detectLocale(["zh-CN", "en"]), "zh");
  assert.equal(messages.detectLocale(["zh-Hant-TW"]), "zh");
  assert.equal(messages.detectLocale(["en-US", "zh-CN"]), "en");
  assert.equal(messages.detectLocale(["de-DE"]), "en");
  assert.equal(messages.detectLocale([]), "zh");
  assert.equal(messages.detectLocale(undefined), "zh");
});

test("formatTime treats backend timestamps without zone as UTC and survives bad input", () => {
  const withZ = messages.formatTime("2026-10-01T08:30:00Z", "en");
  assert.equal(messages.formatTime("2026-10-01T08:30:00", "en"), withZ);
  assert.equal(messages.formatTime("2026-10-01T08:30:00+00:00", "en"), withZ);
  assert.equal(messages.formatTime("not a date", "en"), "not a date");
});

test("shortcut recorder produces backend accelerators from physical keys", () => {
  assert.deepEqual(shortcut.recordShortcut(key("KeyL", { ctrlKey: true, shiftKey: true })), { kind: "shortcut", value: "CTRL+SHIFT+L" });
  assert.deepEqual(shortcut.recordShortcut(key("KeyK", { metaKey: true, shiftKey: true })), { kind: "shortcut", value: "SHIFT+SUPER+K" });
  // Option changes event.key on macOS ("¬"), but the physical code is stable.
  assert.deepEqual(shortcut.recordShortcut(key("KeyL", { altKey: true, metaKey: true }, "¬")), { kind: "shortcut", value: "ALT+SUPER+L" });
  assert.deepEqual(shortcut.recordShortcut(key("Digit2", { ctrlKey: true, altKey: true }, "2")), { kind: "shortcut", value: "CTRL+ALT+2" });
  assert.deepEqual(shortcut.recordShortcut(key("F8", {}, "F8")), { kind: "shortcut", value: "F8" });
});

test("shortcut recorder rejects shortcuts that would hijack typing", () => {
  assert.deepEqual(shortcut.recordShortcut(key("KeyL")), { kind: "error", reason: "modifier" });
  assert.deepEqual(shortcut.recordShortcut(key("KeyL", { shiftKey: true }, "L")), { kind: "error", reason: "modifier" });
  assert.deepEqual(shortcut.recordShortcut(key("NumpadEnter", { ctrlKey: true }, "Enter")), { kind: "error", reason: "unsupported" });
  assert.deepEqual(shortcut.recordShortcut(key("Escape", {}, "Escape")), { kind: "cancel" });
  assert.deepEqual(shortcut.recordShortcut(key("ShiftLeft", { shiftKey: true, ctrlKey: true }, "Shift")), { kind: "pending", modifiers: ["CTRL", "SHIFT"] });
});

test("shortcut labels use platform conventions", () => {
  assert.equal(shortcut.formatShortcut("CTRL+SHIFT+L", "windows"), "Ctrl + Shift + L");
  assert.equal(shortcut.formatShortcut("CTRL+SHIFT+L", "macos"), "⌃⇧L");
  assert.equal(shortcut.formatShortcut("SUPER+SHIFT+L", "macos"), "⇧⌘L");
  assert.equal(shortcut.formatShortcut("SHIFT+SUPER+K", "macos"), "⇧⌘K");
  assert.equal(shortcut.formatShortcut("CommandOrControl+Shift+L", "macos"), "⇧⌘L");
  assert.equal(shortcut.formatShortcut("CommandOrControl+Shift+L", "windows"), "Ctrl + Shift + L");
  assert.equal(shortcut.formatShortcut("ALT+SPACE", "windows"), "Alt + Space");
});

test("recorded shortcuts round-trip through the label formatter", () => {
  const recorded = shortcut.recordShortcut(key("KeyJ", { ctrlKey: true, altKey: true }));
  assert.equal(recorded.kind, "shortcut");
  assert.equal(shortcut.formatShortcut(recorded.value, "macos"), "⌃⌥J");
  assert.equal(shortcut.formatShortcut(recorded.value, "windows"), "Ctrl + Alt + J");
});

test("the seven mainstream presets cover all three protocols and drop the niche ones", () => {
  const ids = presets.providerPresets.map((preset) => preset.id);
  assert.deepEqual(ids, ["deepseek", "openai", "anthropic", "gemini", "qwen", "kimi", "zhipu"]);
  for (const gone of ["ollama", "siliconflow", "openrouter"]) {
    assert.ok(!ids.includes(gone), `${gone} must no longer occupy a preset chip`);
  }
  for (const preset of presets.providerPresets) {
    assert.match(preset.baseUrl, /^https:\/\/[^/]+\/\S+$/, preset.id);
    assert.ok(preset.model, preset.id);
    assert.ok(presets.apiProtocols.includes(preset.protocol), preset.id);
  }
  // Each protocol must be reachable from a chip, not only by hand.
  assert.deepEqual([...new Set(presets.providerPresets.map((p) => p.protocol))].sort(), ["anthropic", "gemini", "openai"]);
  assert.deepEqual(presets.apiProtocols, ["openai", "anthropic", "gemini"]);
});

test("matchPreset needs the endpoint and the protocol to agree", () => {
  assert.equal(presets.matchPreset("https://api.deepseek.com/v1/", "openai")?.id, "deepseek");
  assert.equal(presets.matchPreset("https://API.OpenAI.com/v1/chat/completions", "openai")?.id, "openai");
  // Right URL, wrong protocol: not a match, so the chip does not light up misleadingly.
  assert.equal(presets.matchPreset("https://api.anthropic.com/v1", "openai"), null);
  assert.equal(presets.matchPreset("https://api.openai.com/v1", "anthropic"), null);
  assert.equal(presets.matchPreset("https://example.com/v1", "openai"), null);
  assert.equal(presets.matchPreset("", "openai"), null);
  assert.equal(presets.matchPreset("   ", "openai"), null);
});

test("full request URLs pasted from provider docs still match their preset", () => {
  assert.equal(presets.matchPreset("https://api.anthropic.com/v1/messages", "anthropic")?.id, "anthropic");
  assert.equal(presets.matchPreset("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent", "gemini")?.id, "gemini");
  assert.equal(presets.matchPreset("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse", "gemini")?.id, "gemini");
  assert.equal(presets.matchPreset("https://generativelanguage.googleapis.com/v1beta:generateContent", "gemini")?.id, "gemini");
  assert.equal(presets.matchPreset("https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions", "openai")?.id, "qwen");
  assert.equal(presets.matchPreset("https://open.bigmodel.cn/api/paas/v4/", "openai")?.id, "zhipu");
});

test("normalizeProtocol falls back to openai for stored or unknown values", () => {
  assert.equal(presets.normalizeProtocol("anthropic"), "anthropic");
  assert.equal(presets.normalizeProtocol("gemini"), "gemini");
  for (const value of ["openai", "OPENAI", "", null, undefined, 7, {}]) {
    assert.equal(presets.normalizeProtocol(value), "openai", String(value));
  }
});

test("the key hint never promises to reuse a key saved for another service", () => {
  const saved = { has_api_key: true, api_base_url: "https://api.openai.com/v1", api_protocol: "openai" };
  // Same host and protocol: blank really does keep the key.
  assert.deepEqual(presets.keyHint(saved, "https://api.openai.com/v1", "openai"), { kind: "saved" });
  assert.deepEqual(presets.keyHint(saved, "https://api.openai.com/v1/chat/completions", "openai"), { kind: "saved" });
  // Switching provider or protocol must ask for a new key, with that provider's key shape.
  assert.deepEqual(presets.keyHint(saved, "https://api.anthropic.com/v1", "anthropic"), { kind: "replace", example: "sk-ant-…" });
  assert.deepEqual(presets.keyHint(saved, "https://generativelanguage.googleapis.com/v1beta", "gemini"), { kind: "replace", example: "AIza…" });
  assert.deepEqual(presets.keyHint(saved, "https://api.deepseek.com/v1", "openai"), { kind: "replace", example: "sk-…" });
  // Same host but a different protocol is still the wrong key.
  assert.deepEqual(presets.keyHint(saved, "https://api.openai.com/v1", "anthropic"), { kind: "replace", example: "sk-ant-…" });
  // Nothing saved yet: just show the shape.
  for (const none of [null, undefined, { has_api_key: false, api_base_url: "", api_protocol: "openai" }]) {
    assert.deepEqual(presets.keyHint(none, "https://api.anthropic.com/v1", "anthropic"), { kind: "example", example: "sk-ant-…" });
  }
  // A legacy saved config without api_protocol is treated as openai.
  assert.deepEqual(presets.keyHint({ has_api_key: true, api_base_url: "https://api.openai.com/v1" }, "https://api.openai.com/v1", "openai"), { kind: "saved" });
});

test("popup ignores late results from an earlier capture", () => {
  const current = { capture_id: 5, word_id: 9, status: "loading" };
  assert.equal(captureFilter.acceptCaptureEvent(null, current), true);
  assert.equal(captureFilter.acceptCaptureEvent(current, { capture_id: 4, word_id: 8, status: "translated" }), false);
  assert.equal(captureFilter.acceptCaptureEvent(current, { capture_id: 5, word_id: 9, status: "translated" }), true);
  assert.equal(captureFilter.acceptCaptureEvent(current, { capture_id: 6, status: "saved" }), true);
  // Without capture ids, fall back to word ids.
  const legacy = { word_id: 3, status: "loading" };
  assert.equal(captureFilter.acceptCaptureEvent(legacy, { word_id: 2, status: "translated" }), false);
  assert.equal(captureFilter.acceptCaptureEvent(legacy, { word_id: 4, status: "saved" }), true);
  assert.equal(captureFilter.acceptCaptureEvent(legacy, { status: "failed", message: "no selection" }), true);
});

test("review shortcuts reveal first, then rate with the four FSRS keys", () => {
  assert.deepEqual(reviewKeys.reviewKeyAction(" ", false, false), { type: "reveal" });
  assert.deepEqual(reviewKeys.reviewKeyAction("Enter", false, false), { type: "reveal" });
  assert.equal(reviewKeys.reviewKeyAction("1", false, false), null);
  assert.deepEqual(reviewKeys.reviewKeyAction("1", true, false), { type: "rate", rating: "again" });
  assert.deepEqual(reviewKeys.reviewKeyAction("2", true, false), { type: "rate", rating: "hard" });
  assert.deepEqual(reviewKeys.reviewKeyAction("3", true, false), { type: "rate", rating: "good" });
  assert.deepEqual(reviewKeys.reviewKeyAction("4", true, false), { type: "rate", rating: "easy" });
  // The old third grade and out-of-range keys must not rate anything.
  assert.equal(reviewKeys.reviewKeyAction("5", true, false), null);
  assert.equal(reviewKeys.reviewKeyAction("0", true, false), null);
  assert.equal(reviewKeys.reviewKeyAction("4", true, true), null);
  assert.equal(reviewKeys.reviewKeyAction(" ", true, false), null);
});

test("a card opens in cloze mode only when its sentence really contains the word", () => {
  assert.equal(reviewKeys.initialReviewFront("a robust estimator", true), "cloze");
  assert.equal(reviewKeys.initialReviewFront("no match here", false), "word");
  assert.equal(reviewKeys.initialReviewFront("", true), "word");
  assert.equal(reviewKeys.initialReviewFront(null, true), "word");
  assert.equal(reviewKeys.initialReviewFront(undefined, false), "word");
});

test("frontend no longer re-shows the popup from the main window", () => {
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(app, /showCaptureWindow\s*\(/);
  assert.doesNotMatch(app, /api\.words\(\)\s*[\],]/, "reload must use libraryStats instead of a second full word list");
});

const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

test("popup drags through the native command and falls back to the webview drag", () => {
  const popup = read("components/CapturePopup.tsx");
  assert.match(popup, /api\.startCaptureDrag\(\)\s*\.catch\(\s*\(\)\s*=>\s*void getCurrentWindow\(\)\.startDragging\(\)\s*\)/);
  // The bare webview drag must no longer be the primary path.
  assert.doesNotMatch(popup, /^\s*void getCurrentWindow\(\)\.startDragging\(\);/m);
  assert.match(read("api.ts"), /startCaptureDrag:\s*\(\)\s*=>\s*invoke<void>\("start_capture_drag"\)/);
});

test("window events are scoped to the current window label", () => {
  const hooks = read("hooks.ts");
  assert.match(hooks, /import \{ getCurrentWindow \} from "@tauri-apps\/api\/window"/);
  assert.match(hooks, /listen<T>\(\s*name,\s*\(event\) => handlerRef\.current\(event\.payload\),\s*\{ target: getCurrentWindow\(\)\.label \}\s*\)/);
});

test("failed translations surface the backend message before the generic fallback", () => {
  // Ordering matters: the specific reason must win over the static label.
  assert.match(read("pages/LibraryPage.tsx"), /word\.translation_message \|\| t\("library\.failed"\)/);
  assert.match(read("components/CapturePopup.tsx"), /capture\.message \|\| word\?\.translation_message \|\| t\("popup\.failFallback"\)/);
});

test("Word carries the optional translation_message the backend sends on failure", () => {
  assert.match(read("types.ts"), /translation_message\?:\s*string \| null;/);
});

// ---------- Phase 2: encounter moat ----------

const encounters = await load("encounters.ts");

const word = (over = {}) => ({
  id: 1, original: "robust", normalized_key: "robust", part_of_speech: "adj.",
  meaning_zh: "稳健的", explanation_zh: null, example_en: null,
  translation_language: "中文", translation_generation: 1, translation_status: "translated",
  first_seen_at: "2026-12-01T08:00:00", last_seen_at: "2026-12-01T08:00:00", encounter_count: 1,
  ...over,
});

const met = (over = {}) => ({ id: 1, word_id: 1, original: "robust", seen_at: "2026-12-01T08:00:00", source_sentence: null, ...over });

test("highlightSegments marks every occurrence case-insensitively", () => {
  assert.deepEqual(encounters.highlightSegments("a Robust estimator is robust", "robust"), [
    { text: "a ", match: false },
    { text: "Robust", match: true },
    { text: " estimator is ", match: false },
    { text: "robust", match: true },
  ]);
  // Nothing to mark still yields renderable output, never an empty render.
  assert.deepEqual(encounters.highlightSegments("no match here", "robust"), [{ text: "no match here", match: false }]);
  assert.deepEqual(encounters.highlightSegments("", "robust"), []);
  assert.deepEqual(encounters.highlightSegments("text", "  "), [{ text: "text", match: false }]);
});

test("highlightSegments treats the word as literal text, not a pattern", () => {
  // A regex-special headword (e.g. "C++", "f(x)") must not blow up or match wildly.
  assert.deepEqual(encounters.highlightSegments("use C++ here", "C++"), [
    { text: "use ", match: false },
    { text: "C++", match: true },
    { text: " here", match: false },
  ]);
  assert.deepEqual(encounters.highlightSegments("a.b", "."), [
    { text: "a", match: false },
    { text: ".", match: true },
    { text: "b", match: false },
  ]);
});

test("encounter history appears for repeats and for first-time words with real context", () => {
  // A repeat visit is interesting even with no sentences recorded.
  const repeat = encounters.encounterHistory({ status: "translated", word: word({ encounter_count: 4 }), distinct_sources: 3 });
  assert.equal(repeat.count, 4);
  assert.equal(repeat.sources, 3);

  // First sighting with no context: nothing worth showing.
  assert.equal(encounters.encounterHistory({ status: "translated", word: word() }), null);
  assert.equal(encounters.encounterHistory(null), null);

  // First sighting that carries a sentence is worth showing.
  const withContext = encounters.encounterHistory({
    status: "translated", word: word(), recent_encounters: [met({ source_sentence: "a robust estimator" })],
  });
  assert.equal(withContext.rows.length, 1);
});

test("encounter history degrades quietly: no sources count, no contextless rows, max 3", () => {
  const history = encounters.encounterHistory({
    status: "translated",
    word: word({ encounter_count: 9 }),
    distinct_sources: 0,
    recent_encounters: [
      met({ id: 1, source_sentence: "one" }),
      met({ id: 2, source_title: "paper.pdf" }),
      met({ id: 3, source_sentence: "   " }), // whitespace only: not context
      met({ id: 4, source_sentence: "four" }),
      met({ id: 5, source_sentence: "five" }),
    ],
  });
  // 0 distinct sources stays 0, so the caller renders the count-only title.
  assert.equal(history.sources, 0);
  assert.deepEqual(history.rows.map((row) => row.id), [1, 2, 4]);
  assert.equal(history.rows.length, encounters.MAX_POPUP_ENCOUNTERS);
});

test("meaningLayer shows the offline sense instead of a blank wait", () => {
  // Loading with a lexicon hit: show it now, fetch context underneath.
  assert.deepEqual(encounters.meaningLayer({ status: "loading", word: word({ dictionary_meaning: "稳健的", dictionary_pos: "adj." }) }),
    { kind: "dictionary-first", pos: "adj.", meaning: "稳健的" });
  // Loading with no hit: a plain spinner.
  assert.deepEqual(encounters.meaningLayer({ status: "saved", word: word({ meaning_zh: null }) }), { kind: "loading" });
  assert.deepEqual(encounters.meaningLayer(null), { kind: "loading" });
});

test("a dictionary result is a success, never an error state", () => {
  const layer = encounters.meaningLayer({
    status: "translated",
    word: word({ translation_source: "dictionary", meaning_zh: "稳健的", part_of_speech: "adj." }),
  });
  assert.deepEqual(layer, { kind: "dictionary-only", pos: "adj.", meaning: "稳健的" });
});

test("a failed model call keeps the offline sense and only then falls back to the failure state", () => {
  assert.deepEqual(encounters.meaningLayer({ status: "failed", word: word({ dictionary_meaning: "稳健的", dictionary_pos: "adj." }) }),
    { kind: "dictionary-fallback", pos: "adj.", meaning: "稳健的" });
  assert.deepEqual(encounters.meaningLayer({ status: "failed", message: "offline" }), { kind: "failed" });
});

test("the base dictionary sense is shown beside the AI sense only when they differ", () => {
  assert.deepEqual(encounters.meaningLayer({
    status: "translated", word: word({ translation_source: "llm", meaning_zh: "统计显著的", dictionary_meaning: "重要的" }),
  }), { kind: "llm", dictionaryReference: "重要的" });
  // Identical senses would just repeat themselves.
  assert.deepEqual(encounters.meaningLayer({
    status: "translated", word: word({ translation_source: "llm", meaning_zh: "稳健的", dictionary_meaning: "稳健的" }),
  }), { kind: "llm", dictionaryReference: null });
});

test("groupBySource keeps order and collects unattributed words last", () => {
  const groups = encounters.groupBySource([
    word({ id: 1, latest_source_title: "Attention Is All You Need" }),
    word({ id: 2, latest_source_title: null }),
    word({ id: 3, latest_source_title: "Attention Is All You Need" }),
    word({ id: 4, latest_source_title: "   " }), // blank counts as unattributed
    word({ id: 5, latest_source_title: "BERT" }),
  ]);
  assert.deepEqual(groups.map((group) => group.title), ["Attention Is All You Need", "BERT", null]);
  assert.deepEqual(groups[0].words.map((w) => w.id), [1, 3]);
  assert.deepEqual(groups[2].words.map((w) => w.id), [2, 4]);
  assert.deepEqual(encounters.groupBySource([]), []);
});

test("export file names carry a date stamp and the right extension", () => {
  const day = new Date(2026, 11, 6);
  assert.equal(encounters.glossaryFileName(day), "papervocab-glossary-20261206.md");
  assert.equal(encounters.ankiFileName(day), "papervocab-anki-20261206.apkg");
});

test("api exposes the three Phase 2 backend commands with matching names", () => {
  const source = read("api.ts");
  assert.match(source, /wordEncounters:\s*\(wordId: number\)\s*=>\s*invoke<Encounter\[\]>\("list_word_encounters",\s*\{ wordId \}\)/);
  assert.match(source, /exportMarkdown:\s*\(\)\s*=>\s*invoke<string>\("export_markdown"\)/);
  assert.match(source, /exportAnkiApkg:\s*\(\)\s*=>\s*invoke<number\[\]>\("export_anki_apkg"\)/);
});

test("settings wires both exports, keeping the apkg binary-exact", () => {
  const source = read("pages/SettingsPage.tsx");
  assert.match(source, /api\.exportMarkdown\(\)/);
  assert.match(source, /api\.exportAnkiApkg\(\)/);
  // A byte array must go through Uint8Array, or the Blob would stringify the numbers.
  assert.match(source, /new Blob\(\[new Uint8Array\(bytes\)\]/);
  assert.match(source, /glossaryFileName\(\)/);
  assert.match(source, /ankiFileName\(\)/);
});

test("the library offers a by-paper view and loads each timeline on demand", () => {
  const source = read("pages/LibraryPage.tsx");
  assert.match(source, /groupBySource\(words\)/);
  assert.match(source, /library\.view\.byPaper/);
  assert.match(source, /api\.wordEncounters\(word\.id\)/);
  // The fetch belongs to expansion, not to render, or every row would query on mount.
  assert.doesNotMatch(source, /useEffect\(\(\) => \{[^}]*wordEncounters/);
});

test("the popup renders both meaning layers and the encounter card", () => {
  const source = read("components/CapturePopup.tsx");
  assert.match(source, /meaningLayer\(capture\)/);
  assert.match(source, /encounterHistory\(capture\)/);
  assert.match(source, /popup\.source\.llm/);
  assert.match(source, /popup\.source\.dictionary/);
  assert.match(source, /popup\.contextLoading/);
  assert.match(source, /popup\.dictionaryHint/);
  assert.match(source, /<EncounterHistoryCard/);
});

test("onboarding no longer blocks on an API key", () => {
  const source = read("components/OnboardingBanner.tsx");
  assert.match(source, /onboarding\.offline/);
  assert.doesNotMatch(source, /"onboarding\.apiBody"/);
  assert.doesNotMatch(source, /hasApiKey/);
});

test("the paper look is carried by tokens, not glass", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(css, /backdrop-filter/, "the glass treatment must be gone");
  assert.match(css, /--font-serif:/);
  assert.match(css, /--bg: #f6f2e9;/);
  assert.match(css, /--accent: #1d5c46;/);
  // English headwords are the serif anchors of the whole look.
  for (const rule of [/\.popup-word \{[^}]*var\(--font-serif\)/, /\.word-original \{[^}]*var\(--font-serif\)/, /\.review-word \{[^}]*var\(--font-serif\)/]) {
    assert.match(css, rule);
  }
});

// ---------- macOS popup chrome and Accessibility reset ----------

const popupLayout = await load("popup-layout.ts");

test("macOS puts the close button first, Windows keeps it last", () => {
  assert.deepEqual(popupLayout.popupHeaderOrder("macos"), ["close", "brand", "source"]);
  assert.deepEqual(popupLayout.popupHeaderOrder("windows"), ["brand", "source", "close"]);
});

test("both close variants dismiss on mousedown, and Windows keeps its × button", () => {
  const popup = read("components/CapturePopup.tsx");
  assert.match(popup, /popupHeaderOrder\(os\)/);
  assert.match(popup, /className="popup-close-mac"[^>]*onMouseDown=\{onDismissMouseDown\}/);
  assert.match(popup, /className="popup-close-icon"[^>]*onMouseDown=\{onDismissMouseDown\}/);
  assert.match(popup, /os === "macos"\s*\?\s*<button key="close" type="button" className="popup-close-mac"/);
});

test("the macOS close dot is a 12px coral circle inside a 24px hit area", () => {
  const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");
  assert.match(css, /\.popup-close-mac \{[^}]*width: 24px; height: 24px;/);
  assert.match(css, /\.mac-close-dot \{[^}]*width: 12px; height: 12px;[^}]*background: #ff5f57;[^}]*border-radius: 50%/);
  // The × stays invisible until hover or keyboard focus.
  assert.match(css, /\.mac-close-dot \{[^}]*color: transparent/);
  assert.match(css, /\.popup-close-mac:hover \.mac-close-dot, \.popup-close-mac:focus-visible \.mac-close-dot \{ color:/);
  assert.match(css, /\.popup-shell\[data-platform="macos"\] \{[^}]*border-radius: 14px/);
  assert.match(css, /\.popup-shell\[data-platform="macos"\] \.popup-top \{[^}]*flex-basis: 38px/);
  // Windows rule is untouched.
  assert.match(css, /\.popup-close-icon \{[^}]*margin-left: auto/);
});

test("the Accessibility reset hint shows only on macOS without permission, tucked in troubleshooting, with the real bundle id", () => {
  const settings = read("pages/SettingsPage.tsx");
  assert.match(settings, /platform\.os === "macos" && !platform\.accessibility_granted && <details className="troubleshoot-disclosure">/);
  assert.match(settings, /<p className="permission-reset">/);
  const config = JSON.parse(readFileSync(new URL("../src-tauri/tauri.conf.json", import.meta.url), "utf8"));
  assert.match(settings, new RegExp(`tccutil reset Accessibility ${config.identifier.replace(/\./g, "\\.")}"`));
  assert.ok(messages.translate("zh", "settings.permissionResetHint").includes("重置"));
  assert.ok(messages.translate("en", "settings.permissionResetHint").includes("Reset"));
});

// ---------- Three native protocols in Settings ----------

test("settings passes the selected protocol to both save and test", () => {
  const api = read("api.ts");
  assert.match(api, /invoke<Settings>\("save_settings", \{ baseUrl, model, targetLanguage, apiKeyValue: apiKey \|\| null, shortcut, apiProtocol \}\)/);
  assert.match(api, /invoke<ApiTestResult>\("test_api_connection", \{ baseUrl, model, apiKeyValue: apiKey \|\| null, apiProtocol \}\)/);
  assert.match(api, /api_protocol: "openai"/, "defaultSettings must default to openai");
  const page = read("pages/SettingsPage.tsx");
  assert.match(page, /api\.saveSettings\(baseUrl\.trim\(\), model\.trim\(\), targetLanguage, key, shortcut, protocol\)/);
  assert.match(page, /api\.testApiConnection\(baseUrl\.trim\(\), model\.trim\(\), key \|\| undefined, protocol\)/);
});

test("choosing a preset switches protocol, endpoint and model together", () => {
  const page = read("pages/SettingsPage.tsx");
  const choose = page.slice(page.indexOf("const choosePreset"), page.indexOf("const chooseProtocol"));
  assert.match(choose, /setProtocol\(preset\.protocol\)/);
  assert.match(choose, /setBaseUrl\(preset\.baseUrl\)/);
  assert.match(choose, /setModel\(preset\.model\)/);
  assert.match(page, /matchPreset\(baseUrl, protocol\)/);
  assert.match(page, /apiProtocols\.map/);
  assert.match(page, /setProtocol\(normalizeProtocol\(settings\.api_protocol\)\)/, "saved protocol must load into the form");
});

test("the key field reads its placeholder from keyHint, not from has_api_key alone", () => {
  const page = read("pages/SettingsPage.tsx");
  assert.match(page, /keyHint\(settings, baseUrl, protocol\)/);
  assert.match(page, /hint\.kind === "saved" \? t\("settings\.apiKeySaved"\) : hint\.example/);
  assert.match(page, /hint\.kind === "replace" && <span className="field-hint is-warn">\{t\("settings\.apiKeyOtherService"\)\}/);
  // The old shortcut promised to keep the saved key for any provider.
  assert.doesNotMatch(page, /settings\?\.has_api_key \? t\("settings\.apiKeySaved"\)/);
  assert.doesNotMatch(page, /localNoKey|setKey\("ollama"\)/);
});

test("protocol copy is bilingual and no longer says other protocols are unsupported", () => {
  for (const key of ["settings.protocol", "protocol.openai", "protocol.anthropic", "protocol.gemini",
    "protocol.openai.hint", "protocol.anthropic.hint", "protocol.gemini.hint", "settings.apiKeyOtherService"]) {
    assert.ok(messages.translate("zh", key) !== key, `zh missing ${key}`);
    assert.ok(messages.translate("en", key) !== key, `en missing ${key}`);
  }
  for (const locale of ["zh", "en"]) {
    const body = messages.translate(locale, "settings.translationBody", { store: "X" });
    assert.match(body, /Anthropic/);
    assert.match(body, /Gemini/);
    assert.doesNotMatch(body, /暂不支持|not supported/);
  }
  assert.ok(!messages.messageKeys.includes("settings.presetLocal"));
  assert.ok(!messages.messageKeys.includes("settings.apiKeyLocal"));
});

test("keyHint compares origins like the backend's same_provider", () => {
  const saved = { has_api_key: true, api_base_url: "https://api.openai.com/v1", api_protocol: "openai" };
  // Same host, different scheme or port: the backend refuses a blank key, so the hint must not promise reuse.
  assert.equal(presets.keyHint(saved, "http://api.openai.com/v1", "openai").kind, "replace");
  assert.equal(presets.keyHint(saved, "https://api.openai.com:8443/v1", "openai").kind, "replace");
  // Path differences under the same origin still count as the same service.
  assert.equal(presets.keyHint(saved, "https://API.openai.com/v1/", "openai").kind, "saved");
  // An unparseable URL is never treated as the saved service.
  assert.equal(presets.keyHint(saved, "not a url", "openai").kind, "replace");
  assert.equal(presets.keyHint({ ...saved, api_base_url: "garbage" }, "https://api.openai.com/v1", "openai").kind, "replace");
});

// ---------- v0.3.0: cloze review, FSRS intervals, jump to paper, vault sync ----------

test("maskWordInSentence blanks the word and its regular inflections, whole words only", () => {
  const masked = (sentence, word) => encounters.maskWordInSentence(sentence, word).map((s) => (s.match ? "[]" : s.text)).join("");
  assert.equal(masked("A robust estimator stays robust.", "robust"), "A [] estimator stays [].");
  // Case-insensitive, and regular endings count as the same word.
  assert.equal(masked("Robust methods, robustly tested", "robust"), "[] methods, robustly tested");
  assert.equal(masked("The model generalizes and generalized well", "generalize"), "The model [] and [] well");
  assert.equal(masked("We ran ablations in the ablation study", "ablation"), "We ran [] in the [] study");
  // A longer word that merely starts with the target must stay visible.
  assert.equal(masked("a powerful power analysis", "power"), "a powerful [] analysis");
  assert.equal(masked("significantly significant", "significant"), "significantly []");
});

test("maskWordInSentence returns renderable segments and never regex-explodes", () => {
  assert.deepEqual(encounters.maskWordInSentence("", "robust"), []);
  assert.deepEqual(encounters.maskWordInSentence("text", "  "), [{ text: "text", match: false }]);
  // No match still yields the whole sentence, so the card is never blank.
  assert.deepEqual(encounters.maskWordInSentence("nothing here", "robust"), [{ text: "nothing here", match: false }]);
  // Regex-special headwords are literals, not patterns.
  assert.deepEqual(encounters.maskWordInSentence("use C++ now", "C++"), [
    { text: "use ", match: false }, { text: "C++", match: true }, { text: " now", match: false },
  ]);
  for (const segment of encounters.maskWordInSentence("a robust test", "robust")) {
    assert.equal(typeof segment.text, "string");
    assert.equal(typeof segment.match, "boolean");
  }
});

test("canCloze reports whether a sentence can hide the word", () => {
  assert.equal(encounters.canCloze("a robust estimator", "robust"), true);
  assert.equal(encounters.canCloze("robustly only", "robust"), false);
  assert.equal(encounters.canCloze("", "robust"), false);
  assert.equal(encounters.canCloze(null, "robust"), false);
  assert.equal(encounters.canCloze(undefined, "robust"), false);
  assert.equal(encounters.canCloze("a powerful claim", "power"), false);
});

test("formatInterval turns backend minutes into short natural labels", () => {
  const cases = [
    [10, "10 分钟", "10m"],
    [59, "59 分钟", "59m"],
    [60, "1 小时", "1h"],
    [1440, "1 天", "1d"],
    [5760, "4 天", "4d"],
    [86400, "2 个月", "2mo"],
    [525600, "1 年", "1y"],
  ];
  for (const [minutes, zh, en] of cases) {
    assert.equal(encounters.formatInterval(minutes, "zh"), zh, String(minutes));
    assert.equal(encounters.formatInterval(minutes, "en"), en, String(minutes));
  }
  // Nonsense from the backend must not render "NaN".
  for (const bad of [0, -5, NaN, Infinity]) {
    assert.equal(encounters.formatInterval(bad, "zh"), "现在", String(bad));
    assert.equal(encounters.formatInterval(bad, "en"), "now", String(bad));
  }
});

test("the review card renders cloze segments as elements, never raw HTML", () => {
  const page = read("pages/ReviewPage.tsx");
  assert.match(page, /maskWordInSentence\(sentence, word\.original\)/);
  assert.doesNotMatch(page, /dangerouslySetInnerHTML/);
  // Revealing turns the blank into the real word.
  assert.match(page, /shown\s*\?\s*<mark key=\{index\}>\{segment\.text\}<\/mark>/);
  assert.match(page, /className="cloze-blank"/);
  assert.match(page, /initialReviewFront\(word\?\.latest_sentence, cloze\)/);
  assert.match(page, /review\.frontCloze/);
  assert.match(page, /review\.frontWord/);
});

test("all four grades show the interval the backend computed for them", () => {
  const page = read("pages/ReviewPage.tsx");
  for (const field of ["again_minutes", "hard_minutes", "good_minutes", "easy_minutes"]) {
    assert.ok(page.includes(field), `missing ${field}`);
  }
  assert.match(page, /formatInterval\(intervals\[item\.interval\], locale\)/);
  // Intervals are optional: no data means no label, not a crashed card.
  assert.match(page, /intervals && item\.interval &&/);
  assert.doesNotMatch(page, /review\.unknown|review\.familiar|review\.known/);
});

test("the popup scrolls back to the top for a new capture or word", () => {
  const popup = read("components/CapturePopup.tsx");
  assert.match(popup, /const bodyRef = useRef<HTMLDivElement>\(null\)/);
  assert.match(popup, /className="popup-body" ref=\{bodyRef\}/);
  assert.match(popup, /if \(bodyRef\.current\) bodyRef\.current\.scrollTop = 0;/);
  assert.match(popup, /\}, \[capture\?\.capture_id, capture\?\.word\?\.id\]\);/);
});

test("page numbers appear beside a source, and only when there is one", () => {
  const card = read("components/EncounterHistory.tsx");
  assert.match(card, /encounter\.source_page \? <span className="page-badge">\{t\("paper\.page", \{ page: encounter\.source_page \}\)\}<\/span> : null/);
  // The highlight is still applied to the sentence.
  assert.match(card, /<Sentence sentence=\{encounter\.source_sentence\} word=\{word\} \/>/);
  assert.equal(messages.translate("zh", "paper.page", { page: 3 }), "第 3 页");
  assert.equal(messages.translate("en", "paper.page", { page: 3 }), "p. 3");
});

test("the timeline can reopen the paper, with the page when known", () => {
  const page = read("pages/LibraryPage.tsx");
  assert.match(page, /api\.openEncounterSource\(encounter\.source_path, encounter\.source_page\)/);
  assert.match(page, /encounter\.source_path && <button type="button" className="open-source"/);
  assert.match(page, /encounter\.source_page \? t\("library\.openPaperPage", \{ page: encounter\.source_page \}\) : t\("library\.openPaper"\)/);
  // A moved file reports in place instead of throwing or going silent.
  assert.match(page, /setOpenError\(t\("library\.openFailed", \{ error: String\(error\) \}\)\)/);
  assert.match(page, /\{openError && <p className="field-hint is-error">\{openError\}<\/p>\}/);
  const api = read("api.ts");
  assert.match(api, /invoke<void>\("open_encounter_source", \{ sourcePath, sourcePage: sourcePage \?\? null \}\)/);
});

test("vault sync reports the written path, word and paper counts", () => {
  const page = read("pages/SettingsPage.tsx");
  assert.match(page, /api\.syncObsidianVault\(dir\)/);
  assert.match(page, /settings\.vaultSynced", \{ file: result\.file_path, words: result\.word_count, papers: result\.paper_count \}/);
  assert.match(page, /setVaultDir\(settings\.obsidian_vault_dir \|\| ""\)/);
  // An empty folder must not fire a sync.
  assert.match(page, /!vaultDir\.trim\(\)/);
  assert.match(read("api.ts"), /invoke<ObsidianSyncResult>\("sync_obsidian_vault", \{ vaultDir \}\)/);
  for (const locale of ["zh", "en"]) {
    const hint = messages.translate(locale, "settings.vaultHint");
    assert.match(hint, /API/, `${locale} must state that no API key is written`);
  }
});

test("the v0.3.0 contract fields are declared as optional", () => {
  const types = read("types.ts");
  for (const field of [
    "latest_source_path\\?: string \\| null", "latest_source_page\\?: number \\| null",
    "fsrs_stability\\?: number \\| null", "fsrs_difficulty\\?: number \\| null",
    "fsrs_reps\\?: number", "fsrs_lapses\\?: number",
    "review_intervals\\?: ReviewIntervals \\| null",
    "source_path\\?: string \\| null", "source_page\\?: number \\| null",
    "obsidian_vault_dir\\?: string \\| null",
  ]) assert.match(types, new RegExp(field), field);
  assert.match(types, /ReviewRating = "again" \| "hard" \| "good" \| "easy"/);
  assert.match(types, /ObsidianSyncResult = \{ file_path: string; word_count: number; paper_count: number \}/);
});

test("interactive sandbox excerpts match their words and cover cross-paper encounters", async () => {
  const sandbox = await load("sandbox-samples.ts");
  const allWords = [
    ...sandbox.SANDBOX_EXCERPTS.map((item) => item.word),
    sandbox.SANDBOX_EXTRA_WORD,
  ];
  assert.ok(allWords.length >= 4);
  const lexicon = readFileSync(new URL("../src-tauri/data/academic_lexicon.tsv", import.meta.url), "utf8");
  const headwords = new Set(
    lexicon
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => line.split("\t")[0].toLowerCase()),
  );
  for (const sample of allWords) {
    assert.ok(sample.sentence.toLowerCase().includes(sample.word.toLowerCase()), `${sample.id} sentence contains word`);
    assert.ok(headwords.has(sample.word.toLowerCase()), `${sample.word} must exist in offline lexicon`);
  }
  const normPapers = new Set(allWords.filter((s) => s.word === "normalization").map((s) => s.paper));
  assert.ok(normPapers.size >= 2, "normalization must span at least two distinct papers");
});

test("consumer settings wire autostart, update checker, folder picker, and progressive AI disclosure", () => {
  const page = read("pages/SettingsPage.tsx");
  assert.match(page, /api\.getAutostart\(\)/);
  assert.match(page, /api\.setAutostart\(!autostart\)/);
  assert.match(page, /api\.checkForUpdates\(\)/);
  assert.match(page, /api\.pickDirectory\(\)/);
  assert.match(page, /api\.openExternalUrl\(url\)/);
  assert.match(page, /ai-disclosure-toggle/);
  assert.match(page, /troubleshoot-disclosure/);
  assert.match(read("App.tsx"), /total === 0 \|\| \(needsPermission && !platform\.accessibility_granted\)/);
});
