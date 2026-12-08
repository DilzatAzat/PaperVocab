// Pure helpers for the encounter-history card, the by-paper grouping and the two-layer
// meaning state. No runtime imports, so Node tests can load this file directly.

import type { Locale } from "./messages";
import type { CaptureEvent, Encounter, Word } from "./types";

/** How many past encounters the popup shows; more than this stops being glanceable. */
export const MAX_POPUP_ENCOUNTERS = 3;

export type Segment = { text: string; match: boolean };

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Splits a sentence around every case-insensitive occurrence of `word`, so the caller can
 * emphasize the matches. Returns a single unmatched segment when there is nothing to mark,
 * so rendering code never has to special-case the miss.
 */
export function highlightSegments(sentence: string, word: string): Segment[] {
  const needle = word.trim();
  if (!sentence) return [];
  if (!needle) return [{ text: sentence, match: false }];

  const segments: Segment[] = [];
  const pattern = new RegExp(escapeRegExp(needle), "gi");
  let last = 0;
  for (let found = pattern.exec(sentence); found; found = pattern.exec(sentence)) {
    if (found.index > last) segments.push({ text: sentence.slice(last, found.index), match: false });
    segments.push({ text: found[0], match: true });
    last = found.index + found[0].length;
    // A zero-length match would loop forever; `needle` is non-empty, but stay defensive.
    if (found[0].length === 0) break;
  }
  if (last < sentence.length) segments.push({ text: sentence.slice(last), match: false });
  return segments.length ? segments : [{ text: sentence, match: false }];
}

/**
 * Splits a sentence so the caller can render the target word as a blank. Matches the word
 * case-insensitively, together with the common inflections a paper would use (plural,
 * past tense, gerund, comparative), and only on whole-word boundaries so "power" never
 * blanks out part of "powerful". Returns segments rather than HTML, so the renderer stays
 * free of `dangerouslySetInnerHTML`.
 */
export function maskWordInSentence(sentence: string, word: string): Segment[] {
  const needle = word.trim();
  if (!sentence) return [];
  if (!needle) return [{ text: sentence, match: false }];

  const stem = escapeRegExp(needle);
  // `(?:e?s|e?d|ing|ies|ied|er|est)?` covers run/runs/ran-style regular endings only;
  // irregular forms simply stay unmasked rather than mangling the sentence.
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${stem}(?:e?s|e?d|ing|ies|ied|er|est)?(?![\\p{L}\\p{N}])`, "giu");
  const segments: Segment[] = [];
  let last = 0;
  for (let found = pattern.exec(sentence); found; found = pattern.exec(sentence)) {
    if (found[0].length === 0) break;
    if (found.index > last) segments.push({ text: sentence.slice(last, found.index), match: false });
    segments.push({ text: found[0], match: true });
    last = found.index + found[0].length;
  }
  if (last < sentence.length) segments.push({ text: sentence.slice(last), match: false });
  return segments.length ? segments : [{ text: sentence, match: false }];
}

/** True when the sentence actually contains the word, so cloze mode has something to hide. */
export function canCloze(sentence: string | null | undefined, word: string): boolean {
  return Boolean(sentence?.trim()) && maskWordInSentence(sentence as string, word).some((segment) => segment.match);
}

const MINUTES_IN = { day: 1440, month: 43_200 };

/**
 * Renders a backend interval in minutes as a short, natural label. Rounds to the nearest
 * whole unit, so a button reads "4d" rather than "3.8 days".
 */
export function formatInterval(minutes: number, locale: Locale): string {
  const zh = locale === "zh";
  if (!Number.isFinite(minutes) || minutes <= 0) return zh ? "现在" : "now";
  if (minutes < 60) return zh ? `${Math.round(minutes)} 分钟` : `${Math.round(minutes)}m`;
  if (minutes < MINUTES_IN.day) {
    const hours = Math.round(minutes / 60);
    return zh ? `${hours} 小时` : `${hours}h`;
  }
  if (minutes < MINUTES_IN.month) {
    const days = Math.round(minutes / MINUTES_IN.day);
    return zh ? `${days} 天` : `${days}d`;
  }
  const months = Math.round(minutes / MINUTES_IN.month);
  if (months < 12) return zh ? `${months} 个月` : `${months}mo`;
  const years = Math.round(months / 12);
  return zh ? `${years} 年` : `${years}y`;
}

/** An encounter earns a row only when it carries context: a sentence or a source title. */
export function hasContext(encounter: Encounter): boolean {
  return Boolean(encounter.source_sentence?.trim() || encounter.source_title?.trim());
}

/** Newest-first encounters worth showing, capped. Encounters without any context are dropped. */
export function visibleEncounters(recent: Encounter[] | null | undefined, limit = MAX_POPUP_ENCOUNTERS): Encounter[] {
  if (!recent?.length) return [];
  return recent.filter(hasContext).slice(0, limit);
}

export type EncounterHistory = {
  /** Total times this word was met, including the current capture. */
  count: number;
  /** Distinct papers, or 0 when the backend could not attribute any source. */
  sources: number;
  rows: Encounter[];
};

/**
 * Decides whether the popup shows the encounter-history block, and with what.
 * Returns null when there is nothing worth showing — the caller then renders nothing at all,
 * rather than an empty block or a "no context found" message.
 */
export function encounterHistory(capture: CaptureEvent | null | undefined): EncounterHistory | null {
  if (!capture) return null;
  const word = capture.word;
  const count = word?.encounter_count ?? 0;
  const rows = visibleEncounters(capture.recent_encounters);
  // A repeat visit is interesting on its own; a first visit needs real context to be worth a block.
  if (count < 2 && !rows.length) return null;
  const sources = capture.distinct_sources ?? word?.distinct_sources ?? 0;
  return { count, sources: sources > 0 ? sources : 0, rows };
}

export type MeaningLayer =
  /** Nothing yet, and no offline hit to show meanwhile. */
  | { kind: "loading" }
  /** Offline sense is already on screen while the contextual sense is still being fetched. */
  | { kind: "dictionary-first"; pos: string | null; meaning: string }
  /** No key configured, or no model result: the offline sense is the final answer, not an error. */
  | { kind: "dictionary-only"; pos: string | null; meaning: string }
  /** Model result, optionally with the plain lexicon sense as a reference line. */
  | { kind: "llm"; dictionaryReference: string | null }
  /** The model failed, but the offline sense survives, so show it with a gentle retry. */
  | { kind: "dictionary-fallback"; pos: string | null; meaning: string }
  /** Nothing to show; the caller renders the failure state. */
  | { kind: "failed" };

function offline(word: Word | undefined): { pos: string | null; meaning: string } | null {
  const meaning = word?.dictionary_meaning?.trim();
  if (!meaning) return null;
  return { pos: word?.dictionary_pos?.trim() || null, meaning };
}

/**
 * Picks which of the two meaning layers to render, from the capture status alone.
 * Deliberately does not look at whether an API key exists: a dictionary-sourced result is
 * a successful answer either way, and must never be dressed up as a failure.
 */
export function meaningLayer(capture: CaptureEvent | null | undefined): MeaningLayer {
  if (!capture) return { kind: "loading" };
  const word = capture.word;
  const fallback = offline(word);

  if (capture.status === "saved" || capture.status === "loading") {
    return fallback ? { kind: "dictionary-first", ...fallback } : { kind: "loading" };
  }

  if (capture.status === "failed") {
    return fallback ? { kind: "dictionary-fallback", ...fallback } : { kind: "failed" };
  }

  if (word?.translation_source === "dictionary") {
    const meaning = word.meaning_zh?.trim() || fallback?.meaning;
    if (meaning) return { kind: "dictionary-only", pos: word.part_of_speech?.trim() || fallback?.pos || null, meaning };
    return fallback ? { kind: "dictionary-only", ...fallback } : { kind: "failed" };
  }

  // Show the plain lexicon sense next to the contextual one only when they actually differ.
  const current = word?.meaning_zh?.trim();
  const reference = fallback && fallback.meaning !== current ? fallback.meaning : null;
  return { kind: "llm", dictionaryReference: reference };
}

export type WordGroup = { key: string; title: string | null; words: Word[] };

/** Sentinel key for words the backend could not attribute to a paper. */
export const UNFILED = "\u0000unfiled";

/**
 * Groups words by the paper they were last met in, preserving the incoming order within each
 * group and ordering groups by first appearance. Unattributed words collect into one last group
 * with a null title, which the caller labels in the active language.
 */
export function groupBySource(words: Word[]): WordGroup[] {
  const groups = new Map<string, WordGroup>();
  for (const word of words) {
    const title = word.latest_source_title?.trim();
    const key = title || UNFILED;
    const existing = groups.get(key);
    if (existing) existing.words.push(word);
    else groups.set(key, { key, title: title || null, words: [word] });
  }
  const ordered = [...groups.values()];
  // "Unfiled" is a catch-all, so it reads better last regardless of when it first appeared.
  return [...ordered.filter((group) => group.key !== UNFILED), ...ordered.filter((group) => group.key === UNFILED)];
}

function stamp(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
}

export function glossaryFileName(now = new Date()): string {
  return `papervocab-glossary-${stamp(now)}.md`;
}

export function ankiFileName(now = new Date()): string {
  return `papervocab-anki-${stamp(now)}.apkg`;
}
