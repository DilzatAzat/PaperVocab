import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";

const source = readFileSync(new URL("../site/app.js", import.meta.url), "utf8");
const repository = "https://github.com/owner/repo";

function releaseFor(version = "0.2.0", url) {
  return {
    tag_name: `v${version}`,
    assets: [{
      name: `PaperVocab_${version}_x64-setup.exe`,
      browser_download_url: url || `${repository}/releases/download/v${version}/PaperVocab_${version}_x64-setup.exe`,
    }],
  };
}

async function loadWithRelease(response, fallback, macFallback, repoUrl = repository, branch = "master") {
  const status = { textContent: "" };
  const version = { textContent: "", hidden: true };
  const installer = { href: "", innerHTML: "" };
  const heroInstaller = { href: "", innerHTML: "" };
  const macStatus = { textContent: "" };
  const macVersion = { textContent: "", hidden: true };
  const macApple = { href: "", innerHTML: "" };
  const macIntel = { href: "", innerHTML: "" };
  const macNotes = { href: "" };
  const macBadge = { textContent: "" };
  const macChecksum = { href: "", innerHTML: "", hidden: true };
  const releaseNotes = { href: "" };
  const trustStatus = { textContent: "" };
  const fileMetadata = { textContent: "", hidden: true };
  const checksumRow = { hidden: true };
  const checksumText = { textContent: "" };
  const checksumLink = { href: "", hidden: true, dataset: { i18n: "windowsChecksums" } };
  const helpTitle = { innerHTML: "", dataset: { i18n: "windowsHelpTitle" } };
  const trustAdvice = { innerHTML: "", dataset: { i18n: "windowsTrustAdvice" } };
  const toggle = { setAttribute() {}, addEventListener(_, callback) { this.click = callback; } };
  const interactive = (dataset = {}) => ({ dataset, attributes: {}, hidden: false,
    setAttribute(name, value) { this.attributes[name] = value; },
    addEventListener(_, callback) { this.click = callback; },
    focus() { this.focused = true; },
  });
  const guide = { href: "" };
  const feedback = { href: "" };
  const visual = interactive();
  const card = interactive();
  const lookup = interactive();
  const review = interactive();
  const answer = interactive();
  const reveal = interactive();
  const reset = interactive();
  const close = interactive();
  const demoStatus = { textContent: "" };
  const steps = ["selection", "lookup", "review"].map((demoStep) => interactive({ demoStep }));
  const text = () => ({ textContent: "", innerHTML: "", hidden: false, dataset: {} });
  const words = [text(), text()];
  const badge = text(); const pos = text(); const meaning = text(); const reviewMeaning = text();
  const base = text(); const hint = text(); const paper = text(); const history = text(); const historyTitle = text();
  const historyRows = { children: [], set innerHTML(value) { if (value === "") this.children = []; }, append(...nodes) { this.children.push(...nodes); } };
  const wordChoices = ["robust", "power", "significant", "ablation"].map((demoWordChoice) => interactive({ demoWordChoice }));
  const modes = ["offline", "context"].map((demoMode) => interactive({ demoMode }));
  const elements = new Map([
    ["[data-release-status]", status],
    ["[data-release-version]", version],
    ["[data-installer-link]", installer],
    ["[data-hero-installer-link]", heroInstaller],
    ["[data-language-toggle]", toggle],
    ["[data-mac-release-status]", macStatus],
    ["[data-mac-release-version]", macVersion],
    ['[data-mac-installer-link="aarch64"]', macApple],
    ['[data-mac-installer-link="x64"]', macIntel],
    ["[data-mac-release-page-link]", macNotes],
    ["[data-mac-channel-badge]", macBadge], ["[data-mac-checksum-link]", macChecksum],
    ["[data-windows-trust-status]", trustStatus],
    ["[data-windows-file-meta]", fileMetadata],
    ["[data-windows-checksum-row]", checksumRow],
    ["[data-windows-sha256]", checksumText],
    ["[data-windows-checksum-link]", checksumLink],
    [".hero-visual", visual], [".lookup-card", card],
    ["[data-demo-lookup]", lookup], ["[data-demo-review]", review],
    ["[data-demo-answer]", answer], ["[data-demo-reveal]", reveal],
    ["[data-preview-reset]", reset], ["[data-demo-status]", demoStatus],
    ["[data-demo-badge]", badge], ["[data-demo-pos]", pos], ["[data-demo-meaning]", meaning],
    ["[data-demo-review-meaning]", reviewMeaning], ["[data-demo-base]", base], ["[data-demo-hint]", hint],
    ["[data-demo-paper-sentence]", paper], ["[data-demo-history]", history],
    ["[data-demo-history-title]", historyTitle], ["[data-demo-history-rows]", historyRows],
  ]);
  const document = {
    documentElement: {},
    querySelector(selector) { return elements.get(selector) || null; },
    createElement(tag) { return { tag, textContent: "", innerHTML: "", children: [], append(...nodes) { this.children.push(...nodes); } }; },
    querySelectorAll(selector) {
      if (selector === "[data-release-page-link]") return [releaseNotes];
      if (selector === "[data-i18n]") return [helpTitle, trustAdvice, checksumLink];
      if (selector === "[data-getting-started]") return [guide];
      if (selector === "[data-feedback-link]") return [feedback];
      if (selector === "[data-demo-step]") return steps;
      if (selector === "[data-preview-close]") return [close];
      if (selector === "[data-demo-word]") return words;
      if (selector === "[data-demo-word-choice]") return wordChoices;
      if (selector === "[data-demo-mode]") return modes;
      return [];
    },
  };
  const context = {
    document,
    navigator: { language: "zh-CN" },
    URL,
    window: {
      PAPERVOCAB_REPO: repoUrl,
      PAPERVOCAB_BRANCH: branch,
      PAPERVOCAB_RELEASE: fallback,
      PAPERVOCAB_MAC_RELEASE: macFallback,
      localStorage: { getItem() { return null; }, setItem() {} },
    },
    fetch: async (url) => typeof response === "function" ? response(url) : response,
  };
  runInNewContext(source, context);
  const immediately = { href: installer.href, heroHref: heroInstaller.href, status: status.textContent, macHref: macApple.href, sha256: checksumText.textContent, trust: trustStatus.textContent };
  await new Promise(setImmediate);
  return { status, version, installer, heroInstaller, toggle, immediately, macStatus, macVersion, macApple, macIntel, macNotes, macBadge, macChecksum, releaseNotes, trustStatus, fileMetadata, checksumRow, checksumText, checksumLink, helpTitle, trustAdvice, guide, feedback,
    demo: { visual, card, lookup, review, answer, reveal, reset, close, steps, status: demoStatus,
      words, badge, pos, meaning, reviewMeaning, base, hint, paper, history, historyTitle, historyRows, wordChoices, modes },
    translations: runInNewContext("({ zh: Object.keys(copy.zh), en: Object.keys(copy.en) })", context),
  };
}

test("setup guides follow language and repository while feedback stays on the configured project", async () => {
  const project = "https://github.com/example/papers";
  const state = await loadWithRelease(() => { throw new Error("offline"); }, undefined, undefined, project, "codex/preview");
  assert.equal(state.guide.href, `${project}/blob/codex%2Fpreview/docs/GETTING_STARTED.md`);
  assert.equal(state.feedback.href, `${project}/issues/new?template=onboarding_feedback.yml`);
  state.toggle.click();
  assert.equal(state.guide.href, `${project}/blob/codex%2Fpreview/docs/GETTING_STARTED.en.md`);
  assert.equal(state.feedback.href, `${project}/issues/new?template=onboarding_feedback.yml`);
});

test("illustration can be closed and restored, and review meaning is revealed only on request", async () => {
  const state = await loadWithRelease(() => { throw new Error("offline"); }, releaseFor());
  const { demo } = state;
  assert.equal(demo.card.hidden, false);
  assert.equal(demo.visual.dataset.demoStage, "lookup");
  demo.close.click();
  assert.equal(demo.card.hidden, true);
  assert.equal(demo.reset.focused, true);
  assert.match(demo.status.textContent, /已关闭/);
  state.toggle.click();
  assert.equal(demo.card.hidden, true);
  assert.match(demo.status.textContent, /Illustration closed/);
  demo.steps[2].click();
  assert.equal(demo.card.hidden, false);
  assert.equal(demo.lookup.hidden, true);
  assert.equal(demo.review.hidden, false);
  assert.equal(demo.answer.hidden, true);
  assert.equal(demo.reveal.attributes["aria-expanded"], "false");
  demo.reveal.click();
  assert.equal(demo.answer.hidden, false);
  assert.equal(demo.reveal.attributes["aria-expanded"], "true");
  state.toggle.click();
  assert.equal(demo.answer.hidden, false);
  assert.equal(demo.reveal.textContent, "收起释义");
  demo.reset.click();
  assert.equal(demo.visual.dataset.demoStage, "selection");
  assert.equal(demo.card.hidden, true);
  assert.equal(demo.answer.hidden, true);
  demo.steps[1].click();
  assert.equal(demo.card.hidden, false);
  assert.equal(demo.lookup.hidden, false);
  assert.equal(demo.steps[1].attributes["aria-pressed"], "true");
});

test("every landing page copy key has both Chinese and English text", async () => {
  const state = await loadWithRelease(() => { throw new Error("offline"); });
  const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  for (const [, key] of html.matchAll(/data-i18n="([^"]+)"/g)) {
    assert.ok(state.translations.zh.includes(key), `Missing Chinese copy: ${key}`);
    assert.ok(state.translations.en.includes(key), `Missing English copy: ${key}`);
  }
});

const knownSha256 = "97556ea2fcba7f92618017ac8795beeaec43a2e72bd495de6c28a1ae163c4efe";
const publishedWinSha256 = "9c3bdeae20438a2fd38f41d13193bfcd7e9e7cbb8a3184136c88acd04d88c0f8";

function verifiedWindowsRelease() {
  const release = releaseFor("0.1.0");
  release.verification = { sha256: knownSha256, size: 3976305, signatureStatus: "unsigned" };
  release.assets.push({ name: "SHA256SUMS.txt", browser_download_url: `${repository}/releases/download/v0.1.0/SHA256SUMS.txt` });
  return release;
}

test("published Windows verification is accurate in both languages without changing Mac downloads", async () => {
  const published = { window: {} };
  runInNewContext(readFileSync(new URL("../site/release.js", import.meta.url), "utf8"), published);
  const repoUrl = "https://github.com/DilzatAzat/PaperVocab";
  const state = await loadWithRelease(() => { throw new Error("offline"); }, published.window.PAPERVOCAB_RELEASE, published.window.PAPERVOCAB_MAC_RELEASE, repoUrl);
  assert.match(state.helpTitle.innerHTML, /下载说明与文件校验/);
  assert.match(state.trustStatus.textContent, /v0\.2\.0.*未签名/);
  assert.match(state.trustStatus.textContent, /Edge.*通常不会下载.*SmartScreen/);
  assert.equal(state.checksumRow.hidden, false);
  assert.equal(state.checksumText.textContent, publishedWinSha256);
  assert.match(state.fileMetadata.textContent, /PaperVocab_0\.2\.0_x64-setup\.exe · 4,214,443 字节/);
  assert.equal(state.checksumLink.hidden, false);
  assert.equal(state.checksumLink.href, `${repoUrl}/releases/download/v0.2.0/SHA256SUMS.txt`);
  assert.equal(state.releaseNotes.href, `${repoUrl}/releases/tag/v0.2.0`);
  const macUrl = state.macApple.href;
  state.toggle.click();
  assert.match(state.helpTitle.innerHTML, /Download notes & file verification/);
  assert.match(state.trustStatus.textContent, /v0\.2\.0.*unsigned/);
  assert.match(state.trustAdvice.innerHTML, /not a security review/);
  assert.match(state.fileMetadata.textContent, /4,214,443 bytes/);
  assert.match(state.checksumLink.innerHTML, /Download SHA256SUMS\.txt/);
  assert.equal(state.checksumText.textContent, publishedWinSha256);
  assert.equal(state.macApple.href, macUrl);
});

test("API failures and older releases retain pinned Windows verification", async () => {
  for (const response of [() => { throw new Error("offline"); }, { status: 403, ok: false }, { status: 404 }, { status: 200, ok: true, json: async () => releaseFor("0.0.9") }]) {
    const state = await loadWithRelease(response, verifiedWindowsRelease());
    assert.equal(state.immediately.sha256, knownSha256);
    assert.match(state.immediately.trust, /未签名/);
    assert.equal(state.checksumText.textContent, knownSha256);
    assert.equal(state.checksumRow.hidden, false);
    assert.equal(state.checksumLink.hidden, false);
  }
});

test("same-version API metadata cannot change the locally verified signature or hash", async () => {
  const apiRelease = releaseFor("0.1.0");
  apiRelease.verification = { sha256: "b".repeat(64), size: 9000, signatureStatus: "signed" };
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => apiRelease }, verifiedWindowsRelease());
  assert.match(state.trustStatus.textContent, /未签名/);
  assert.equal(state.checksumText.textContent, knownSha256);
  assert.equal(state.checksumLink.href, `${repository}/releases/download/v0.1.0/SHA256SUMS.txt`);
});

test("new API versions never inherit old verification or trust API signature metadata", async () => {
  const release = releaseFor("0.2.0");
  release.verification = { sha256: "b".repeat(64), size: 9999, signatureStatus: "unsigned" };
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => release }, verifiedWindowsRelease());
  assert.equal(state.installer.href, release.assets[0].browser_download_url);
  assert.equal(state.releaseNotes.href, `${repository}/releases/tag/v0.2.0`);
  assert.match(state.trustStatus.textContent, /对应发布说明/);
  assert.equal(state.checksumRow.hidden, true);
  assert.equal(state.checksumText.textContent, "");
  assert.equal(state.fileMetadata.hidden, true);
  assert.equal(state.checksumLink.hidden, true);
  state.toggle.click();
  assert.match(state.trustStatus.textContent, /this version's release notes/);
  assert.doesNotMatch(state.trustStatus.textContent, /unsigned/);
  assert.equal(state.checksumText.textContent, "");
});

test("a new version exposes only its exact published checksum asset", async () => {
  const release = releaseFor("0.2.0");
  const checksumUrl = `${repository}/releases/download/v0.2.0/SHA256SUMS.txt`;
  release.assets.push({ name: "SHA256SUMS.txt", browser_download_url: checksumUrl });
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => release }, verifiedWindowsRelease());
  assert.equal(state.checksumLink.hidden, false);
  assert.equal(state.checksumLink.href, checksumUrl);
  assert.equal(state.checksumRow.hidden, true);
  assert.equal(state.checksumText.textContent, "");
});

test("missing and noncanonical checksum assets are hidden instead of fabricated", async () => {
  const canonical = `${repository}/releases/download/v0.2.0/SHA256SUMS.txt`;
  const invalidUrls = [canonical + "?download=1", canonical.replace("/v0.2.0/", "/v0.1.0/"), canonical.replace("github.com", "github.com.evil.example"), "https://example.com/SHA256SUMS.txt"];
  for (const url of invalidUrls) {
    const release = releaseFor("0.2.0");
    release.assets.push({ name: "SHA256SUMS.txt", browser_download_url: url });
    const state = await loadWithRelease({ status: 200, ok: true, json: async () => release }, verifiedWindowsRelease());
    assert.equal(state.checksumLink.hidden, true, url);
    assert.equal(state.checksumLink.href, "#download", url);
  }
  const release = releaseFor("0.2.0");
  release.assets.push({ name: "other-checksums.txt", browser_download_url: canonical });
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => release });
  assert.equal(state.checksumLink.hidden, true);
});

test("malformed local verification is not shown as verified data", async () => {
  for (const invalid of [{ sha256: "<script>alert(1)</script>" }, { size: -1 }, { size: 1.5 }, { signatureStatus: "signed" }]) {
    const fallback = verifiedWindowsRelease();
    Object.assign(fallback.verification, invalid);
    const state = await loadWithRelease(() => { throw new Error("offline"); }, fallback);
    assert.equal(state.checksumRow.hidden, true);
    assert.equal(state.checksumText.textContent, "");
    assert.match(state.trustStatus.textContent, /对应发布说明/);
  }
});

function macReleaseFor(version = "0.1.0", beta = 1) {
  const tag = `macos-v${version}-beta.${beta}`;
  return { tag_name: tag, prerelease: true, assets: ["aarch64", "x64"].map((architecture) => ({
    name: `PaperVocab_${version}_${architecture}.dmg`,
    browser_download_url: `${repository}/releases/download/${tag}/PaperVocab_${version}_${architecture}.dmg`,
  })) };
}

test("Mac preview exposes both chips independently of the Windows release", async () => {
  const mac = macReleaseFor();
  const windows = releaseFor();
  const state = await loadWithRelease((url) => ({ status: 200, ok: true, json: async () => url.endsWith('/latest') ? windows : [mac] }));
  assert.equal(state.installer.href, windows.assets[0].browser_download_url);
  assert.equal(state.macApple.href, mac.assets[0].browser_download_url);
  assert.equal(state.macIntel.href, mac.assets[1].browser_download_url);
  assert.equal(state.macStatus.textContent, "Mac 测试版已发布");
  assert.equal(state.macVersion.hidden, false);
  assert.equal(state.macNotes.href, `${repository}/releases/tag/${mac.tag_name}`);
  state.toggle.click();
  assert.match(state.macApple.innerHTML, /Apple Silicon/);
  assert.match(state.macIntel.innerHTML, /Intel Mac/);
  assert.equal(state.macApple.href, mac.assets[0].browser_download_url);
  assert.equal(state.installer.href, windows.assets[0].browser_download_url);
});

test("verified Mac links render immediately and survive API failure", async () => {
  const mac = macReleaseFor();
  const state = await loadWithRelease(() => { throw new Error('offline'); }, releaseFor(), mac);
  assert.equal(state.immediately.macHref, mac.assets[0].browser_download_url);
  assert.equal(state.macApple.href, mac.assets[0].browser_download_url);
  assert.equal(state.macIntel.href, mac.assets[1].browser_download_url);
  assert.equal(state.macStatus.textContent, "Mac 测试版已发布");
});

test("incomplete or noncanonical Mac assets never become installer links", async () => {
  const candidates = [macReleaseFor(), macReleaseFor(), macReleaseFor(), macReleaseFor()];
  candidates[0].assets.pop();
  candidates[1].assets[0].browser_download_url += '?redirect=evil';
  candidates[2].assets[1].browser_download_url = candidates[2].assets[1].browser_download_url.replace('github.com', 'github.com.evil.example');
  candidates[3].tag_name = 'macos-v0.2.0-beta.1';
  for (const candidate of candidates) {
    const state = await loadWithRelease({ status: 200, ok: true, json: async () => [candidate] }, releaseFor(), candidate);
    assert.equal(state.macApple.href, `${repository}/releases`);
    assert.equal(state.macIntel.href, `${repository}/releases`);
    assert.equal(state.macVersion.hidden, true);
    assert.equal(state.installer.href, releaseFor().assets[0].browser_download_url);
  }
});

test("older Mac previews and drafts cannot replace verified downloads", async () => {
  const fallback = macReleaseFor('0.2.0', 2);
  const draft = { ...macReleaseFor('0.3.0', 1), draft: true };
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => [macReleaseFor('0.1.0', 9), macReleaseFor('0.2.0', 1), draft] }, releaseFor(), fallback);
  assert.equal(state.macVersion.textContent, fallback.tag_name);
  assert.equal(state.macApple.href, fallback.assets[0].browser_download_url);
});

test("newer Mac preview replaces fallback without replacing Windows", async () => {
  const next = macReleaseFor('0.1.0', 2);
  const state = await loadWithRelease({ status: 200, ok: true, json: async () => [next, macReleaseFor()] }, releaseFor(), macReleaseFor());
  assert.equal(state.macVersion.textContent, next.tag_name);
  assert.equal(state.macIntel.href, next.assets[1].browser_download_url);
  assert.equal(state.installer.href, releaseFor().assets[0].browser_download_url);
});

test("unpublished release links to the Releases page", async () => {
  const { status, version, installer, heroInstaller } = await loadWithRelease({ status: 404 });
  assert.equal(status.textContent, "安装包尚未发布");
  assert.equal(version.hidden, true);
  assert.equal(installer.href, `${repository}/releases`);
  assert.equal(heroInstaller.href, "#download");
});

test("published NSIS asset becomes the direct download", async () => {
  const url = `${repository}/releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe`;
  const { status, version, installer, heroInstaller, toggle } = await loadWithRelease({
    status: 200,
    ok: true,
    json: async () => ({ tag_name: "v0.2.0", assets: [{ name: "PaperVocab_0.2.0_x64-setup.exe", browser_download_url: url }] }),
  });
  assert.equal(status.textContent, "最新公开版本");
  assert.equal(version.textContent, "v0.2.0");
  assert.equal(version.hidden, false);
  assert.equal(installer.href, url);
  assert.equal(heroInstaller.href, url);
  toggle.click();
  assert.equal(installer.href, url);
  assert.equal(heroInstaller.href, url);
  assert.match(heroInstaller.innerHTML, /Download for Windows/);
  assert.match(installer.innerHTML, /Download the Windows installer/);
  toggle.click();
  assert.equal(heroInstaller.href, url);
  assert.match(heroInstaller.innerHTML, /下载 Windows 版/);
});

test("verified release renders immediately and survives API failures", async () => {
  for (const response of [() => { throw new Error("offline"); }, { status: 403, ok: false }, { status: 404 }]) {
    const fallback = releaseFor();
    const url = fallback.assets[0].browser_download_url;
    const { status, version, installer, heroInstaller, immediately } = await loadWithRelease(response, fallback);
    assert.equal(immediately.href, url);
    assert.equal(immediately.heroHref, url);
    assert.equal(immediately.status, "最新公开版本");
    assert.equal(status.textContent, "最新公开版本");
    assert.equal(version.textContent, "v0.2.0");
    assert.equal(installer.href, url);
    assert.equal(heroInstaller.href, url);
  }
});

test("newer API release replaces the verified fallback", async () => {
  const release = releaseFor("0.3.0");
  const { version, installer, heroInstaller } = await loadWithRelease({
    status: 200, ok: true, json: async () => release,
  }, releaseFor());
  assert.equal(version.textContent, "v0.3.0");
  assert.equal(installer.href, release.assets[0].browser_download_url);
  assert.equal(heroInstaller.href, installer.href);
});

test("older or invalid API release cannot replace a verified fallback", async () => {
  for (const release of [releaseFor("0.1.0"), { assets: [] }, null]) {
    const fallback = releaseFor();
    const { status, installer } = await loadWithRelease({ status: 200, ok: true, json: async () => release }, fallback);
    assert.equal(status.textContent, "最新公开版本");
    assert.equal(installer.href, fallback.assets[0].browser_download_url);
  }
});

test("invalid fallback is not exposed when GitHub is unreachable", async () => {
  const invalid = releaseFor("0.2.0");
  invalid.tag_name = "v0.3.0";
  const { status, version, installer, heroInstaller, immediately } = await loadWithRelease(
    () => { throw new Error("offline"); }, invalid,
  );
  assert.equal(immediately.href, `${repository}/releases`);
  assert.equal(status.textContent, "请在 GitHub 查看发布状态");
  assert.equal(version.hidden, true);
  assert.equal(installer.href, `${repository}/releases`);
  assert.equal(heroInstaller.href, "#download");
});

test("installer URL must exactly match its repository, tag and filename", async () => {
  const canonical = releaseFor().assets[0].browser_download_url;
  const invalidUrls = [
    `${canonical}.malicious.exe`,
    `${canonical}?redirect=https://example.com`,
    canonical.replace("github.com", "github.com.evil.example"),
    canonical.replace("owner/repo/", "owner/repo-malicious/"),
    canonical.replace("/v0.2.0/", "/v0.1.0/"),
    canonical.replace("PaperVocab_0.2.0_x64-setup.exe", "unrelated.exe"),
    `${repository}/releases/download/v0.2.0/../other.exe`,
  ];
  for (const url of invalidUrls) {
    const release = releaseFor("0.2.0", url);
    const { status, installer, heroInstaller } = await loadWithRelease({ status: 200, ok: true, json: async () => release }, release);
    assert.equal(status.textContent, "安装包尚未发布", url);
    assert.equal(installer.href, `${repository}/releases`, url);
    assert.equal(heroInstaller.href, "#download", url);
  }
});

test("unexpected asset destination does not become a download link", async () => {
  const { status, installer } = await loadWithRelease({
    status: 200,
    ok: true,
    json: async () => ({ tag_name: "v0.2.0", assets: [{ name: "PaperVocab_0.2.0_x64-setup.exe", browser_download_url: "https://example.com/installer.exe" }] }),
  });
  assert.equal(status.textContent, "安装包尚未发布");
  assert.equal(installer.href, `${repository}/releases`);
});

test("asset version must match the release tag", async () => {
  const { status, version, installer } = await loadWithRelease({
    status: 200,
    ok: true,
    json: async () => ({
      tag_name: "v0.2.0",
      assets: [{
        name: "PaperVocab_0.1.0_x64-setup.exe",
        browser_download_url: `${repository}/releases/download/v0.2.0/PaperVocab_0.1.0_x64-setup.exe`,
      }],
    }),
  });
  assert.equal(status.textContent, "安装包尚未发布");
  assert.equal(version.hidden, true);
  assert.equal(installer.href, `${repository}/releases`);
});

test("interactive preview switches words and meaning layers in both languages", async () => {
  const state = await loadWithRelease(() => { throw new Error("offline"); }, releaseFor());
  const { demo } = state;
  // Default: robust, offline lexicon, encounter history visible.
  assert.equal(demo.words[0].textContent, "robust");
  assert.equal(demo.badge.textContent, "离线词典");
  assert.equal(demo.meaning.textContent, "稳健的；鲁棒的；抗噪声或分布偏移强的");
  assert.equal(demo.hint.hidden, false);
  assert.equal(demo.base.hidden, true);
  assert.equal(demo.history.hidden, false);
  assert.equal(demo.historyTitle.textContent, "第 4 次遇见 · 来自 3 篇论文");
  assert.equal(demo.historyRows.children.length, 2);
  assert.equal(demo.wordChoices[0].attributes["aria-pressed"], "true");

  demo.modes[1].click();
  assert.equal(demo.badge.textContent, "语境释义 · AI");
  assert.match(demo.meaning.textContent, /重尾噪声/);
  assert.equal(demo.hint.hidden, true);
  assert.equal(demo.base.hidden, false);
  assert.match(demo.base.textContent, /^基础词典义：稳健的/);
  assert.equal(demo.modes[1].attributes["aria-pressed"], "true");

  demo.wordChoices[2].click();
  assert.equal(demo.words[0].textContent, "significant");
  assert.equal(demo.words[1].textContent, "significant", "the review card follows the selected word");
  assert.match(demo.meaning.textContent, /p 值/);
  assert.equal(demo.historyTitle.textContent, "第 6 次遇见 · 来自 4 篇论文");
  assert.match(demo.paper.innerHTML, /<mark>significant<\/mark>/);

  state.toggle.click();
  assert.equal(demo.badge.textContent, "Context · AI");
  assert.equal(demo.historyTitle.textContent, "Encounter 6 · from 4 papers");
  assert.match(demo.base.textContent, /^Base sense: /);
  demo.modes[0].click();
  assert.equal(demo.badge.textContent, "Offline dictionary");
  assert.equal(demo.meaning.textContent, "unlikely to have occurred by chance, or notably large in impact");
});

test("word switching keeps close, restore and reveal working", async () => {
  const state = await loadWithRelease(() => { throw new Error("offline"); }, releaseFor());
  const { demo } = state;
  demo.close.click();
  assert.equal(demo.card.hidden, true);
  demo.wordChoices[3].click();
  assert.equal(demo.card.hidden, false, "choosing a word reopens the popup");
  demo.steps[2].click();
  demo.reveal.click();
  assert.equal(demo.answer.hidden, false);
  assert.equal(demo.reviewMeaning.textContent, "消融（实验）；移除组件以评估其贡献");
  demo.wordChoices[1].click();
  assert.equal(demo.answer.hidden, true, "a new word hides the previous answer");
});

test("offline preview text matches the bundled lexicon verbatim", () => {
  const lexicon = new Map(readFileSync(new URL("../src-tauri/data/academic_lexicon.tsv", import.meta.url), "utf8")
    .split(/\r?\n/).filter((line) => line && !line.startsWith("#")).map((line) => line.split("\t")).map(([word, pos, zh, en]) => [word, { pos, zh, en }]));
  const context = {};
  runInNewContext(`${source.split("function readStorage")[0]}; this.demoWords = demoWords;`, context);
  for (const [word, entry] of Object.entries(context.demoWords)) {
    const row = lexicon.get(word);
    assert.ok(row, `${word} must exist in the lexicon`);
    assert.equal(entry.offline.zh, row.zh, word);
    assert.equal(entry.offline.en, row.en, word);
    assert.equal(entry.pos.en, row.pos, word);
  }
});

test("the preview never attributes invented sentences to real papers", () => {
  const context = {};
  runInNewContext(`${source.split("function readStorage")[0]}; this.demoWords = demoWords;`, context);
  for (const entry of Object.values(context.demoWords)) {
    for (const row of entry.encounters) {
      assert.match(row.title.zh, /^示例论文 /);
      assert.match(row.title.en, /^Example paper /);
    }
  }
  const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
  assert.match(html, /网页互动预览 · 非真实录屏/);
  assert.match(html, /示例论文与原句为虚构演示内容，非真实录屏/);
});

const readme = (name) => readFileSync(new URL(`../${name}`, import.meta.url), "utf8");

test("README.md is English-first and keeps every download and trust link", () => {
  const en = readme("README.md");
  assert.match(en, /Not another popup translator\./);
  assert.match(en, /remembers which paper you met every word in/);
  for (const link of [
    "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe",
    "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_aarch64.dmg",
    "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.2.0/PaperVocab_0.2.0_x64.dmg",
    "https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.2.0",
    "site/media/demo-v020-en.gif",
    "docs/DOWNLOAD_TRUST.md", "PRIVACY.md", "CODE_SIGNING_POLICY.md", "README.zh.md",
  ]) assert.ok(en.includes(link), `README.md lost ${link}`);
  assert.match(en, /unsigned/);
  assert.match(en, /real macOS desktop recording/);
  assert.match(en, /Anthropic Messages/);
  assert.match(en, /Google Gemini/);
});

test("README.zh.md is a complete Chinese counterpart with the same boundaries", () => {
  const zh = readme("README.zh.md");
  assert.match(zh, /不是又一个翻译浮窗/);
  for (const link of [
    "releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe",
    "releases/download/v0.2.0/PaperVocab_0.2.0_aarch64.dmg",
    "releases/download/v0.2.0/PaperVocab_0.2.0_x64.dmg",
    "releases/tag/v0.2.0",
    "site/media/demo-v020-zh.gif",
    "docs/DOWNLOAD_TRUST.md", "PRIVACY.md", "CODE_SIGNING_POLICY.md", "docs/GETTING_STARTED.md",
  ]) assert.ok(zh.includes(link), `README.zh.md lost ${link}`);
  assert.match(zh, /未签名/);
  assert.match(zh, /真实离线取词与跨论文遇见史录屏/);
  assert.match(zh, /Anthropic Messages/);
  assert.match(zh, /Google Gemini/);
  for (const heading of ["## 下载", "## 从第一个词开始", "## 阅读时用得上的功能", "## 常见问题", "## 许可证"]) {
    assert.ok(zh.includes(heading), `README.zh.md lost ${heading}`);
  }
});

test("README.en.md stays as a working redirect for old links", () => {
  const legacy = readme("README.en.md");
  assert.match(legacy, /\(README\.md\)/);
  assert.match(legacy, /\(README\.zh\.md\)/);
});

// ---------- Unified v*.*.* release: one tag, three installers, one SHA256SUMS ----------

function unifiedReleaseFor(version = "0.2.0", { mac = ["aarch64", "x64"], checksums = true } = {}) {
  const tag = `v${version}`;
  const asset = (name) => ({ name, browser_download_url: `${repository}/releases/download/${tag}/${name}` });
  return {
    tag_name: tag, prerelease: false, draft: false,
    assets: [
      asset(`PaperVocab_${version}_x64-setup.exe`),
      ...mac.map((architecture) => asset(`PaperVocab_${version}_${architecture}.dmg`)),
      ...(checksums ? [asset("SHA256SUMS.txt")] : []),
    ],
  };
}

const respondWith = (latest, list) => (url) => ({ status: 200, ok: true, json: async () => (url.endsWith("/latest") ? latest : list) });

test("one v0.2.0 release drives Windows, Apple Silicon and Intel downloads with one checksum file", async () => {
  const release = unifiedReleaseFor();
  const base = `${repository}/releases/download/v0.2.0`;
  const state = await loadWithRelease(respondWith(release, [release]), verifiedWindowsRelease(), macReleaseFor());
  assert.equal(state.installer.href, `${base}/PaperVocab_0.2.0_x64-setup.exe`);
  assert.equal(state.heroInstaller.href, state.installer.href);
  assert.equal(state.macApple.href, `${base}/PaperVocab_0.2.0_aarch64.dmg`);
  assert.equal(state.macIntel.href, `${base}/PaperVocab_0.2.0_x64.dmg`);
  assert.equal(state.macVersion.textContent, "v0.2.0");
  assert.equal(state.macStatus.textContent, "Mac 正式版已发布");
  assert.equal(state.macBadge.textContent, "正式版");
  assert.equal(state.macNotes.href, `${repository}/releases/tag/v0.2.0`);
  // Both platforms point at the same exact SHA256SUMS asset.
  assert.equal(state.checksumLink.href, `${base}/SHA256SUMS.txt`);
  assert.equal(state.macChecksum.href, `${base}/SHA256SUMS.txt`);
  assert.equal(state.macChecksum.hidden, false);
  // A new version never inherits the pinned v0.1.0 hash.
  assert.equal(state.checksumText.textContent, "");
  state.toggle.click();
  assert.equal(state.macStatus.textContent, "Mac stable release available");
  assert.equal(state.macBadge.textContent, "Stable");
  assert.match(state.macChecksum.innerHTML, /SHA256SUMS\.txt/);
  assert.equal(state.macApple.href, `${base}/PaperVocab_0.2.0_aarch64.dmg`);
});

test("a stable release replaces the Mac preview, and a later preview cannot take it back", async () => {
  const stable = unifiedReleaseFor();
  // Listed newest-first, a preview with a higher version still must not win over stable.
  const preview = macReleaseFor("0.3.0", 1);
  const state = await loadWithRelease(respondWith(stable, [preview, stable, macReleaseFor()]), verifiedWindowsRelease(), macReleaseFor());
  assert.equal(state.macVersion.textContent, "v0.2.0");
  assert.equal(state.macBadge.textContent, "正式版");
});

test("old macos-v*-beta previews keep resolving when no unified release exists", async () => {
  const preview = macReleaseFor("0.1.0", 1);
  const state = await loadWithRelease(respondWith(releaseFor("0.1.0"), [preview]), verifiedWindowsRelease(), undefined);
  assert.equal(state.macVersion.textContent, "macos-v0.1.0-beta.1");
  assert.equal(state.macBadge.textContent, "测试版");
  assert.equal(state.macStatus.textContent, "Mac 测试版已发布");
  assert.equal(state.macChecksum.hidden, true, "a preview without SHA256SUMS must not show a checksum link");
});

test("a unified release missing either DMG never becomes a Mac download", async () => {
  for (const mac of [[], ["aarch64"], ["x64"]]) {
    const partial = unifiedReleaseFor("0.2.0", { mac });
    const state = await loadWithRelease(respondWith(partial, [partial]), verifiedWindowsRelease(), macReleaseFor());
    // Windows still upgrades; the Mac panel keeps the verified preview instead of half a platform.
    assert.equal(state.installer.href, `${repository}/releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe`, mac.join());
    assert.equal(state.macVersion.textContent, "macos-v0.1.0-beta.1", mac.join());
  }
  // The real published v0.1.0 has no DMGs, so it must not be mistaken for a Mac release.
  const windowsOnly = releaseFor("0.1.0");
  const state = await loadWithRelease(respondWith(windowsOnly, [windowsOnly]), verifiedWindowsRelease(), undefined);
  assert.equal(state.macVersion.hidden, true);
  assert.equal(state.macApple.href, `${repository}/releases`);
});

test("unified Mac assets keep the exact URL, tag and version checks", async () => {
  const tampered = [
    (r) => { r.assets[1].browser_download_url += "?redirect=evil"; },
    (r) => { r.assets[2].browser_download_url = r.assets[2].browser_download_url.replace("github.com", "github.com.evil.example"); },
    (r) => { r.assets[1].name = "PaperVocab_0.1.9_aarch64.dmg"; },
    (r) => { r.assets[2].browser_download_url = r.assets[2].browser_download_url.replace("/v0.2.0/", "/v0.1.0/"); },
    (r) => { r.tag_name = "v0.2"; },
    (r) => { r.tag_name = "release-0.2.0"; },
  ];
  for (const mutate of tampered) {
    const release = unifiedReleaseFor();
    mutate(release);
    const state = await loadWithRelease(respondWith(release, [release]), verifiedWindowsRelease(), undefined);
    assert.equal(state.macApple.href, `${repository}/releases`, mutate.toString());
    assert.equal(state.macIntel.href, `${repository}/releases`, mutate.toString());
  }
  // A noncanonical SHA256SUMS hides only the checksum link, never the verified DMGs.
  const release = unifiedReleaseFor();
  release.assets[3].browser_download_url += "?download=1";
  const state = await loadWithRelease(respondWith(release, [release]), verifiedWindowsRelease(), undefined);
  assert.equal(state.macVersion.textContent, "v0.2.0");
  assert.equal(state.macChecksum.hidden, true);
  assert.equal(state.macChecksum.href, "#mac-download");
});

test("when GitHub is unreachable, the pinned v0.2.0 Windows and Mac installers stay downloadable", async () => {
  const published = { window: {} };
  runInNewContext(readFileSync(new URL("../site/release.js", import.meta.url), "utf8"), published);
  const repoUrl = "https://github.com/DilzatAzat/PaperVocab";
  for (const response of [() => { throw new Error("offline"); }, { status: 403, ok: false }, { status: 500, ok: false }]) {
    const state = await loadWithRelease(response, published.window.PAPERVOCAB_RELEASE, published.window.PAPERVOCAB_MAC_RELEASE, repoUrl);
    assert.equal(state.installer.href, `${repoUrl}/releases/download/v0.2.0/PaperVocab_0.2.0_x64-setup.exe`);
    assert.equal(state.checksumText.textContent, publishedWinSha256);
    assert.equal(state.macApple.href, `${repoUrl}/releases/download/v0.2.0/PaperVocab_0.2.0_aarch64.dmg`);
    assert.equal(state.macIntel.href, `${repoUrl}/releases/download/v0.2.0/PaperVocab_0.2.0_x64.dmg`);
    assert.equal(state.macChecksum.href, `${repoUrl}/releases/download/v0.2.0/SHA256SUMS.txt`);
    assert.equal(state.macChecksum.hidden, false);
    assert.equal(state.macBadge.textContent, "正式版");
  }
});

test("release.js pins the verified v0.2.0 Windows and macOS metadata", () => {
  const published = { window: {} };
  runInNewContext(readFileSync(new URL("../site/release.js", import.meta.url), "utf8"), published);
  assert.equal(published.window.PAPERVOCAB_RELEASE.tag_name, "v0.2.0");
  assert.equal(published.window.PAPERVOCAB_RELEASE.verification.sha256, publishedWinSha256);
  assert.equal(published.window.PAPERVOCAB_RELEASE.verification.size, 4214443);
  assert.equal(published.window.PAPERVOCAB_RELEASE.verification.signatureStatus, "unsigned");
  assert.equal(published.window.PAPERVOCAB_MAC_RELEASE.tag_name, "v0.2.0");
});
