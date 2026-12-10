use crate::AppState;
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::State;

pub const CURRENT_VERSION: &str = env!("CARGO_PKG_VERSION");
const RELEASES_API_URL: &str = "https://api.github.com/repos/DilzatAzat/PaperVocab/releases/latest";
const RELEASES_PAGE_URL: &str = "https://github.com/DilzatAzat/PaperVocab/releases/latest";
const ALLOWED_DOWNLOAD_PREFIX: &str = "https://github.com/DilzatAzat/PaperVocab/releases/download/";
const ALLOWED_RELEASE_PREFIX: &str = "https://github.com/DilzatAzat/PaperVocab/releases/";

#[derive(Debug, Serialize, Clone, PartialEq, Eq)]
pub struct UpdateCheckResult {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub release_url: String,
    pub download_url: String,
    pub notes_summary: Option<String>,
}

#[derive(Debug, Deserialize)]
struct GitHubRelease {
    tag_name: String,
    html_url: Option<String>,
    body: Option<String>,
    #[serde(default)]
    assets: Vec<GitHubAsset>,
}

#[derive(Debug, Deserialize)]
struct GitHubAsset {
    name: String,
    browser_download_url: String,
}

#[derive(Debug, Clone, PartialEq, Eq)]
struct SemVer {
    major: u64,
    minor: u64,
    patch: u64,
    prerelease: bool,
}

fn parse_semver(raw: &str) -> Option<SemVer> {
    let trimmed = raw.trim().trim_start_matches(['v', 'V']);
    if trimmed.is_empty() {
        return None;
    }
    let without_build = trimmed.split('+').next()?;
    let (core, prerelease) = match without_build.split_once('-') {
        Some((head, tail)) => (head, !tail.is_empty()),
        None => (without_build, false),
    };
    let mut parts = core.split('.');
    let major = parts.next()?.parse::<u64>().ok()?;
    let minor = parts.next()?.parse::<u64>().ok()?;
    let patch = parts.next().unwrap_or("0").parse::<u64>().ok()?;
    if parts.next().is_some() {
        return None;
    }
    Some(SemVer {
        major,
        minor,
        patch,
        prerelease,
    })
}

pub(crate) fn is_newer_version(current: &str, latest: &str) -> bool {
    let (Some(cur), Some(lat)) = (parse_semver(current), parse_semver(latest)) else {
        return false;
    };
    let cur_tuple = (cur.major, cur.minor, cur.patch);
    let lat_tuple = (lat.major, lat.minor, lat.patch);
    if lat_tuple != cur_tuple {
        return lat_tuple > cur_tuple;
    }
    // Same numeric triple: stable release is newer than a prerelease.
    cur.prerelease && !lat.prerelease
}

fn select_asset_url(assets: &[GitHubAsset], os: &str, arch: &str) -> Option<String> {
    let expected_suffix = match (os, arch) {
        ("macos", "aarch64") => "_aarch64.dmg",
        ("macos", "x86_64") => "_x64.dmg",
        ("windows", _) => "_x64-setup.exe",
        _ => return None,
    };
    assets
        .iter()
        .find(|asset| {
            asset.name.ends_with(expected_suffix)
                && asset
                    .browser_download_url
                    .starts_with(ALLOWED_DOWNLOAD_PREFIX)
        })
        .map(|asset| asset.browser_download_url.clone())
}

fn summarize_notes(body: Option<&str>) -> Option<String> {
    let body = body?;
    let mut lines = Vec::new();
    for raw in body.lines() {
        let line = raw.trim().trim_start_matches(['#', '-', '*', ' ']).trim();
        if line.is_empty() || line.starts_with("http") || line.starts_with('|') {
            continue;
        }
        lines.push(line);
        if lines.len() >= 2 {
            break;
        }
    }
    if lines.is_empty() {
        return None;
    }
    let joined = lines.join(" · ");
    let clipped: String = joined.chars().take(180).collect();
    if joined.chars().count() > 180 {
        Some(format!("{clipped}…"))
    } else {
        Some(clipped)
    }
}

fn build_result(release: GitHubRelease, current: &str, os: &str, arch: &str) -> UpdateCheckResult {
    let latest_version = release
        .tag_name
        .trim()
        .trim_start_matches(['v', 'V'])
        .to_string();
    let release_url = release
        .html_url
        .filter(|url| url.starts_with(ALLOWED_RELEASE_PREFIX))
        .unwrap_or_else(|| RELEASES_PAGE_URL.to_string());
    let download_url =
        select_asset_url(&release.assets, os, arch).unwrap_or_else(|| release_url.clone());
    UpdateCheckResult {
        current_version: current.to_string(),
        has_update: is_newer_version(current, &latest_version),
        latest_version,
        release_url,
        download_url,
        notes_summary: summarize_notes(release.body.as_deref()),
    }
}

#[tauri::command]
pub(crate) async fn check_for_updates(
    state: State<'_, AppState>,
) -> Result<UpdateCheckResult, String> {
    let client = state.client.clone();
    tauri::async_runtime::spawn_blocking(move || {
        let response = client
            .get(RELEASES_API_URL)
            .timeout(Duration::from_secs(8))
            .header("Accept", "application/vnd.github+json")
            .header("User-Agent", format!("PaperVocab/{CURRENT_VERSION}"))
            .send()
            .map_err(|_| "暂时无法连接更新服务器，请检查网络后重试".to_string())?;
        if !response.status().is_success() {
            return Err(format!(
                "检查更新失败（HTTP {}）",
                response.status().as_u16()
            ));
        }
        let release: GitHubRelease = response
            .json()
            .map_err(|_| "更新信息格式异常，请稍后再试".to_string())?;
        Ok(build_result(
            release,
            CURRENT_VERSION,
            std::env::consts::OS,
            std::env::consts::ARCH,
        ))
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn semver_comparison_handles_prefixes_and_prereleases() {
        assert!(is_newer_version("0.3.0", "v0.4.0"));
        assert!(is_newer_version("0.3.9", "0.4.0"));
        assert!(is_newer_version("0.4.0-beta.1", "0.4.0"));
        assert!(!is_newer_version("0.4.0", "0.4.0"));
        assert!(!is_newer_version("0.4.0", "0.3.9"));
        assert!(!is_newer_version("0.4.0", "0.4.0-rc.1"));
        assert!(!is_newer_version("0.4.0", "not-a-version"));
    }

    #[test]
    fn asset_selection_matches_platform_and_rejects_untrusted_domains() {
        let release = GitHubRelease {
            tag_name: "v0.4.0".into(),
            html_url: Some("https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0".into()),
            body: Some("## Highlights\n- Launch at login\n- Interactive onboarding\n".into()),
            assets: vec![
                GitHubAsset {
                    name: "PaperVocab_0.4.0_aarch64.dmg".into(),
                    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_aarch64.dmg".into(),
                },
                GitHubAsset {
                    name: "PaperVocab_0.4.0_x64.dmg".into(),
                    browser_download_url: "https://evil.example/PaperVocab_0.4.0_x64.dmg".into(),
                },
                GitHubAsset {
                    name: "PaperVocab_0.4.0_x64-setup.exe".into(),
                    browser_download_url: "https://github.com/DilzatAzat/PaperVocab/releases/download/v0.4.0/PaperVocab_0.4.0_x64-setup.exe".into(),
                },
            ],
        };
        let arm = build_result(
            GitHubRelease {
                tag_name: release.tag_name.clone(),
                html_url: release.html_url.clone(),
                body: release.body.clone(),
                assets: release
                    .assets
                    .iter()
                    .map(|a| GitHubAsset {
                        name: a.name.clone(),
                        browser_download_url: a.browser_download_url.clone(),
                    })
                    .collect(),
            },
            "0.3.0",
            "macos",
            "aarch64",
        );
        assert!(arm.has_update);
        assert!(arm.download_url.ends_with("_aarch64.dmg"));
        assert_eq!(
            arm.notes_summary.as_deref(),
            Some("Highlights · Launch at login")
        );

        let intel = build_result(
            GitHubRelease {
                tag_name: release.tag_name.clone(),
                html_url: release.html_url.clone(),
                body: None,
                assets: release
                    .assets
                    .iter()
                    .map(|a| GitHubAsset {
                        name: a.name.clone(),
                        browser_download_url: a.browser_download_url.clone(),
                    })
                    .collect(),
            },
            "0.3.0",
            "macos",
            "x86_64",
        );
        // Untrusted domain must fall back to the verified release page.
        assert_eq!(
            intel.download_url,
            "https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0"
        );

        let win = build_result(release, "0.3.0", "windows", "x86_64");
        assert!(win.download_url.ends_with("_x64-setup.exe"));
    }
}
