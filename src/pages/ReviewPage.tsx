import { useEffect, useState } from "react";
import { Check, Volume2 } from "lucide-react";
import type { ReviewRating, Word } from "../api";
import { useLatest } from "../hooks";
import { useI18n } from "../i18n";
import { reviewKeyAction } from "../review-keys";
import { speak, speechAvailable } from "../speech";

type Props = { words: Word[]; onReview: (id: number, rating: ReviewRating) => Promise<void>; onError: (message: string) => void };

export function ReviewPage({ words, onReview, onError }: Props) {
  const { t } = useI18n();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  // The due list is re-fetched after every rating, so the next card is always the first one.
  const word = words[0];

  useEffect(() => { setShown(false); }, [word?.id]);

  const rate = async (rating: ReviewRating) => {
    if (busy || !word) return;
    setBusy(true);
    try { await onReview(word.id, rating); setShown(false); }
    catch (error) { onError(t("review.failed", { error: String(error) })); }
    finally { setBusy(false); }
  };

  const state = useLatest({ shown, busy, rate, hasWord: Boolean(word) });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const current = state.current;
      if (!current.hasWord || current.busy) return;
      const action = reviewKeyAction(event.key, current.shown, event.metaKey || event.ctrlKey || event.altKey);
      if (!action) return;
      // Stop Space from scrolling and Enter from also clicking a focused button.
      event.preventDefault();
      if (action.type === "reveal") setShown(true);
      else void current.rate(action.rating);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [state]);

  if (!word) {
    return <div className="empty-state review-empty">
      <div className="empty-icon"><Check size={30} /></div>
      <h2>{t("review.emptyTitle")}</h2>
      <p>{t("review.emptyBody")}</p>
    </div>;
  }

  return <section className="review-panel">
    <div className="review-progress">{t("review.progress", { current: 1, total: words.length })}</div>
    <div className="review-card">
      <div className="review-headline">
        <div className="review-word">{word.original}</div>
        {speechAvailable() && <button type="button" className="icon-button speak-button" aria-label={t("popup.speak")} title={t("popup.speak")} onClick={() => speak(word.original)}><Volume2 size={18} /></button>}
      </div>
      {shown
        ? <div className="review-answer">{word.translation_status === "stale"
            ? <><span>{t("review.staleTitle")}</span><strong>{t("review.staleBody")}</strong><p>{t("review.staleHint")}</p></>
            : <><span>{word.part_of_speech}</span><strong>{word.meaning_zh || t("library.noMeaning")}</strong>{word.explanation_zh && <p>{word.explanation_zh}</p>}</>}
          </div>
        : <button type="button" className="primary-button reveal" onClick={() => setShown(true)}>{t("review.reveal")}</button>}
    </div>
    {shown && <div className="rating-row">
      <button type="button" disabled={busy} onClick={() => void rate("unknown")}><kbd>1</kbd>{t("review.unknown")}</button>
      <button type="button" disabled={busy} onClick={() => void rate("familiar")}><kbd>2</kbd>{t("review.familiar")}</button>
      <button type="button" disabled={busy} className="primary-button" onClick={() => void rate("known")}><kbd>3</kbd>{t("review.known")}</button>
    </div>}
    <p className="review-hint">{shown ? t("review.hintRate") : t("review.hintReveal")}</p>
  </section>;
}
