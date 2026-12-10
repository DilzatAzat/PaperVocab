import { useState } from "react";
import { ArrowRight, BookOpenCheck, Check, Sparkles } from "lucide-react";
import { api, tauriAvailable } from "../api";
import { useI18n } from "../i18n";
import { SANDBOX_EXCERPTS, SANDBOX_EXTRA_WORD, type SandboxWord } from "../sandbox-samples";

type Props = {
  shortcutLabel: string;
  onCaptured: () => Promise<void>;
  onGoReview: () => void;
  onError: (message: string) => void;
};

export function TrySandbox({ shortcutLabel, onCaptured, onGoReview, onError }: Props) {
  const { t, locale } = useI18n();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);

  const tryWord = async (sample: SandboxWord) => {
    if (busyId) return;
    if (!tauriAvailable) {
      onError(t("library.manualNeedsDesktop"));
      return;
    }
    setBusyId(sample.id);
    try {
      await api.addManual(sample.word, sample.sentence, sample.paper);
      setSavedIds((current) => (current.includes(sample.id) ? current : [...current, sample.id]));
      await onCaptured();
    } catch (error) {
      onError(String(error));
    } finally {
      setBusyId(null);
    }
  };

  const renderChip = (sample: SandboxWord) => {
    const saved = savedIds.includes(sample.id);
    const busy = busyId === sample.id;
    return <button
      type="button"
      className={`sandbox-word ${saved ? "is-saved" : ""}`}
      disabled={Boolean(busyId)}
      title={locale === "zh" ? sample.hintZh : sample.hintEn}
      onClick={() => void tryWord(sample)}>
      {saved && <Check size={12} />}
      <span>{busy ? "…" : sample.word}</span>
    </button>;
  };

  return <section className="sandbox-card" aria-label={t("sandbox.title")}>
    <header className="sandbox-head">
      <div className="sandbox-badge"><Sparkles size={14} />{t("sandbox.badge")}</div>
      <h2>{t("sandbox.title")}</h2>
      <p>{t("sandbox.subtitle", { shortcut: shortcutLabel })}</p>
    </header>

    <div className="sandbox-excerpts">
      {SANDBOX_EXCERPTS.map((excerpt, idx) => <article key={excerpt.word.id} className="sandbox-excerpt">
        <div className="sandbox-paper">{excerpt.paper} · {excerpt.year}</div>
        <p className="sandbox-sentence">
          “{excerpt.before}
          {renderChip(excerpt.word)}
          {excerpt.after}
          {idx === 2 && <>
            {renderChip(SANDBOX_EXTRA_WORD)}
            {" training overhead.”"}
          </>}
          {idx !== 2 && "”"}
        </p>
      </article>)}
    </div>

    <footer className="sandbox-foot">
      <span>{t("sandbox.tip")}</span>
      {savedIds.length > 0 && <button type="button" className="primary-button" onClick={onGoReview}>
        <BookOpenCheck size={15} />{t("sandbox.goReview")}<ArrowRight size={14} />
      </button>}
    </footer>
  </section>;
}
