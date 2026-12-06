import { useEffect, useState, type MouseEvent } from "react";
import { getCurrentWindow, type Window } from "@tauri-apps/api/window";
import { Copy, Languages, Minus, Monitor, Moon, Square, Sun, X } from "lucide-react";
import { tauriAvailable, type PlatformOs } from "../api";
import { useI18n, type MessageKey } from "../i18n";
import type { ThemeMode } from "../preferences";
import { BrandMark } from "./BrandMark";

const THEME_ORDER: ThemeMode[] = ["system", "light", "dark"];
const THEME_LABEL: Record<ThemeMode, MessageKey> = { system: "theme.system", light: "theme.light", dark: "theme.dark" };

type Props = { os: PlatformOs; theme: ThemeMode; onThemeChange: (mode: ThemeMode) => void };

export function WindowTitlebar({ os, theme, onThemeChange }: Props) {
  const { t, locale, setLocale } = useI18n();
  const appWindow: Window | null = tauriAvailable ? getCurrentWindow() : null;
  const isMac = os === "macos";

  const beginDrag = (event: MouseEvent<HTMLDivElement>) => {
    if (!appWindow || event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
    // macOS: a double click on the title area zooms the window, like a native title bar.
    if (isMac && event.detail === 2) { void appWindow.toggleMaximize(); return; }
    void appWindow.startDragging();
  };

  const nextTheme = THEME_ORDER[(THEME_ORDER.indexOf(theme) + 1) % THEME_ORDER.length];
  const ThemeIcon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;

  const tools = <div className="titlebar-tools">
    <button type="button" title={t("titlebar.theme", { mode: t(THEME_LABEL[theme]) })} aria-label={t("titlebar.theme", { mode: t(THEME_LABEL[theme]) })} onClick={() => onThemeChange(nextTheme)}><ThemeIcon size={14} /></button>
    <button type="button" className="titlebar-lang" title={t("titlebar.language")} aria-label={t("titlebar.language")} onClick={() => setLocale(locale === "zh" ? "en" : "zh")}><Languages size={14} /><span>{locale === "zh" ? "EN" : "中"}</span></button>
  </div>;

  return <div className={`window-titlebar ${isMac ? "is-mac" : "is-windows"}`} onMouseDown={beginDrag}>
    {isMac ? <div className="traffic-light-space" aria-hidden="true" /> : null}
    <div className="window-title"><BrandMark small /><span>PaperVocab</span></div>
    <div className="titlebar-right">
      {tools}
      {!isMac && appWindow && <WindowsControls appWindow={appWindow} />}
    </div>
  </div>;
}

function WindowsControls({ appWindow }: { appWindow: Window }) {
  const { t } = useI18n();
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let unlisten: (() => void) | undefined;
    let cancelled = false;
    const sync = () => { void appWindow.isMaximized().then((value) => { if (!cancelled) setMaximized(value); }).catch(() => undefined); };
    sync();
    void appWindow.onResized(sync).then((fn) => { if (cancelled) fn(); else unlisten = fn; }).catch(() => undefined);
    return () => { cancelled = true; unlisten?.(); };
  }, [appWindow]);

  const toggleMaximize = async () => {
    await appWindow.toggleMaximize();
    setMaximized(await appWindow.isMaximized());
  };

  return <div className="window-controls">
    <button type="button" title={t("titlebar.minimize")} aria-label={t("titlebar.minimize")} onClick={() => void appWindow.minimize()}><Minus size={15} /></button>
    <button type="button" title={maximized ? t("titlebar.restore") : t("titlebar.maximize")} aria-label={maximized ? t("titlebar.restore") : t("titlebar.maximize")} onClick={() => void toggleMaximize()}>{maximized ? <Copy size={14} /> : <Square size={14} />}</button>
    <button type="button" className="window-close" title={t("titlebar.close")} aria-label={t("titlebar.close")} onClick={() => void appWindow.close()}><X size={15} /></button>
  </div>;
}
