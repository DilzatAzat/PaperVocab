export type TranslationStatus = "pending" | "translated" | "failed" | "stale";

export type Word = {
  id: number;
  original: string;
  normalized_key: string;
  part_of_speech: string | null;
  meaning_zh: string | null;
  explanation_zh: string | null;
  example_en: string | null;
  translation_language: string;
  translation_generation: number;
  translation_status: TranslationStatus;
  first_seen_at: string;
  last_seen_at: string;
  encounter_count: number;
  /** Backend-supplied reason for a failed translation; absent when there is nothing to explain. */
  translation_message?: string | null;
  /** Which layer produced `meaning_zh`: the bundled academic lexicon, or the configured model. */
  translation_source?: "dictionary" | "llm" | null;
  /** Offline lexicon hit, kept alongside the LLM result so the popup never shows a blank state. */
  dictionary_pos?: string | null;
  dictionary_meaning?: string | null;
  /** Denormalized newest encounter, so the library can group and preview without a second query. */
  latest_source_app?: string | null;
  latest_source_title?: string | null;
  latest_sentence?: string | null;
  /** How many distinct papers this word was met in; 0 or absent when unknown. */
  distinct_sources?: number;
};

export type Encounter = {
  id: number;
  word_id: number;
  original: string;
  seen_at: string;
  source_sentence: string | null;
  source_app?: string | null;
  source_title?: string | null;
  /** Per-encounter contextual sense, which can differ from the word's current meaning. */
  context_meaning?: string | null;
  capture_method?: string | null;
};
export type Review = { id: number; word_id: number; rating: string; reviewed_at: string; due_at: string };
export type ReviewRating = "unknown" | "familiar" | "known";

/** Wire protocol the backend uses to reach the configured service. */
export type ApiProtocol = "openai" | "anthropic" | "gemini";

export type Settings = {
  api_protocol: ApiProtocol;
  api_base_url: string;
  model: string;
  target_language: string;
  shortcut: string;
  has_api_key: boolean;
  shortcut_error: string | null;
};

export type PlatformOs = "windows" | "macos";

export type PlatformInfo = {
  os: PlatformOs;
  default_shortcut: string;
  copy_shortcut: string;
  credential_store: string;
  accessibility_required: boolean;
  accessibility_granted: boolean;
};

export type LibraryStats = { total_words: number; due_reviews: number };

export type ApiTestResult = { ok: boolean; latency_ms: number; sample_meaning: string | null; message: string };

export type CaptureEvent = {
  capture_id?: number;
  word_id?: number;
  original?: string;
  status: "saved" | "loading" | "translated" | "failed";
  message?: string;
  word?: Word;
  source_app?: string | null;
  source_title?: string | null;
  /** Sentence around the selection, when the platform could read it. Often absent — treat as a bonus. */
  source_sentence?: string | null;
  /** Earlier encounters of the same word, newest first, for the encounter-history card. */
  recent_encounters?: Encounter[];
  distinct_sources?: number;
};

export type FocusWordEvent = { word_id: number };

export type Page = "library" | "review" | "settings";
