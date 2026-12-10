import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { BookOpenCheck, ChevronDown, CircleAlert, CircleCheck, Download, ExternalLink, FileText, FolderOpen, FolderSync, Layers, Plug, RefreshCw, ShieldCheck, Upload } from "lucide-react";
import { api, tauriAvailable, type ApiProtocol, type ApiTestResult, type PlatformInfo, type Settings, type UpdateCheckResult } from "../api";
import { ShortcutRecorder } from "../components/ShortcutRecorder";
import { ankiFileName, glossaryFileName } from "../encounters";
import { useI18n, type Locale } from "../i18n";
import type { ThemeMode } from "../preferences";
import { apiProtocols, keyHint, matchPreset, normalizeProtocol, providerPresets } from "../presets";

const TARGET_LANGUAGES = ["中文", "English", "Deutsch", "Français", "日本語"];
/** Must match `identifier` in src-tauri/tauri.conf.json, or the reset silently targets nothing. */
const TCC_RESET_COMMAND = "tccutil reset Accessibility com.papervocab.app";
const BASE_URL_EXAMPLE: Record<ApiProtocol, string> = {
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  gemini: "https://generativelanguage.googleapis.com/v1beta",
};

type Props = {
  settings: Settings | null;
  platform: PlatformInfo;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  onPlatformChanged: (platform: PlatformInfo) => void;
  onSaved: (settings: Settings) => void;
  onDataChanged: () => Promise<void>;
};

type Notice = { kind: "ok" | "error"; text: string } | null;

function backupFileName(now = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `papervocab-backup-${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}.json`;
}

/** Hands a blob to the browser as a download, then drops the object URL. */
function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function SettingsPage({ settings, platform, theme, onThemeChange, onPlatformChanged, onSaved, onDataChanged }: Props) {
  const { t, locale, setLocale } = useI18n();
  const [baseUrl, setBaseUrl] = useState(settings?.api_base_url || "https://api.openai.com/v1");
  const [model, setModel] = useState(settings?.model || "gpt-4o-mini");
  const [targetLanguage, setTargetLanguage] = useState(settings?.target_language || "中文");
  const [key, setKey] = useState("");
  const [protocol, setProtocol] = useState<ApiProtocol>(normalizeProtocol(settings?.api_protocol));
  const [shortcut, setShortcut] = useState(settings?.shortcut || platform.default_shortcut);
  const [aiExpanded, setAiExpanded] = useState(Boolean(settings?.has_api_key));
  const [saveNotice, setSaveNotice] = useState<Notice>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<ApiTestResult | null>(null);
  const [testError, setTestError] = useState("");
  const [permissionMessage, setPermissionMessage] = useState("");
  const [permissionBusy, setPermissionBusy] = useState(false);
  const [autostart, setAutostart] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);
  const [autostartNotice, setAutostartNotice] = useState<Notice>(null);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);
  const [updateError, setUpdateError] = useState("");
  const [dataNotice, setDataNotice] = useState<Notice>(null);
  const [vaultDir, setVaultDir] = useState(settings?.obsidian_vault_dir || "");
  const [dataBusy, setDataBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!settings) return;
    setBaseUrl(settings.api_base_url);
    setModel(settings.model);
    setProtocol(normalizeProtocol(settings.api_protocol));
    setVaultDir(settings.obsidian_vault_dir || "");
    setTargetLanguage(settings.target_language);
    setShortcut(settings.shortcut);
    if (settings.has_api_key) setAiExpanded(true);
  }, [settings]);

  useEffect(() => {
    if (!tauriAvailable) return;
    void api.getAutostart().then(setAutostart).catch(() => undefined);
  }, []);

  // Refresh the permission state whenever the person returns from System Settings.
  useEffect(() => {
    if (!tauriAvailable || !platform.accessibility_required) return;
    const refresh = () => { void api.platformInfo().then(onPlatformChanged).catch((error) => setPermissionMessage(String(error))); };
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [platform.accessibility_required, onPlatformChanged]);

  const activePreset = matchPreset(baseUrl, protocol);
  const hint = keyHint(settings, baseUrl, protocol);
  // Only promise "blank keeps the saved key" while the form still points at that same service.
  const keyPlaceholder = hint.kind === "saved" ? t("settings.apiKeySaved") : hint.example;
  const lexiconCount = platform.lexicon_count ?? 6372;
  const appVersion = platform.app_version || "0.4.0";

  const choosePreset = (id: string) => {
    const preset = providerPresets.find((item) => item.id === id);
    setTestResult(null);
    setTestError("");
    if (!preset) return;
    // A preset is one coherent choice: protocol, endpoint and a fast default model together.
    setProtocol(preset.protocol);
    setBaseUrl(preset.baseUrl);
    setModel(preset.model);
  };

  const chooseProtocol = (next: ApiProtocol) => {
    setProtocol(next);
    setTestResult(null);
    setTestError("");
  };

  const save = async () => {
    if (!tauriAvailable) { setSaveNotice({ kind: "error", text: t("settings.saveNeedsDesktop") }); return; }
    try {
      const next = await api.saveSettings(baseUrl.trim(), model.trim(), targetLanguage, key, shortcut, protocol);
      onSaved(next);
      setKey("");
      setSaveNotice(next.shortcut_error ? { kind: "error", text: next.shortcut_error } : { kind: "ok", text: t("settings.saved") });
    } catch (error) { setSaveNotice({ kind: "error", text: String(error) }); }
  };

  const testConnection = async () => {
    setTestResult(null);
    setTestError("");
    if (!tauriAvailable) { setTestError(t("settings.testNeedsDesktop")); return; }
    setTesting(true);
    try { setTestResult(await api.testApiConnection(baseUrl.trim(), model.trim(), key || undefined, protocol)); }
    catch (error) { setTestError(String(error)); }
    finally { setTesting(false); }
  };

  const permissionAction = async (action: "request" | "settings" | "refresh") => {
    if (!tauriAvailable || permissionBusy) return;
    setPermissionBusy(true);
    setPermissionMessage("");
    try {
      if (action === "settings") await api.openCapturePermissionSettings();
      const next = action === "request" ? await api.requestCapturePermission() : await api.platformInfo();
      onPlatformChanged(next);
      setPermissionMessage(next.accessibility_granted ? t("settings.permissionOk") : t("settings.permissionPending"));
    } catch (error) { setPermissionMessage(String(error)); }
    finally { setPermissionBusy(false); }
  };

  const toggleAutostart = async () => {
    if (!tauriAvailable || autostartBusy) return;
    setAutostartBusy(true);
    setAutostartNotice(null);
    try {
      const next = await api.setAutostart(!autostart);
      setAutostart(next);
      setAutostartNotice({ kind: "ok", text: t(next ? "settings.autostartEnabled" : "settings.autostartDisabled") });
    } catch (error) {
      setAutostartNotice({ kind: "error", text: String(error) });
    } finally {
      setAutostartBusy(false);
    }
  };

  const checkUpdates = async () => {
    if (!tauriAvailable || updateChecking) return;
    setUpdateChecking(true);
    setUpdateError("");
    try {
      setUpdateResult(await api.checkForUpdates());
    } catch (error) {
      setUpdateError(String(error));
    } finally {
      setUpdateChecking(false);
    }
  };

  const openRelease = async (url: string) => {
    if (!tauriAvailable) return;
    try { await api.openExternalUrl(url); }
    catch (error) { setUpdateError(String(error)); }
  };

  const pickVaultFolder = async () => {
    if (!tauriAvailable || dataBusy) return;
    setDataNotice(null);
    try {
      const picked = await api.pickDirectory();
      if (picked) setVaultDir(picked);
    } catch (error) {
      setDataNotice({ kind: "error", text: String(error) });
    }
  };

  const exportBackup = async () => {
    if (!tauriAvailable || dataBusy) return;
    setDataBusy(true);
    setDataNotice(null);
    try {
      const json = await api.exportJson();
      const name = backupFileName();
      saveBlob(new Blob([json], { type: "application/json" }), name);
      setDataNotice({ kind: "ok", text: t("settings.exported", { file: name }) });
    } catch (error) { setDataNotice({ kind: "error", text: t("settings.exportFailed", { error: String(error) }) }); }
    finally { setDataBusy(false); }
  };

  const exportMarkdown = async () => {
    if (!tauriAvailable || dataBusy) return;
    setDataBusy(true);
    setDataNotice(null);
    try {
      const markdown = await api.exportMarkdown();
      const name = glossaryFileName();
      saveBlob(new Blob([markdown], { type: "text/markdown" }), name);
      setDataNotice({ kind: "ok", text: t("settings.exportedMarkdown", { file: name }) });
    } catch (error) { setDataNotice({ kind: "error", text: t("settings.exportFailed", { error: String(error) }) }); }
    finally { setDataBusy(false); }
  };

  const syncVault = async () => {
    const dir = vaultDir.trim();
    if (!tauriAvailable || dataBusy || !dir) return;
    setDataBusy(true);
    setDataNotice(null);
    try {
      const result = await api.syncObsidianVault(dir);
      setDataNotice({ kind: "ok", text: t("settings.vaultSynced", { file: result.file_path, words: result.word_count, papers: result.paper_count }) });
    } catch (error) { setDataNotice({ kind: "error", text: t("settings.vaultFailed", { error: String(error) }) }); }
    finally { setDataBusy(false); }
  };

  const exportAnki = async () => {
    if (!tauriAvailable || dataBusy) return;
    setDataBusy(true);
    setDataNotice(null);
    try {
      // The command returns the .apkg as a byte array, which must stay binary-exact.
      const bytes = await api.exportAnkiApkg();
      const name = ankiFileName();
      saveBlob(new Blob([new Uint8Array(bytes)], { type: "application/octet-stream" }), name);
      setDataNotice({ kind: "ok", text: t("settings.exportedAnki", { file: name }) });
    } catch (error) { setDataNotice({ kind: "error", text: t("settings.exportFailed", { error: String(error) }) }); }
    finally { setDataBusy(false); }
  };

  const importBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !tauriAvailable) return;
    setDataBusy(true);
    setDataNotice(null);
    try {
      await api.importJson(await file.text());
      await onDataChanged();
      setDataNotice({ kind: "ok", text: t("settings.imported") });
    } catch (error) { setDataNotice({ kind: "error", text: t("settings.importFailed", { error: String(error) }) }); }
    finally { setDataBusy(false); }
  };

  return <section className="settings-panel">
    <div className="settings-section">
      <div className="settings-intro"><div className="eyebrow">{t("settings.translationEyebrow")}</div><h2>{t("settings.dictionaryTitle")}</h2><p>{t("settings.dictionaryBody")}</p></div>

      <div className="offline-ready-card" role="status">
        <BookOpenCheck size={18} />
        <div>
          <strong>{t("settings.offlineReadyTitle", { count: lexiconCount.toLocaleString() })}</strong>
          <span>{t("settings.offlineReadyBody")}</span>
        </div>
      </div>

      <label className="field">{t("settings.targetLanguage")}<select value={targetLanguage} onChange={(event) => setTargetLanguage(event.target.value)}>{TARGET_LANGUAGES.map((language) => <option key={language} value={language}>{language}</option>)}</select></label>

      <div className="ai-disclosure">
        <button type="button" className="ai-disclosure-toggle" aria-expanded={aiExpanded} onClick={() => setAiExpanded((open) => !open)}>
          <div>
            <strong>{t("settings.aiOptionalTitle")}</strong>
            <span>{settings?.has_api_key ? t("settings.aiStatusReady") : t("settings.aiStatusOptional")}</span>
          </div>
          <ChevronDown size={16} className={aiExpanded ? "is-open" : ""} />
        </button>

        {aiExpanded && <div className="ai-disclosure-body">
          <p className="field-hint">{t("settings.translationBody", { store: t(platform.os === "macos" ? "store.macos" : "store.windows") })}</p>
          <div className="field">
            <span className="field-label">{t("settings.presets")}</span>
            <div className="preset-row" role="radiogroup" aria-label={t("settings.presets")}>
              {providerPresets.map((preset) => <button key={preset.id} type="button" role="radio" aria-checked={activePreset?.id === preset.id} className={`preset-chip ${activePreset?.id === preset.id ? "is-active" : ""}`} onClick={() => choosePreset(preset.id)}>
                {preset.label}
              </button>)}
              <span className={`preset-chip is-static ${activePreset ? "" : "is-active"}`} aria-hidden={Boolean(activePreset)}>{t("settings.presetCustom")}</span>
            </div>
          </div>

          <div className="field">
            <span className="field-label">{t("settings.protocol")}</span>
            <div>
              <div className="segmented" role="radiogroup" aria-label={t("settings.protocol")}>
                {apiProtocols.map((value) => <button key={value} type="button" role="radio" aria-checked={protocol === value} className={protocol === value ? "is-active" : ""} onClick={() => chooseProtocol(value)}>{t(`protocol.${value}`)}</button>)}
              </div>
              <span className="field-hint">{t(`protocol.${protocol}.hint`)}</span>
            </div>
          </div>

          <label className="field">{t("settings.baseUrl")}<input value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setTestResult(null); }} placeholder={BASE_URL_EXAMPLE[protocol]} spellCheck={false} /></label>
          <label className="field">{t("settings.model")}<input value={model} onChange={(event) => { setModel(event.target.value); setTestResult(null); }} placeholder="gpt-4o-mini" spellCheck={false} /></label>
          <label className="field">{t("settings.apiKey")}<div><input type="password" value={key} onChange={(event) => setKey(event.target.value)} placeholder={keyPlaceholder} autoComplete="off" />{hint.kind === "replace" && <span className="field-hint is-warn">{t("settings.apiKeyOtherService")}</span>}</div></label>

          <div className="test-row">
            <button type="button" className="secondary-button" disabled={testing} onClick={() => void testConnection()}><Plug size={14} />{testing ? t("settings.testing") : t("settings.test")}</button>
            {testResult && <div className={`test-result ${testResult.ok ? "is-ok" : "is-error"}`} role="status">
              {testResult.ok ? <CircleCheck size={15} /> : <CircleAlert size={15} />}
              <div>
                <strong>{testResult.ok ? t("settings.testOk", { ms: testResult.latency_ms }) : t("settings.testFailed")}</strong>
                {testResult.ok && testResult.sample_meaning && <span>{t("settings.testSample", { meaning: testResult.sample_meaning })}</span>}
                {(!testResult.ok || !testResult.sample_meaning) && testResult.message && <span>{testResult.message}</span>}
              </div>
            </div>}
            {testError && <div className="test-result is-error" role="alert"><CircleAlert size={15} /><div><strong>{t("settings.testFailed")}</strong><span>{testError}</span></div></div>}
          </div>
        </div>}
      </div>
    </div>

    <div className="settings-section">
      <div className="settings-intro"><div className="eyebrow">{t("settings.captureEyebrow")}</div><h2>{t("settings.captureTitle")}</h2><p>{t("settings.captureBody", { copy: platform.copy_shortcut })}</p></div>
      {platform.accessibility_required && <div className={`permission-panel ${platform.accessibility_granted ? "is-granted" : ""}`}>
        <strong><ShieldCheck size={15} />{t("settings.permissionTitle", { state: platform.accessibility_granted ? t("settings.permissionGranted") : t("settings.permissionDenied") })}</strong>
        <p>{t("settings.permissionBody")}</p>
        {!platform.accessibility_granted && <ol className="permission-steps">
          <li>{t("settings.permissionStep1")}</li>
          <li>{t("settings.permissionStep2")}</li>
          <li>{t("settings.permissionStep3")}</li>
        </ol>}
        <div className="permission-actions">
          {!platform.accessibility_granted && <button type="button" className="secondary-button" disabled={permissionBusy} onClick={() => void permissionAction("request")}>{t("settings.permissionRequest")}</button>}
          <button type="button" className="ghost-button" disabled={permissionBusy} onClick={() => void permissionAction("settings")}>{t("settings.permissionOpen")}</button>
          <button type="button" className="ghost-button" disabled={permissionBusy} onClick={() => void permissionAction("refresh")}>{t("settings.permissionRefresh")}</button>
        </div>
        {permissionMessage && <span className="field-hint">{permissionMessage}</span>}
        {platform.os === "macos" && !platform.accessibility_granted && <details className="troubleshoot-disclosure">
          <summary>{t("settings.permissionTroubleshoot")}</summary>
          <p className="permission-reset">{t("settings.permissionResetHint")} <code>{TCC_RESET_COMMAND}</code></p>
        </details>}
      </div>}
      {settings?.shortcut_error && <div className="error-banner settings-error"><CircleAlert size={16} />{settings.shortcut_error}</div>}
      <div className="field"><span className="field-label">{t("settings.shortcut")}</span><ShortcutRecorder value={shortcut} defaultValue={platform.default_shortcut} os={platform.os} onChange={setShortcut} /></div>
      <div className="settings-actions">
        <button type="button" className="primary-button" onClick={() => void save()}>{t("settings.save")}</button>
        {saveNotice && <span className={`save-message ${saveNotice.kind === "error" ? "is-error" : ""}`} role="status">{saveNotice.text}</span>}
      </div>
    </div>

    <div className="settings-section">
      <div className="settings-intro"><div className="eyebrow">{t("settings.appearanceEyebrow")}</div><h2>{t("settings.generalTitle")}</h2></div>
      <div className="field">
        <span className="field-label">{t("settings.autostart")}</span>
        <div className="toggle-field">
          <button type="button" role="switch" aria-checked={autostart} disabled={!tauriAvailable || autostartBusy} className={`switch-control ${autostart ? "is-on" : ""}`} onClick={() => void toggleAutostart()}>
            <span className="switch-thumb" />
          </button>
          <div>
            <span>{t("settings.autostartHint")}</span>
            {autostartNotice && <span className={`field-hint ${autostartNotice.kind === "error" ? "is-warn" : ""}`}>{autostartNotice.text}</span>}
          </div>
        </div>
      </div>

      <div className="field">
        <span className="field-label">{t("settings.updates")}</span>
        <div className="update-box">
          <div className="update-row">
            <span className="version-pill">PaperVocab v{appVersion}</span>
            <button type="button" className="secondary-button" disabled={!tauriAvailable || updateChecking} onClick={() => void checkUpdates()}>
              <RefreshCw size={14} className={updateChecking ? "is-spinning" : ""} />
              {updateChecking ? t("settings.checkingUpdates") : t("settings.checkUpdates")}
            </button>
          </div>
          {updateResult && <div className={`update-status ${updateResult.has_update ? "has-update" : "is-latest"}`} role="status">
            {updateResult.has_update
              ? <>
                  <div>
                    <strong>{t("settings.updateAvailable", { version: updateResult.latest_version })}</strong>
                    {updateResult.notes_summary && <span>{updateResult.notes_summary}</span>}
                  </div>
                  <button type="button" className="primary-button" onClick={() => void openRelease(updateResult.download_url)}>
                    <ExternalLink size={14} />{t("settings.downloadUpdate")}
                  </button>
                </>
              : <span><CircleCheck size={14} />{t("settings.upToDate", { version: updateResult.current_version })}</span>}
          </div>}
          {updateError && <span className="field-hint is-warn" role="alert">{updateError}</span>}
        </div>
      </div>

      <div className="field"><span className="field-label">{t("settings.theme")}</span>
        <div className="segmented" role="radiogroup" aria-label={t("settings.theme")}>
          {(["system", "light", "dark"] as ThemeMode[]).map((mode) => <button key={mode} type="button" role="radio" aria-checked={theme === mode} className={theme === mode ? "is-active" : ""} onClick={() => onThemeChange(mode)}>{t(`theme.${mode}`)}</button>)}
        </div>
      </div>
      <div className="field"><span className="field-label">{t("settings.uiLanguage")}</span>
        <div className="segmented" role="radiogroup" aria-label={t("settings.uiLanguage")}>
          {([["zh", "简体中文"], ["en", "English"]] as [Locale, string][]).map(([value, label]) => <button key={value} type="button" role="radio" aria-checked={locale === value} className={locale === value ? "is-active" : ""} onClick={() => setLocale(value)}>{label}</button>)}
        </div>
      </div>
    </div>

    <div className="settings-section">
      <div className="settings-intro"><div className="eyebrow">{t("settings.dataEyebrow")}</div><h2>{t("settings.dataTitle")}</h2><p>{t("settings.dataBody")}</p></div>
      <div className="data-actions">
        <button type="button" className="secondary-button" disabled={dataBusy || !tauriAvailable} onClick={() => void exportBackup()}><Download size={14} />{t("settings.export")}</button>
        <button type="button" className="secondary-button" disabled={dataBusy || !tauriAvailable} onClick={() => fileInput.current?.click()}><Upload size={14} />{t("settings.import")}</button>
        <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(event) => void importBackup(event)} />
      </div>
      {dataNotice && <span className={`save-message ${dataNotice.kind === "error" ? "is-error" : ""}`} role="status">{dataNotice.text}</span>}

      <div className="export-cards">
        <div className="export-card">
          <div className="export-card-head"><FileText size={15} />{t("settings.exportMarkdown")}</div>
          <p>{t("settings.exportMarkdownHint")}</p>
          <button type="button" className="secondary-button" disabled={dataBusy || !tauriAvailable} onClick={() => void exportMarkdown()}><Download size={14} />{t("settings.exportMarkdown")}</button>
        </div>
        <div className="export-card">
          <div className="export-card-head"><FolderSync size={15} />{t("settings.vaultTitle")}</div>
          <p>{t("settings.vaultHint")}</p>
          <div className="vault-picker-row">
            <input value={vaultDir} onChange={(event) => setVaultDir(event.target.value)} placeholder={t("settings.vaultPlaceholder")} aria-label={t("settings.vaultTitle")} spellCheck={false} />
            <button type="button" className="ghost-button" disabled={dataBusy || !tauriAvailable} onClick={() => void pickVaultFolder()}><FolderOpen size={14} />{t("settings.chooseFolder")}</button>
          </div>
          <button type="button" className="secondary-button" disabled={dataBusy || !tauriAvailable || !vaultDir.trim()} onClick={() => void syncVault()}><FolderSync size={14} />{t("settings.vaultSync")}</button>
        </div>
        <div className="export-card">
          <div className="export-card-head"><Layers size={15} />{t("settings.exportAnki")}</div>
          <p>{t("settings.exportAnkiHint")}</p>
          <button type="button" className="secondary-button" disabled={dataBusy || !tauriAvailable} onClick={() => void exportAnki()}><Download size={14} />{t("settings.exportAnki")}</button>
        </div>
      </div>
    </div>
  </section>;
}
