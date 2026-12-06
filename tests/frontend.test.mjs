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

test("provider presets are OpenAI-compatible base URLs and match loosely", () => {
  for (const preset of presets.providerPresets) {
    assert.match(preset.baseUrl, /^https?:\/\/[^/]+.*\/v1$/, preset.id);
    assert.ok(preset.model, preset.id);
  }
  assert.equal(presets.matchPreset("https://api.deepseek.com/v1/")?.id, "deepseek");
  assert.equal(presets.matchPreset("https://API.OpenAI.com/v1/chat/completions")?.id, "openai");
  assert.equal(presets.matchPreset("http://localhost:11434/v1")?.localNoKey, true);
  assert.equal(presets.matchPreset("https://example.com/v1"), null);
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

test("review shortcuts reveal first, then rate with 1/2/3", () => {
  assert.deepEqual(reviewKeys.reviewKeyAction(" ", false, false), { type: "reveal" });
  assert.deepEqual(reviewKeys.reviewKeyAction("Enter", false, false), { type: "reveal" });
  assert.equal(reviewKeys.reviewKeyAction("1", false, false), null);
  assert.deepEqual(reviewKeys.reviewKeyAction("1", true, false), { type: "rate", rating: "unknown" });
  assert.deepEqual(reviewKeys.reviewKeyAction("2", true, false), { type: "rate", rating: "familiar" });
  assert.deepEqual(reviewKeys.reviewKeyAction("3", true, false), { type: "rate", rating: "known" });
  assert.equal(reviewKeys.reviewKeyAction("3", true, true), null);
  assert.equal(reviewKeys.reviewKeyAction(" ", true, false), null);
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
