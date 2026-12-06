import { useEffect, useRef, useState } from "react";
import { ChevronRight, LibraryBig, RotateCcw, Search, Sparkles, Trash2, Undo2, Volume2, X } from "lucide-react";
import { api, tauriAvailable, type Word } from "../api";
import { DateFilter } from "../components/DateFilter";
import { formatTime, useI18n } from "../i18n";
import { speak, speechAvailable } from "../speech";

/** A pending translation older than this gets a retry link (the backend can lose a request on crash or sleep). */
const PENDING_RETRY_MS = 45_000;
const UNDO_MS = 5_000;

type Props = {
  words: Word[];
  total: number;
  query: string;
  date: string;
  shortcutLabel: string;
  focusWordId: number | null;
  onQueryChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onChanged: () => Promise<void>;
  onError: (message: string) => void;
};

export function LibraryPage({ words, total, query, date, shortcutLabel, focusWordId, onQueryChange, onDateChange, onChanged, onError }: Props) {
  const { t } = useI18n();
  const [manual, setManual] = useState("");
  const [sentence, setSentence] = useState("");
  const [undo, setUndo] = useState<{ id: number; word: string } | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  const [now, setNow] = useState(() => Date.now());

  // Re-evaluate stale "pending" rows periodically so the retry link appears without user action.
  useEffect(() => {
    if (!words.some((word) => word.translation_status === "pending")) return;
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, [words]);

  useEffect(() => () => window.clearTimeout(undoTimer.current), []);

  useEffect(() => {
    if (focusWordId === null) return;
    const row = document.getElementById(`word-${focusWordId}`);
    row?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focusWordId, words]);

  const addManual = async () => {
    const original = manual.trim();
    if (!original) return;
    if (!tauriAvailable) { onError(t("library.manualNeedsDesktop")); return; }
    try {
      await api.addManual(original, sentence.trim());
      setManual("");
      setSentence("");
      await onChanged();
    } catch (error) { onError(String(error)); }
  };

  const remove = async (word: Word) => {
    try {
      await api.deleteWord(word.id);
      window.clearTimeout(undoTimer.current);
      setUndo({ id: word.id, word: word.original });
      undoTimer.current = window.setTimeout(() => setUndo(null), UNDO_MS);
      await onChanged();
    } catch (error) { onError(String(error)); }
  };

  const restore = async () => {
    if (!undo) return;
    const target = undo;
    window.clearTimeout(undoTimer.current);
    setUndo(null);
    try { await api.undoDelete(target.id); await onChanged(); }
    catch (error) { onError(t("library.undoFailed", { error: String(error) })); }
  };

  const retry = async (id: number) => {
    try { await api.retry(id); await onChanged(); } catch (error) { onError(String(error)); }
  };

  const filtered = Boolean(query || date);

  return <>
    <section className="capture-strip">
      <div className="capture-intro">
        <div className="capture-icon"><Sparkles size={17} /></div>
        <div><strong>{t("library.quickTitle")}</strong><span>{t("library.quickHint", { shortcut: shortcutLabel })}</span></div>
      </div>
      <div className="manual-entry">
        <input value={manual} onChange={(event) => setManual(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void addManual(); }} placeholder={t("library.manualPlaceholder")} aria-label={t("library.manualPlaceholder")} />
        <input value={sentence} onChange={(event) => setSentence(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter" && !event.nativeEvent.isComposing) void addManual(); }} placeholder={t("library.sentencePlaceholder")} aria-label={t("library.sentencePlaceholder")} />
        <button type="button" onClick={() => void addManual()}>{t("library.add")}</button>
      </div>
    </section>

    <section className="summary-strip">
      <div><span className="summary-label">{t("library.filtered")}</span><strong>{words.length}</strong></div>
      <div><span className="summary-label">{t("library.total")}</span><strong>{total}</strong></div>
      <span className="summary-note">{t("library.note")}</span>
    </section>

    <section className="library-toolbar">
      <div className="search-box"><Search size={16} /><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder={t("library.search")} aria-label={t("library.search")} /></div>
      <div className="filter-actions">
        <DateFilter value={date} onChange={onDateChange} />
        {date && <button type="button" className="clear-filter" onClick={() => onDateChange("")}><X size={14} />{t("library.clear")}</button>}
      </div>
    </section>

    <section className="word-list">
      <div className="list-head"><span>{t("library.col.word")}</span><span>{t("library.col.meaning")}</span><span>{t("library.col.seen")}</span><span>{t("library.col.actions")}</span></div>
      {words.length === 0
        ? <div className="empty-state">
            <div className="empty-icon"><LibraryBig size={30} /></div>
            <h2>{filtered ? t("library.emptyFilteredTitle") : t("library.emptyTitle")}</h2>
            <p>{filtered ? t("library.emptyFilteredBody") : t("library.emptyBody")}</p>
          </div>
        : words.map((word) => <WordRow key={word.id} word={word} now={now} focused={word.id === focusWordId} onDelete={remove} onRetry={retry} />)}
    </section>

    {undo && <div className="toast" role="status">
      <span>{t("library.deleted", { word: undo.word })}</span>
      <button type="button" onClick={() => void restore()}><Undo2 size={14} />{t("library.undo")}</button>
    </div>}
  </>;
}

function pendingTooLong(word: Word, now: number): boolean {
  const seen = Date.parse(/[zZ]|[+-]\d{2}:?\d{2}$/.test(word.last_seen_at) ? word.last_seen_at : `${word.last_seen_at}Z`);
  return Number.isFinite(seen) && now - seen > PENDING_RETRY_MS;
}

function WordRow({ word, now, focused, onDelete, onRetry }: { word: Word; now: number; focused: boolean; onDelete: (word: Word) => Promise<void>; onRetry: (id: number) => Promise<void> }) {
  const { t, locale } = useI18n();

  let meaning;
  if (word.translation_status === "pending") {
    meaning = pendingTooLong(word, now)
      ? <button type="button" className="link-button" onClick={() => void onRetry(word.id)}>{t("library.retryPending")} <RotateCcw size={13} /></button>
      : <span className="muted">{t("library.translating")}</span>;
  } else if (word.translation_status === "stale") {
    meaning = <button type="button" className="link-button" onClick={() => void onRetry(word.id)}>{t("library.stale")} <ChevronRight size={13} /></button>;
  } else if (word.translation_status === "failed") {
    meaning = <button type="button" className="link-button" onClick={() => void onRetry(word.id)}>{word.translation_message || t("library.failed")} <RotateCcw size={13} /></button>;
  } else {
    meaning = <><strong>{word.meaning_zh || t("library.noMeaning")}</strong>{word.explanation_zh && <span>{word.explanation_zh}</span>}</>;
  }

  return <article id={`word-${word.id}`} className={`word-row ${focused ? "is-focused" : ""}`}>
    <div>
      <div className="word-headline">
        <span className="word-original">{word.original}</span>
        {speechAvailable() && <button type="button" className="icon-button speak-button" title={t("library.speak", { word: word.original })} aria-label={t("library.speak", { word: word.original })} onClick={() => speak(word.original)}><Volume2 size={14} /></button>}
      </div>
      <div className="word-meta">{word.part_of_speech || t("library.pendingPos")} · {t("library.encounters", { count: word.encounter_count })}</div>
    </div>
    <div className="meaning">{meaning}</div>
    <time dateTime={word.last_seen_at}>{formatTime(word.last_seen_at, locale)}</time>
    <button type="button" className="icon-button danger" title={t("library.delete", { word: word.original })} aria-label={t("library.delete", { word: word.original })} onClick={() => void onDelete(word)}><Trash2 size={16} /></button>
  </article>;
}
