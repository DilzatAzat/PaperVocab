import { invoke } from "@tauri-apps/api/core";
import type { ApiProtocol, ApiTestResult, CaptureEvent, Encounter, LibraryStats, ObsidianSyncResult, PlatformInfo, PlatformOs, Review, Settings, UpdateCheckResult, Word } from "./types";

export type {
  ApiProtocol,
  ApiTestResult,
  CaptureEvent,
  Encounter,
  FocusWordEvent,
  LibraryStats,
  ObsidianSyncResult,
  Page,
  PlatformInfo,
  PlatformOs,
  Review,
  ReviewIntervals,
  ReviewRating,
  Settings,
  TranslationStatus,
  UpdateCheckResult,
  Word,
} from "./types";

export const tauriAvailable = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Synchronous best guess so the first paint already uses the right title bar. */
export function guessOs(): PlatformOs {
  if (typeof navigator === "undefined") return "windows";
  return /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent) ? "macos" : "windows";
}

const guessedOs = guessOs();

export const previewPlatform: PlatformInfo = guessedOs === "macos"
  ? { os: "macos", app_version: "0.4.0", lexicon_count: 6372, default_shortcut: "CTRL+SHIFT+L", copy_shortcut: "⌘C", credential_store: "macOS 钥匙串（Keychain）", accessibility_required: true, accessibility_granted: true }
  : { os: "windows", app_version: "0.4.0", lexicon_count: 6372, default_shortcut: "CTRL+SHIFT+L", copy_shortcut: "Ctrl+C", credential_store: "Windows 凭据管理器", accessibility_required: false, accessibility_granted: true };

export const defaultSettings: Settings = {
  api_protocol: "openai",
  api_base_url: "https://api.openai.com/v1",
  model: "gpt-4o-mini",
  target_language: "中文",
  shortcut: previewPlatform.default_shortcut,
  has_api_key: false,
  shortcut_error: null,
};

export const api = {
  words: (search?: string, date?: string) => invoke<Word[]>("list_words", { search: search || null, date: date || null }),
  encounters: (date?: string) => invoke<Encounter[]>("list_encounters", { date: date || null }),
  dueReviews: (date?: string) => invoke<Word[]>("list_due_reviews", { date: date || null }),
  libraryStats: () => invoke<LibraryStats>("get_library_stats"),
  addManual: (original: string, sentence: string, sourceTitle?: string) =>
    invoke<Word>("add_manual_word", { original, sentence: sentence || null, sourceTitle: sourceTitle || null }),
  deleteWord: (id: number) => invoke<void>("delete_word", { id }),
  undoDelete: (id: number) => invoke<void>("undo_delete", { id }),
  review: (wordId: number, rating: string) => invoke<Review>("save_review", { wordId, rating }),
  settings: () => invoke<Settings>("get_settings"),
  platformInfo: () => invoke<PlatformInfo>("get_platform_info"),
  requestCapturePermission: () => invoke<PlatformInfo>("request_capture_permission"),
  openCapturePermissionSettings: () => invoke<void>("open_capture_permission_settings"),
  /** Kept for compatibility. The main window must not call this on capture events; Rust shows the popup. */
  showCaptureWindow: () => invoke<void>("show_capture_window"),
  saveSettings: (baseUrl: string, model: string, targetLanguage: string, apiKey: string, shortcut: string, apiProtocol: ApiProtocol) =>
    invoke<Settings>("save_settings", { baseUrl, model, targetLanguage, apiKeyValue: apiKey || null, shortcut, apiProtocol }),
  testApiConnection: (baseUrl: string, model: string, apiKey: string | undefined, apiProtocol: ApiProtocol) =>
    invoke<ApiTestResult>("test_api_connection", { baseUrl, model, apiKeyValue: apiKey || null, apiProtocol }),
  retry: (wordId: number) => invoke<void>("retry_translation", { wordId }),
  dismissCapturePopup: () => invoke<void>("dismiss_capture_popup"),
  /** Native drag of the popup window; falls back to the webview drag if the command is unavailable. */
  startCaptureDrag: () => invoke<void>("start_capture_drag"),
  latestCapture: () => invoke<CaptureEvent | null>("get_latest_capture"),
  openMainWindow: (wordId?: number) => invoke<void>("open_main_window", { wordId: wordId ?? null }),
  exportJson: () => invoke<string>("export_json"),
  importJson: (data: string) => invoke<void>("import_json", { data }),
  /** Full encounter timeline for one word, loaded on demand when a library row expands. */
  wordEncounters: (wordId: number) => invoke<Encounter[]>("list_word_encounters", { wordId }),
  exportMarkdown: () => invoke<string>("export_markdown"),
  /** Returns the .apkg as a byte array; the caller wraps it in a Uint8Array before download. */
  exportAnkiApkg: () => invoke<number[]>("export_anki_apkg"),
  /** Reveals the paper an encounter came from, at its page when the reader supports it. */
  openEncounterSource: (sourcePath: string, sourcePage?: number | null) =>
    invoke<void>("open_encounter_source", { sourcePath, sourcePage: sourcePage ?? null }),
  syncObsidianVault: (vaultDir: string) => invoke<ObsidianSyncResult>("sync_obsidian_vault", { vaultDir }),
  pickDirectory: () => invoke<string | null>("pick_directory"),
  openExternalUrl: (url: string) => invoke<void>("open_external_url", { url }),
  getAutostart: () => invoke<boolean>("get_autostart"),
  setAutostart: (enabled: boolean) => invoke<boolean>("set_autostart", { enabled }),
  checkForUpdates: () => invoke<UpdateCheckResult>("check_for_updates"),
};
