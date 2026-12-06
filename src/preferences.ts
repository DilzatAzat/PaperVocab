import { useCallback, useEffect, useState } from "react";
import { detectLocale, type Locale } from "./i18n";

export type ThemeMode = "system" | "light" | "dark";

const THEME_KEY = "papervocab.theme";
const LOCALE_KEY = "papervocab.locale";
const ONBOARDING_KEY = "papervocab.onboarding.collapsed";

function read(key: string): string | null {
  try { return window.localStorage.getItem(key); } catch { return null; }
}

function write(key: string, value: string) {
  try { window.localStorage.setItem(key, value); } catch { /* storage can be blocked; the preference just won't persist */ }
}

export function initialTheme(): ThemeMode {
  const stored = read(THEME_KEY);
  return stored === "light" || stored === "dark" || stored === "system" ? stored : "system";
}

export function initialLocale(): Locale {
  const stored = read(LOCALE_KEY);
  if (stored === "zh" || stored === "en") return stored;
  return detectLocale(typeof navigator === "undefined" ? undefined : navigator.languages ?? [navigator.language]);
}

export function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", mode);
}

/** Both windows share one origin, so a `storage` event keeps the popup in sync with the main window. */
export function useThemePreference(): [ThemeMode, (mode: ThemeMode) => void] {
  const [mode, setMode] = useState<ThemeMode>(initialTheme);
  useEffect(() => { applyTheme(mode); }, [mode]);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === THEME_KEY) setMode(initialTheme()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const update = useCallback((next: ThemeMode) => { write(THEME_KEY, next); setMode(next); }, []);
  return [mode, update];
}

export function useLocalePreference(): [Locale, (locale: Locale) => void] {
  const [locale, setLocale] = useState<Locale>(initialLocale);
  useEffect(() => { document.documentElement.lang = locale === "zh" ? "zh-CN" : "en"; }, [locale]);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => { if (event.key === LOCALE_KEY) setLocale(initialLocale()); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  const update = useCallback((next: Locale) => { write(LOCALE_KEY, next); setLocale(next); }, []);
  return [locale, update];
}

export function readOnboardingCollapsed(): boolean {
  return read(ONBOARDING_KEY) === "1";
}

export function writeOnboardingCollapsed(collapsed: boolean) {
  write(ONBOARDING_KEY, collapsed ? "1" : "0");
}
