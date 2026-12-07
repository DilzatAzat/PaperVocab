import { useState } from "react";
import { ChevronDown, ChevronUp, CircleCheck, Circle } from "lucide-react";
import { useI18n, type MessageKey } from "../i18n";
import { readOnboardingCollapsed, writeOnboardingCollapsed } from "../preferences";

type Step = { key: string; title: MessageKey; body: MessageKey; done: boolean; values?: Record<string, string> };

type Props = {
  hasApiKey: boolean;
  needsPermission: boolean;
  permissionGranted: boolean;
  hasWords: boolean;
  shortcutLabel: string;
  onOpenSettings: () => void;
};

/** Shown only while setup is incomplete; the parent decides visibility. */
export function OnboardingBanner({ hasApiKey, needsPermission, permissionGranted, hasWords, shortcutLabel, onOpenSettings }: Props) {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(readOnboardingCollapsed);

  const steps: Step[] = [
    // The bundled lexicon answers without any setup, so this step starts done and reads as a fact.
    { key: "offline", title: "onboarding.offline", body: "onboarding.offlineBody", done: true },
    ...(needsPermission ? [{ key: "permission", title: "onboarding.permission" as MessageKey, body: "onboarding.permissionBody" as MessageKey, done: permissionGranted }] : []),
    { key: "first", title: "onboarding.first", body: "onboarding.firstBody", done: hasWords, values: { shortcut: shortcutLabel } },
    // Optional, and last: a key upgrades the sense, it is no longer a prerequisite.
    { key: "api", title: "onboarding.api", body: "onboarding.apiOptionalBody", done: hasApiKey },
  ];
  const doneCount = steps.filter((step) => step.done).length;

  const toggle = () => { const next = !collapsed; setCollapsed(next); writeOnboardingCollapsed(next); };

  return <section className={`onboarding ${collapsed ? "is-collapsed" : ""}`} aria-label={t("onboarding.title")}>
    <header>
      <strong>{t("onboarding.title")}</strong>
      <span className="onboarding-progress">{doneCount} / {steps.length}</span>
      <button type="button" className="ghost-button" aria-expanded={!collapsed} onClick={toggle}>{collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}{collapsed ? t("onboarding.expand") : t("onboarding.collapse")}</button>
    </header>
    {!collapsed && <ol>
      {steps.map((step, index) => <li key={step.key} className={step.done ? "is-done" : ""}>
        <span className="onboarding-check" aria-hidden="true">{step.done ? <CircleCheck size={18} /> : <Circle size={18} />}</span>
        <div>
          <strong>{index + 1}. {t(step.title)}</strong>
          <p>{t(step.body, step.values)}</p>
        </div>
        {step.done
          ? <span className="onboarding-done">{t("onboarding.done")}</span>
          : step.key !== "first" && <button type="button" className="ghost-button" onClick={onOpenSettings}>{t("onboarding.go")}</button>}
      </li>)}
    </ol>}
  </section>;
}
