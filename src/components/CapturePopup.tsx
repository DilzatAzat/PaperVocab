import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { BookOpen, Check, Copy, EyeOff, RotateCcw, Volume2, X } from "lucide-react";
import { api, tauriAvailable, type CaptureEvent, type PlatformOs } from "../api";
import { acceptCaptureEvent } from "../capture-filter";
import { encounterHistory, meaningLayer } from "../encounters";
import { useTauriEvent } from "../hooks";
import { useI18n } from "../i18n";
import { popupHeaderOrder } from "../popup-layout";
import { speak, speechAvailable } from "../speech";
import { BrandMark } from "./BrandMark";
import { EncounterHistoryCard, Sentence } from "./EncounterHistory";

export function CapturePopup({ os }: { os: PlatformOs }) {
  const { t } = useI18n();
  const [capture, setCapture] = useState<CaptureEvent | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!tauriAvailable) return;
    let cancelled = false;
    api.latestCapture()
      .then((snapshot) => { if (!cancelled && snapshot) setCapture((current) => (acceptCaptureEvent(current, snapshot) ? snapshot : current)); })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useTauriEvent<CaptureEvent>("capture-status", (payload) => {
    setCapture((current) => {
      if (!acceptCaptureEvent(current, payload)) return current;
      if (current && payload.capture_id !== current.capture_id) setCopied(false);
      // Keep the word text if a later event for the same capture omits it.
      return { ...payload, original: payload.original ?? (payload.capture_id === current?.capture_id ? current?.original : undefined) };
    });
  });

  const dismiss = useCallback(() => {
    if (!tauriAvailable) return;
    void api.dismissCapturePopup().catch(() => void getCurrentWindow().hide());
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") { event.preventDefault(); dismiss(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss]);

  useEffect(() => () => window.clearTimeout(copiedTimer.current), []);

  // A new capture or a new word starts at the top; otherwise the previous scroll position
  // would crop the headword of the word that just arrived.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [capture?.capture_id, capture?.word?.id]);

  const onDismissMouseDown = (event: MouseEvent<HTMLButtonElement>) => {
    // The popup is non-activating on macOS; act on mousedown so the first click always counts.
    if (event.button !== 0) return;
    event.stopPropagation();
    event.preventDefault();
    dismiss();
  };

  const drag = (event: MouseEvent<HTMLDivElement>) => {
    if (!tauriAvailable || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    void api.startCaptureDrag().catch(() => void getCurrentWindow().startDragging());
  };

  const word = capture?.word;
  const wordId = word?.id ?? capture?.word_id;
  const original = word?.original ?? capture?.original ?? "";
  const source = [capture?.source_app, capture?.source_title].filter(Boolean).join(" · ");
  const layer = meaningLayer(capture);
  const history = encounterHistory(capture);
  const meaning = word?.meaning_zh || "";
  // Any resolved sense is worth copying, whether it came from the lexicon or the model.
  const copyable = "meaning" in layer ? layer.meaning : layer.kind === "llm" ? meaning : "";
  const sentence = capture?.source_sentence || word?.latest_sentence || "";

  const run = async (action: () => Promise<unknown>) => {
    if (busy || !tauriAvailable) return;
    setBusy(true);
    try { await action(); } catch (error) { setCapture((current) => (current ? { ...current, status: "failed", message: String(error) } : current)); } finally { setBusy(false); }
  };

  const copyMeaning = async () => {
    const text = [original, word?.part_of_speech, copyable, word?.explanation_zh].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard write can be refused; leave the button unchanged */ }
  };

  const retry = () => void run(async () => {
    if (wordId === undefined) return;
    setCapture((current) => (current ? { ...current, status: "loading", message: undefined } : current));
    await api.retry(wordId);
  });

  const closeLabel = t("popup.close");
  const headerParts = {
    // Both variants act on mousedown, so the first click on the non-activating macOS panel counts.
    close: os === "macos"
      ? <button key="close" type="button" className="popup-close-mac" aria-label={closeLabel} title={`${closeLabel} (Esc)`} onMouseDown={onDismissMouseDown} onClick={dismiss}>
          <span className="mac-close-dot" aria-hidden="true"><X size={8} strokeWidth={3} /></span>
        </button>
      : <button key="close" type="button" className="popup-close-icon" aria-label={closeLabel} title={`${closeLabel} (Esc)`} onMouseDown={onDismissMouseDown} onClick={dismiss}><X size={15} /></button>,
    brand: <div key="brand" className="popup-brand"><BrandMark small /><span>PaperVocab</span></div>,
    source: source ? <span key="source" className="popup-source" title={source}>{source}</span> : null,
  };

  return <div className="popup-shell" data-platform={os}>
    <div className="popup-top" onMouseDown={drag}>
      {popupHeaderOrder(os).map((part) => headerParts[part])}
    </div>

    <div className="popup-body" ref={bodyRef}>
      {!capture ? <div className="popup-loading">{t("popup.waiting")}</div> : <>
        <div className="popup-headline">
          <div className="popup-word">{original}</div>
          {original && speechAvailable() && <button type="button" className="popup-icon-button" title={t("popup.speak")} aria-label={t("popup.speak")} onClick={() => speak(original)}><Volume2 size={16} /></button>}
        </div>

        {(layer.kind === "llm" || layer.kind === "dictionary-first" || layer.kind === "dictionary-only") &&
          <span className={`source-badge ${layer.kind === "llm" ? "is-llm" : "is-dictionary"}`}>
            {layer.kind === "llm" ? t("popup.source.llm") : t("popup.source.dictionary")}
          </span>}

        {layer.kind === "loading" && <div className="popup-loading"><span className="spinner" />{t("popup.loading")}</div>}

        {layer.kind === "dictionary-first" && <div className="popup-result is-offline">
          {layer.pos && <div className="popup-pos">{layer.pos}</div>}
          <strong>{layer.meaning}</strong>
          <div className="popup-loading popup-async"><span className="spinner" />{t("popup.contextLoading")}</div>
        </div>}

        {layer.kind === "dictionary-only" && <div className="popup-result is-offline">
          {layer.pos && <div className="popup-pos">{layer.pos}</div>}
          <strong>{layer.meaning}</strong>
          <p className="popup-hint">{t("popup.dictionaryHint")}</p>
        </div>}

        {layer.kind === "dictionary-fallback" && <div className="popup-result is-offline">
          {layer.pos && <div className="popup-pos">{layer.pos}</div>}
          <strong>{layer.meaning}</strong>
          <button type="button" className="link-button" disabled={busy} onClick={retry}><RotateCcw size={13} />{t("popup.retry")}</button>
        </div>}

        {layer.kind === "llm" && <div className="popup-result">
          {word?.part_of_speech && <div className="popup-pos">{word.part_of_speech}</div>}
          <strong>{meaning || t("popup.noMeaning")}</strong>
          {word?.explanation_zh && <p>{word.explanation_zh}</p>}
          {sentence && <div className="example"><span>{t("library.sentence")}</span><Sentence sentence={sentence} word={original} /></div>}
          {word?.example_en && <div className="example"><span>{t("popup.example")}</span>{word.example_en}</div>}
          {layer.dictionaryReference && <p className="dictionary-reference">{t("popup.baseSense")}：{layer.dictionaryReference}</p>}
        </div>}

        {layer.kind === "failed" && <div className="popup-fail">
          <strong>{wordId ? t("popup.failTranslate") : t("popup.failCapture")}</strong>
          <span>{capture.message || word?.translation_message || t("popup.failFallback")}</span>
          {wordId !== undefined && <button type="button" className="popup-retry" disabled={busy} onClick={retry}><RotateCcw size={13} />{t("popup.retry")}</button>}
        </div>}

        {history && <EncounterHistoryCard history={history} word={original} />}
      </>}
    </div>

    <div className="popup-actions">
      {copyable && <button type="button" onClick={() => void copyMeaning()}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? t("popup.copied") : t("popup.copy")}</button>}
      {wordId !== undefined && word?.encounter_count === 1 && <button type="button" disabled={busy} title={t("popup.ignoreHint")} onClick={() => void run(async () => { await api.deleteWord(wordId); await api.dismissCapturePopup(); })}><EyeOff size={14} />{t("popup.ignore")}</button>}
      {wordId !== undefined && <button type="button" className="is-primary" onClick={() => void run(() => api.openMainWindow(wordId))}><BookOpen size={14} />{t("popup.open")}</button>}
      <span className="popup-esc">{t("popup.escHint")}</span>
    </div>
  </div>;
}
