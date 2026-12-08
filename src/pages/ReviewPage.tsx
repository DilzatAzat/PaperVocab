import { useEffect, useMemo, useState } from "react";
import { Check, FileText, Quote, Volume2 } from "lucide-react";
import type { ReviewRating, Word } from "../api";
import { canCloze, formatInterval, maskWordInSentence } from "../encounters";
import { useLatest } from "../hooks";
import { useI18n } from "../i18n";
import { initialReviewFront, reviewKeyAction, type ReviewFront } from "../review-keys";
import { speak, speechAvailable } from "../speech";

type Props = { words: Word[]; onReview: (id: number, rating: ReviewRating) => Promise<void>; onError: (message: string) => void };

/** The four FSRS grades, in key order, with the interval field each one previews. */
const RATINGS: { rating: ReviewRating; key: string; label: "review.again" | "review.hard" | "review.good" | "review.easy"; interval: keyof NonNullable<Word["review_intervals"]> | null; primary?: boolean }[] = [
  { rating: "again", key: "1", label: "review.again", interval: "again_minutes" },
  { rating: "hard", key: "2", label: "review.hard", interval: "hard_minutes" },
  { rating: "good", key: "3", label: "review.good", interval: "good_minutes", primary: true },
  { rating: "easy", key: "4", label: "review.easy", interval: "easy_minutes" },
];

export function ReviewPage({ words, onReview, onError }: Props) {
  const { t, locale } = useI18n();
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [front, setFront] = useState<ReviewFront>("word");
  // The due list is re-fetched after every rating, so the next card is always the first one.
  const word = words[0];

  const cloze = useMemo(() => canCloze(word?.latest_sentence, word?.original ?? ""), [word?.latest_sentence, word?.original]);

  useEffect(() => {
    setShown(false);
    // Each card opens on its own best front: the paper sentence when it has one.
    setFront(initialReviewFront(word?.latest_sentence, cloze));
  }, [word?.id, word?.latest_sentence, cloze]);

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

  const sentence = word.latest_sentence?.trim() || "";
  const intervals = word.review_intervals;
  const paper = word.latest_source_title?.trim() || "";

  return <section className="review-panel">
    <div className="review-progress">{t("review.progress", { current: 1, total: words.length })}</div>

    {cloze && <div className="review-front-switch" role="radiogroup" aria-label={t("review.frontLabel")}>
      <button type="button" role="radio" aria-checked={front === "cloze"} className={front === "cloze" ? "is-active" : ""} onClick={() => setFront("cloze")}><Quote size={12} />{t("review.frontCloze")}</button>
      <button type="button" role="radio" aria-checked={front === "word"} className={front === "word" ? "is-active" : ""} onClick={() => setFront("word")}><FileText size={12} />{t("review.frontWord")}</button>
    </div>}

    <div className="review-card">
      {front === "cloze" && cloze
        ? <div className="review-cloze">
            <p className="review-sentence">
              {maskWordInSentence(sentence, word.original).map((segment, index) =>
                segment.match
                  ? shown
                    ? <mark key={index}>{segment.text}</mark>
                    : <span className="cloze-blank" key={index} aria-label={t("review.blankLabel")}>[ ______ ]</span>
                  : <span key={index}>{segment.text}</span>)}
            </p>
            {(paper || word.latest_source_page) && <div className="review-source">
              {paper && <cite>{paper}</cite>}
              {word.latest_source_page ? <span className="page-badge">{t("paper.page", { page: word.latest_source_page })}</span> : null}
            </div>}
          </div>
        : <div className="review-headline">
            <div className="review-word">{word.original}</div>
            {speechAvailable() && <button type="button" className="icon-button speak-button" aria-label={t("popup.speak")} title={t("popup.speak")} onClick={() => speak(word.original)}><Volume2 size={18} /></button>}
          </div>}

      {shown && <div className="review-answer">{word.translation_status === "stale"
        ? <><span>{t("review.staleTitle")}</span><strong>{t("review.staleBody")}</strong><p>{t("review.staleHint")}</p></>
        : <><span>{word.part_of_speech}</span><strong>{word.meaning_zh || t("library.noMeaning")}</strong>{word.explanation_zh && <p>{word.explanation_zh}</p>}</>}
        </div>}

      {!shown && <button type="button" className="primary-button reveal" onClick={() => setShown(true)}>{t("review.reveal")}</button>}
    </div>

    {shown && <div className="rating-row rating-row-4">
      {RATINGS.map((item) => <button key={item.rating} type="button" disabled={busy} className={item.primary ? "primary-button" : undefined} onClick={() => void rate(item.rating)}>
        <kbd>{item.key}</kbd>
        <span className="rating-label">{t(item.label)}</span>
        {intervals && item.interval && <small className="rating-interval">{formatInterval(intervals[item.interval], locale)}</small>}
      </button>)}
    </div>}
    <p className="review-hint">{shown ? t("review.hintRate") : t("review.hintReveal")}</p>
  </section>;
}
