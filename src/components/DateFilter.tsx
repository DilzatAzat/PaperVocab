import { useEffect, useRef, useState } from "react";
import { CalendarDays } from "lucide-react";
import { isCalendarDate, openNativeDatePicker } from "../date-picker";
import { useI18n } from "../i18n";

export function DateFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const { t } = useI18n();
  const input = useRef<HTMLInputElement>(null);
  const fallbackInput = useRef<HTMLInputElement>(null);
  const pickerButton = useRef<HTMLButtonElement>(null);
  const [fallback, setFallback] = useState(false);
  const [draft, setDraft] = useState(value);
  const [validation, setValidation] = useState("");
  const [year, month, day] = value.split("-");
  const display = value ? t("date.value", { year, month, day }) : t("date.empty");

  useEffect(() => { if (fallback) fallbackInput.current?.focus(); }, [fallback]);

  const closeFallback = () => { setFallback(false); pickerButton.current?.focus(); };
  const openPicker = () => {
    if (openNativeDatePicker(input.current)) return;
    setDraft(value);
    setValidation("");
    setFallback(true);
  };
  const applyDate = () => {
    if (draft && !isCalendarDate(draft)) { setValidation(t("date.invalid")); return; }
    onChange(draft);
    closeFallback();
  };

  return <div className="date-filter">
    <span>{t("date.label")}</span>
    <div className="date-control">
      <button ref={pickerButton} className={`date-picker-button ${value ? "" : "is-empty"}`} type="button" aria-label={value ? t("date.change", { date: display }) : t("date.pick")} aria-expanded={fallback} onClick={openPicker}>
        <span>{display}</span><CalendarDays size={15} />
      </button>
      {/* Keep the native calendar anchored to the control without exposing its locale-dependent placeholder. */}
      <input ref={input} type="date" value={value} tabIndex={-1} aria-label={t("date.inputLabel")} onChange={(event) => onChange(event.target.value)} />
      {fallback && <div className="date-fallback" role="dialog" aria-label={t("date.pick")} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); closeFallback(); } }}>
        <label>{t("date.fallbackLabel")}
          <input ref={fallbackInput} type="text" inputMode="numeric" value={draft} placeholder="2026-10-01" aria-invalid={Boolean(validation)}
            onChange={(event) => { setDraft(event.target.value); setValidation(""); }}
            onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); applyDate(); } }} />
        </label>
        {validation && <span className="date-validation" role="alert">{validation}</span>}
        <div><button type="button" onClick={closeFallback}>{t("date.cancel")}</button><button type="button" onClick={applyDate}>{t("date.apply")}</button></div>
      </div>}
    </div>
  </div>;
}
