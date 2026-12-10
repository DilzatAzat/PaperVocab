import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { BookMarked, CircleAlert, Languages, LibraryBig, Settings2, X } from "lucide-react";
import { api, defaultSettings, previewPlatform, tauriAvailable, type CaptureEvent, type FocusWordEvent, type Page, type PlatformInfo, type ReviewRating, type Settings, type Word } from "./api";
import { BrandMark } from "./components/BrandMark";
import { CapturePopup } from "./components/CapturePopup";
import { OnboardingBanner } from "./components/OnboardingBanner";
import { WindowTitlebar } from "./components/WindowTitlebar";
import { useTauriEvent } from "./hooks";
import { I18nContext, translate, useI18n, type MessageKey } from "./i18n";
import { LibraryPage } from "./pages/LibraryPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SettingsPage } from "./pages/SettingsPage";
import { useLocalePreference, useThemePreference } from "./preferences";
import { formatShortcut } from "./shortcut";

const isPopup = tauriAvailable && getCurrentWindow().label === "capture";
const FOCUS_HIGHLIGHT_MS = 2400;

if (typeof document !== "undefined") document.documentElement.dataset.window = isPopup ? "popup" : "main";

const PAGE_TITLE: Record<Page, MessageKey> = { library: "nav.library", review: "nav.review", settings: "nav.settings" };
const PAGE_EYEBROW: Record<Page, MessageKey> = { library: "topbar.eyebrow.library", review: "topbar.eyebrow.review", settings: "topbar.eyebrow.settings" };

export function App() {
  const [locale, setLocale] = useLocalePreference();
  const [theme, setTheme] = useThemePreference();
  const [platform, setPlatform] = useState<PlatformInfo>(previewPlatform);

  useEffect(() => {
    if (!tauriAvailable) return;
    void api.platformInfo().then(setPlatform).catch(() => undefined);
  }, []);

  useEffect(() => { document.documentElement.dataset.platform = platform.os; }, [platform.os]);

  const i18n = useMemo(() => ({ locale, setLocale, t: (key: MessageKey, values?: Record<string, string | number>) => translate(locale, key, values) }), [locale, setLocale]);

  return <I18nContext.Provider value={i18n}>
    {isPopup ? <CapturePopup os={platform.os} /> : <MainWindow platform={platform} onPlatformChanged={setPlatform} theme={theme} onThemeChange={setTheme} />}
  </I18nContext.Provider>;
}

type MainProps = { platform: PlatformInfo; onPlatformChanged: (platform: PlatformInfo) => void; theme: ReturnType<typeof useThemePreference>[0]; onThemeChange: ReturnType<typeof useThemePreference>[1] };

function MainWindow({ platform, onPlatformChanged, theme, onThemeChange }: MainProps) {
  const { t } = useI18n();
  const [page, setPage] = useState<Page>("library");
  const [words, setWords] = useState<Word[]>([]);
  const [reviews, setReviews] = useState<Word[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState("");
  const [focusWordId, setFocusWordId] = useState<number | null>(null);
  const focusTimer = useRef<number | undefined>(undefined);
  const requestSeq = useRef(0);
  const filters = useRef({ query, date });
  filters.current = { query, date };

  /** Reads the current filters through a ref, so it is safe to call from listeners registered once. */
  const reload = useCallback(async () => {
    if (!tauriAvailable) { setSettings((current) => current || defaultSettings); return; }
    const seq = ++requestSeq.current;
    const { query: search, date: day } = filters.current;
    try {
      const [nextWords, nextReviews, stats] = await Promise.all([api.words(search, day || undefined), api.dueReviews(), api.libraryStats()]);
      // A slower, older request must not overwrite results for newer filters.
      if (seq !== requestSeq.current) return;
      setWords(nextWords);
      setReviews(nextReviews);
      setTotal(stats.total_words);
      setError("");
    } catch (e) {
      if (seq === requestSeq.current) setError(String(e));
    }
  }, []);

  useEffect(() => { void reload(); }, [reload, query, date, page]);

  useEffect(() => {
    if (!tauriAvailable) { setSettings(defaultSettings); return; }
    void api.settings().then(setSettings).catch((e) => setError(String(e)));
  }, []);

  useEffect(() => () => window.clearTimeout(focusTimer.current), []);

  // Rust positions and shows the popup itself. The main window only refreshes its data.
  useTauriEvent<CaptureEvent>("capture-status", (payload) => {
    if (payload.status === "saved" || payload.status === "translated" || payload.status === "failed") void reload();
  });

  useTauriEvent<FocusWordEvent>("focus-word", (payload) => {
    if (typeof payload?.word_id !== "number") return;
    setPage("library");
    setQuery("");
    setDate("");
    setFocusWordId(payload.word_id);
    window.clearTimeout(focusTimer.current);
    focusTimer.current = window.setTimeout(() => setFocusWordId(null), FOCUS_HIGHLIGHT_MS);
  });

  const shortcutLabel = formatShortcut(settings?.shortcut || platform.default_shortcut, platform.os);
  const needsPermission = platform.accessibility_required;
  const showOnboarding = Boolean(settings) && (total === 0 || (needsPermission && !platform.accessibility_granted));

  const onReview = async (id: number, rating: ReviewRating) => { await api.review(id, rating); await reload(); };

  return <div className={`app-shell platform-${platform.os}`}>
    <WindowTitlebar os={platform.os} theme={theme} onThemeChange={onThemeChange} />
    <aside className="sidebar">
      <div className="brand"><BrandMark /><span>PaperVocab</span></div>
      <div className="sidebar-caption">{t("app.tagline")}</div>
      <nav>
        <NavButton active={page === "library"} onClick={() => setPage("library")} label={t("nav.library")} count={total} icon={<LibraryBig />} />
        <NavButton active={page === "review"} onClick={() => setPage("review")} label={t("nav.review")} count={reviews.length} icon={<BookMarked />} />
      </nav>
      <div className="sidebar-spacer" />
      <NavButton active={page === "settings"} onClick={() => setPage("settings")} label={t("nav.settings")} icon={<Settings2 />} />
      <div className="shortcut-hint">{t("sidebar.shortcut")}<br /><kbd>{shortcutLabel}</kbd></div>
    </aside>
    <main className="main-content">
      <header className="topbar">
        <div><div className="eyebrow">{t(PAGE_EYEBROW[page])}</div><h1>{t(PAGE_TITLE[page])}</h1></div>
        <div className="topbar-meta">
          <div className="local-status"><span className="status-pulse" />{t("topbar.local")}</div>
          <span className="language-chip" title={t("topbar.targetLanguage", { language: settings?.target_language || "中文" })}><Languages size={14} />{settings?.target_language || "中文"}</span>
        </div>
      </header>
      {error && <div className="error-banner" role="alert"><CircleAlert size={16} /><span>{error}</span><button type="button" className="icon-button" aria-label={t("common.dismiss")} onClick={() => setError("")}><X size={14} /></button></div>}
      {page === "library" && showOnboarding && <OnboardingBanner
        lexiconCount={platform.lexicon_count}
        needsPermission={needsPermission}
        permissionGranted={platform.accessibility_granted}
        hasWords={total > 0}
        shortcutLabel={shortcutLabel}
        onOpenSettings={() => setPage("settings")} />}
      {page === "settings"
        ? <SettingsPage settings={settings} platform={platform} theme={theme} onThemeChange={onThemeChange} onPlatformChanged={onPlatformChanged} onSaved={setSettings} onDataChanged={reload} />
        : page === "review"
          ? <ReviewPage words={reviews} onReview={onReview} onError={setError} />
          : <LibraryPage words={words} total={total} query={query} date={date} shortcutLabel={shortcutLabel} focusWordId={focusWordId} onQueryChange={setQuery} onDateChange={setDate} onChanged={reload} onGoReview={() => setPage("review")} onError={setError} />}
    </main>
  </div>;
}

function NavButton({ active, onClick, label, count, icon }: { active: boolean; onClick: () => void; label: string; count?: number; icon: ReactNode }) {
  return <button type="button" className={`nav-button ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} onClick={onClick}>
    <span className="nav-icon">{icon}</span><span>{label}</span>{count !== undefined && <span className="nav-count">{count}</span>}
  </button>;
}
