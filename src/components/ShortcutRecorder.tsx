import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Keyboard, RotateCcw } from "lucide-react";
import type { PlatformOs } from "../api";
import { useI18n } from "../i18n";
import { formatModifiers, formatShortcut, recordShortcut, type Modifier } from "../shortcut";

type Props = { value: string; defaultValue: string; os: PlatformOs; onChange: (value: string) => void };

export function ShortcutRecorder({ value, defaultValue, os, onChange }: Props) {
  const { t } = useI18n();
  const button = useRef<HTMLButtonElement>(null);
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState<Modifier[]>([]);
  const [problem, setProblem] = useState("");
  const meta = os === "macos" ? "⌘" : "Win";

  useEffect(() => { if (recording) button.current?.focus(); }, [recording]);

  const stop = () => { setRecording(false); setPending([]); };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!recording) return;
    event.preventDefault();
    event.stopPropagation();
    const result = recordShortcut(event);
    if (result.kind === "pending") { setPending(result.modifiers); setProblem(""); return; }
    if (result.kind === "cancel") { stop(); setProblem(""); return; }
    if (result.kind === "error") {
      setProblem(result.reason === "modifier" ? t("recorder.needModifier", { meta }) : t("recorder.unsupported"));
      return;
    }
    onChange(result.value);
    setProblem("");
    stop();
  };

  const onKeyUp = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (!recording) return;
    event.preventDefault();
    const remaining = recordShortcut({ ...event, key: "Shift", code: "ShiftLeft" });
    if (remaining.kind === "pending") setPending(remaining.modifiers);
  };

  const preview = pending.length ? formatModifiers(pending, os).join(os === "macos" ? "" : " + ") + (os === "macos" ? "" : " + ") + "…" : t("recorder.recording");

  return <div className="shortcut-recorder">
    <div className="shortcut-row">
      <button ref={button} type="button" className={`shortcut-capture ${recording ? "is-recording" : ""}`} aria-live="polite"
        onClick={() => { setProblem(""); setRecording((current) => !current); }}
        onKeyDown={onKeyDown} onKeyUp={onKeyUp} onBlur={stop}>
        <Keyboard size={15} />
        {recording ? <span className="shortcut-preview">{preview}</span> : <kbd className="shortcut-kbd">{formatShortcut(value, os)}</kbd>}
        {!recording && <span className="shortcut-action">{t("recorder.idle")}</span>}
      </button>
      {value !== defaultValue && <button type="button" className="ghost-button" onClick={() => { onChange(defaultValue); setProblem(""); }}><RotateCcw size={13} />{t("recorder.reset")}</button>}
    </div>
    <span className={`field-hint ${problem ? "is-error" : ""}`} role={problem ? "alert" : undefined}>{problem || t("recorder.hint", { meta })}</span>
  </div>;
}
