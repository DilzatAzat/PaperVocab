use crate::platform;
use std::path::{Path, PathBuf};

const ALLOWED_EXTERNAL_PREFIXES: &[&str] = &[
    "https://github.com/DilzatAzat/PaperVocab",
    "https://dilzat.com/PaperVocab",
];

pub(crate) fn is_allowed_external_url(url: &str) -> bool {
    let trimmed = url.trim();
    if trimmed.is_empty() || trimmed.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return false;
    }
    ALLOWED_EXTERNAL_PREFIXES
        .iter()
        .any(|prefix| trimmed == *prefix || trimmed.starts_with(&format!("{prefix}/")))
}

#[tauri::command]
pub(crate) async fn pick_directory(window: tauri::WebviewWindow) -> Result<Option<String>, String> {
    platform::require_main_label(window.label())?;
    tauri::async_runtime::spawn_blocking(choose_directory)
        .await
        .map_err(|e| e.to_string())?
}

#[tauri::command]
pub(crate) async fn open_external_url(
    window: tauri::WebviewWindow,
    url: String,
) -> Result<(), String> {
    platform::require_main_label(window.label())?;
    let trimmed = url.trim().to_string();
    if !is_allowed_external_url(&trimmed) {
        return Err("仅允许打开 PaperVocab 官方发布与帮助页面".into());
    }
    tauri::async_runtime::spawn_blocking(move || open_url(&trimmed))
        .await
        .map_err(|e| e.to_string())?
}

#[cfg(target_os = "macos")]
fn choose_directory() -> Result<Option<String>, String> {
    use std::process::Command;
    let output = Command::new("/usr/bin/osascript")
        .args([
            "-e",
            r#"POSIX path of (choose folder with prompt "选择 Obsidian 笔记库文件夹")"#,
        ])
        .output()
        .map_err(|e| e.to_string())?;
    if output.status.success() {
        let raw = String::from_utf8_lossy(&output.stdout).trim().to_string();
        if raw.is_empty() {
            return Ok(None);
        }
        let cleaned = if raw.len() > 1 {
            raw.trim_end_matches('/').to_string()
        } else {
            raw
        };
        Ok(Some(cleaned))
    } else {
        let err = String::from_utf8_lossy(&output.stderr);
        if err.contains("-128") || err.contains("User canceled") {
            Ok(None)
        } else {
            Err("无法打开文件夹选择器".into())
        }
    }
}

#[cfg(target_os = "windows")]
fn choose_directory() -> Result<Option<String>, String> {
    use windows::Win32::{
        Foundation::ERROR_CANCELLED,
        System::Com::{
            CoCreateInstance, CoInitializeEx, CoTaskMemFree, CoUninitialize, CLSCTX_INPROC_SERVER,
            COINIT_APARTMENTTHREADED,
        },
        UI::Shell::{
            FileOpenDialog, IFileOpenDialog, FOS_FORCEFILESYSTEM, FOS_PICKFOLDERS,
            SIGDN_FILESYSPATH,
        },
    };

    struct ComGuard(bool);
    impl Drop for ComGuard {
        fn drop(&mut self) {
            if self.0 {
                unsafe { CoUninitialize() };
            }
        }
    }

    unsafe {
        let init = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let _guard = ComGuard(init.is_ok());
        let dialog: IFileOpenDialog = CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)
            .map_err(|e| format!("无法打开文件夹选择器：{e}"))?;
        let options = dialog.GetOptions().map_err(|e| e.to_string())?;
        dialog
            .SetOptions(options | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM)
            .map_err(|e| e.to_string())?;
        match dialog.Show(None) {
            Ok(()) => {}
            Err(err) if err.code() == windows::core::HRESULT::from_win32(ERROR_CANCELLED.0) => {
                return Ok(None);
            }
            Err(err) => return Err(format!("选择文件夹失败：{err}")),
        }
        let item = dialog.GetResult().map_err(|e| e.to_string())?;
        let ptr = item
            .GetDisplayName(SIGDN_FILESYSPATH)
            .map_err(|e| e.to_string())?;
        let path = ptr.to_string().map_err(|e| e.to_string());
        CoTaskMemFree(Some(ptr.0 as *const _));
        Ok(Some(path?))
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn choose_directory() -> Result<Option<String>, String> {
    Err("当前系统暂不支持原生文件夹选择器".into())
}

#[cfg(target_os = "macos")]
fn open_url(url: &str) -> Result<(), String> {
    use std::process::Command;
    let status = Command::new("/usr/bin/open")
        .arg(url)
        .status()
        .map_err(|e| e.to_string())?;
    if status.success() {
        Ok(())
    } else {
        Err("无法在浏览器中打开页面".into())
    }
}

#[cfg(target_os = "windows")]
fn open_url(url: &str) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows::{
        core::{w, PCWSTR},
        Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL},
    };
    let wide: Vec<u16> = std::ffi::OsStr::new(url)
        .encode_wide()
        .chain(Some(0))
        .collect();
    let result = unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            PCWSTR(wide.as_ptr()),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        )
    };
    if result.0 as isize > 32 {
        Ok(())
    } else {
        Err("无法在默认浏览器中打开页面".into())
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
fn open_url(_url: &str) -> Result<(), String> {
    Err("当前系统暂不支持打开外部链接".into())
}

pub(crate) fn local_path(path: &Path) -> Result<PathBuf, String> {
    if !path.is_absolute() || path.to_string_lossy().starts_with("//") {
        return Err("请选择本机绝对路径".into());
    }
    #[cfg(windows)]
    fn disk_path(path: &Path) -> bool {
        use std::path::{Component, Prefix};
        matches!(path.components().next(),Some(Component::Prefix(p)) if matches!(p.kind(), Prefix::Disk(_) | Prefix::VerbatimDisk(_)))
            && !path
                .components()
                .any(|c| matches!(c, Component::Normal(s) if s.to_string_lossy().contains(':')))
    }
    #[cfg(windows)]
    if !disk_path(path) {
        return Err("请选择本地磁盘路径".into());
    }
    let path = path.canonicalize().map_err(|e| e.to_string())?;
    #[cfg(windows)]
    if !disk_path(&path) {
        return Err("请选择本地磁盘路径".into());
    }
    Ok(path)
}

pub(crate) fn local_pdf(path: &Path) -> Result<PathBuf, String> {
    let path = local_path(path)?;
    if !path.is_file()
        || !path
            .extension()
            .is_some_and(|ext| ext.eq_ignore_ascii_case("pdf"))
    {
        return Err("请选择存在的本地 PDF 文件".into());
    }
    Ok(path)
}

#[tauri::command]
pub(crate) async fn open_encounter_source(
    source_path: String,
    source_page: Option<i64>,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || {
        open_pdf(&local_pdf(Path::new(&source_path))?, source_page)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(target_os = "macos")]
fn open_pdf(path: &Path, page: Option<i64>) -> Result<(), String> {
    use std::process::Command;
    let status = Command::new("/usr/bin/open")
        .args(["-b", "com.apple.Preview"])
        .arg(path)
        .status()
        .map_err(|e| e.to_string())?;
    if !status.success() {
        return Err("无法打开预览".into());
    }
    let Some(page) = page.filter(|p| *p > 0) else {
        return Ok(());
    };
    // Fixed script, dynamic values are argv. Check the actual front document
    // and sheet before sending the page number to Preview.
    const GO_TO: &str = r#"use framework "Foundation"
on run argv
    set fileURL to current application's NSURL's fileURLWithPath:(item 1 of argv)
    set expectedURL to (fileURL's absoluteString()) as text
    tell application "System Events" to tell process "Preview"
        repeat 40 times
            if frontmost and (exists front window) then
                if (value of attribute "AXDocument" of front window) is expectedURL then exit repeat
            end if
            delay 0.1
        end repeat
        if not frontmost or (value of attribute "AXDocument" of front window) is not expectedURL then error "Document changed"
        keystroke "g" using {command down, option down}
        repeat 20 times
            if exists sheet 1 of front window then exit repeat
            delay 0.1
        end repeat
        if not frontmost or (value of attribute "AXDocument" of front window) is not expectedURL then error "Document changed"
        set value of text field 1 of sheet 1 of front window to item 2 of argv
        key code 36
    end tell
end run"#;
    let output = Command::new("/usr/bin/osascript")
        .args(["-e", GO_TO, "--"])
        .arg(path)
        .arg(page.to_string())
        .output()
        .map_err(|e| e.to_string())?;
    if output.status.success() {
        Ok(())
    } else {
        Err("PDF 已打开，无法跳页；请检查自动化与辅助功能授权".into())
    }
}

#[cfg(target_os = "windows")]
fn open_pdf(path: &Path, _page: Option<i64>) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    use windows::{
        core::{w, PCWSTR},
        Win32::UI::{Shell::ShellExecuteW, WindowsAndMessaging::SW_SHOWNORMAL},
    };
    let wide: Vec<_> = path.as_os_str().encode_wide().chain(Some(0)).collect();
    let result = unsafe {
        ShellExecuteW(
            None,
            w!("open"),
            PCWSTR(wide.as_ptr()),
            PCWSTR::null(),
            PCWSTR::null(),
            SW_SHOWNORMAL,
        )
    };
    if result.0 as isize > 32 {
        Ok(())
    } else {
        Err("无法使用默认阅读器打开 PDF".into())
    }
}

#[cfg(test)]
mod tests {
    use super::is_allowed_external_url;

    #[test]
    fn external_url_allowlist_accepts_official_pages_and_blocks_others() {
        assert!(is_allowed_external_url(
            "https://github.com/DilzatAzat/PaperVocab/releases/tag/v0.4.0"
        ));
        assert!(is_allowed_external_url("https://dilzat.com/PaperVocab/"));
        assert!(!is_allowed_external_url(
            "https://github.com/DilzatAzat/PaperVocab.evil.com/x"
        ));
        assert!(!is_allowed_external_url("file:///etc/passwd"));
        assert!(!is_allowed_external_url(
            "https://github.com/DilzatAzat/PaperVocab/releases\nopen /bin/sh"
        ));
    }
}
