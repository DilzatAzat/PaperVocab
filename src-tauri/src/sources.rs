use std::path::{Path, PathBuf};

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
