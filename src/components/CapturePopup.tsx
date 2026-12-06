import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { BookOpen, Check, Copy, EyeOff, RotateCcw, Volume2, X } from "lucide-react";
import { api, tauriAvailable, type CaptureEvent, type PlatformOs } from "../api";
import { acceptCaptureEvent } from "../capture-filter";
import { useTauriEvent } from "../hooks";
import { useI18n } from "../i18n";
import { speak, speechAvailable } from "../speech";
import { BrandMark } from "./BrandMark";

export function CapturePopup({ os }: { os: PlatformOs }) {
  const { t } = useI18n();
  const [capture, setCapture] = useState<CaptureEvent | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const copiedTimer = useRef<number | undefined>(undefined);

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
  const loading = capture?.status === "saved" || capture?.status === "loading";
  const translated = capture?.status === "translated";
  const failed = capture?.status === "failed";
  const meaning = word?.meaning_zh || "";
  const source = [capture?.source_app, capture?.source_title].filter(Boolean).join(" · ");

  const run = async (action: () => Promise<unknown>) => {
    if (busy || !tauriAvailable) return;
    setBusy(true);
    try { await action(); } catch (error) { setCapture((current) => (current ? { ...current, status: "failed", message: String(error) } : current)); } finally { setBusy(false); }
  };

  const copyMeaning = async () => {
    const text = [original, word?.part_of_speech, meaning, word?.explanation_zh].filter(Boolean).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard write can be refused; leave the button unchanged */ }
  };

  return <div className="popup-shell" data-platform={os}>
    <div className="popup-top" onMouseDown={drag}>
      <div className="popup-brand"><BrandMark small /><span>PaperVocab</span></div>
      {source && <span className="popup-source" title={source}>{source}</span>}
      <button type="button" className="popup-close-icon" aria-label={t("popup.close")} title={`${t("popup.close")} (Esc)`} onMouseDown={onDismissMouseDown} onClick={dismiss}><X size={15} /></button>
    </div>

    <div className="popup-body">
      {!capture ? <div className="popup-loading">{t("popup.waiting")}</div> : <>
        <div className="popup-headline">
          <div className="popup-word">{original}</div>
          {original && speechAvailable() && <button type="button" className="popup-icon-button" title={t("popup.speak")} aria-label={t("popup.speak")} onClick={() => speak(original)}><Volume2 size={16} /></button>}
        </div>
        {loading && <div className="popup-loading"><span className="spinner" />{t("popup.loading")}</div>}
        {failed && <div className="popup-fail">
          <strong>{wordId ? t("popup.failTranslate") : t("popup.failCapture")}</strong>
          <span>{capture.message || word?.translation_message || t("popup.failFallback")}</span>
          {wordId !== undefined && <button type="button" className="popup-retry" disabled={busy} onClick={() => void run(async () => { setCapture((current) => (current ? { ...current, status: "loading", message: undefined } : current)); await api.retry(wordId); })}><RotateCcw size={13} />{t("popup.retry")}</button>}
        </div>}
        {translated && <div className="popup-result">
          {word?.part_of_speech && <div className="popup-pos">{word.part_of_speech}</div>}
          <strong>{meaning || t("popup.noMeaning")}</strong>
          {word?.explanation_zh && <p>{word.explanation_zh}</p>}
          {word?.example_en && <div className="example"><span>{t("popup.example")}</span>{word.example_en}</div>}
        </div>}
      </>}
    </div>

    <div className="popup-actions">
      {translated && <button type="button" onClick={() => void copyMeaning()}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? t("popup.copied") : t("popup.copy")}</button>}
      {wordId !== undefined && word?.encounter_count === 1 && <button type="button" disabled={busy} title={t("popup.ignoreHint")} onClick={() => void run(async () => { await api.deleteWord(wordId); await api.dismissCapturePopup(); })}><EyeOff size={14} />{t("popup.ignore")}</button>}
      {wordId !== undefined && <button type="button" className="is-primary" onClick={() => void run(() => api.openMainWindow(wordId))}><BookOpen size={14} />{t("popup.open")}</button>}
      <span className="popup-esc">{t("popup.escHint")}</span>
    </div>
  </div>;
}
