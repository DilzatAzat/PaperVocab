import { highlightSegments, type EncounterHistory as History } from "../encounters";
import { useI18n } from "../i18n";

/** Renders a sentence with every occurrence of the word emphasized. */
export function Sentence({ sentence, word }: { sentence: string; word: string }) {
  return <>{highlightSegments(sentence, word).map((segment, index) =>
    segment.match ? <mark key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>)}</>;
}

/**
 * The encounter-history block: how many times this word was met, in how many papers, and the
 * sentences it was met in. Rows without a sentence stay quiet rather than announcing a miss.
 */
export function EncounterHistoryCard({ history, word }: { history: History; word: string }) {
  const { t } = useI18n();
  const title = history.sources > 0
    ? t("popup.historyWithSources", { count: history.count, sources: history.sources })
    : t("popup.historyCountOnly", { count: history.count });

  return <section className="encounter-history" aria-label={title}>
    <div className="encounter-title">{title}</div>
    {history.rows.length > 0 && <ol className="encounter-rows">
      {history.rows.map((encounter) => <li key={encounter.id}>
        {encounter.source_sentence && <q><Sentence sentence={encounter.source_sentence} word={word} /></q>}
        {(encounter.source_title || encounter.source_page) && <div className="encounter-source">
          {encounter.source_title && <cite>{encounter.source_title}</cite>}
          {encounter.source_page ? <span className="page-badge">{t("paper.page", { page: encounter.source_page })}</span> : null}
        </div>}
      </li>)}
    </ol>}
  </section>;
}
