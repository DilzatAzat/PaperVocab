use crate::platform;
use std::path::Path;

pub const BACKGROUND_ARG: &str = "--background";

#[cfg(any(target_os = "macos", test))]
fn xml_escape(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    for ch in input.chars() {
        match ch {
            '&' => out.push_str("&amp;"),
            '<' => out.push_str("&lt;"),
            '>' => out.push_str("&gt;"),
            '"' => out.push_str("&quot;"),
            '\'' => out.push_str("&apos;"),
            _ => out.push(ch),
        }
    }
    out
}

#[cfg(any(target_os = "macos", test))]
pub(crate) fn launch_agent_plist(executable: &Path) -> String {
    let exe = xml_escape(&executable.to_string_lossy());
    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.papervocab.app</string>
  <key>ProgramArguments</key>
  <array>
    <string>{exe}</string>
    <string>{BACKGROUND_ARG}</string>
  </array>
  <key>RunAtLoad</key>
  <true/>
  <key>ProcessType</key>
  <string>Interactive</string>
</dict>
</plist>
"#
    )
}

#[cfg(any(target_os = "windows", test))]
pub(crate) fn windows_run_command(executable: &Path) -> String {
    let cleaned = executable.to_string_lossy().replace('"', "");
    format!("\"{cleaned}\" {BACKGROUND_ARG}")
}

#[cfg(target_os = "macos")]
mod imp {
    use super::launch_agent_plist;
    use std::path::PathBuf;

    const AGENT_FILE: &str = "com.papervocab.app.plist";

    fn agent_path() -> Result<PathBuf, String> {
        let home = std::env::var_os("HOME").ok_or("无法定位用户主目录")?;
        Ok(PathBuf::from(home)
            .join("Library")
            .join("LaunchAgents")
            .join(AGENT_FILE))
    }

    pub fn is_enabled() -> Result<bool, String> {
        Ok(agent_path()?.is_file())
    }

    pub fn set_enabled(enabled: bool) -> Result<bool, String> {
        let path = agent_path()?;
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            if let Some(parent) = path.parent() {
                std::fs::create_dir_all(parent).map_err(|e| e.to_string())?;
            }
            std::fs::write(&path, launch_agent_plist(&exe)).map_err(|e| e.to_string())?;
            Ok(true)
        } else {
            match std::fs::remove_file(&path) {
                Ok(()) => Ok(false),
                Err(err) if err.kind() == std::io::ErrorKind::NotFound => Ok(false),
                Err(err) => Err(err.to_string()),
            }
        }
    }
}

#[cfg(target_os = "windows")]
mod imp {
    use super::windows_run_command;
    use std::os::windows::ffi::OsStrExt;
    use windows::{
        core::{w, PCWSTR},
        Win32::{
            Foundation::{ERROR_FILE_NOT_FOUND, ERROR_SUCCESS},
            System::Registry::{
                RegCloseKey, RegCreateKeyExW, RegDeleteValueW, RegOpenKeyExW, RegQueryValueExW,
                RegSetValueExW, HKEY, HKEY_CURRENT_USER, KEY_QUERY_VALUE, KEY_SET_VALUE,
                REG_OPTION_NON_VOLATILE, REG_SZ,
            },
        },
    };

    struct RegKeyGuard(HKEY);
    impl Drop for RegKeyGuard {
        fn drop(&mut self) {
            unsafe {
                let _ = RegCloseKey(self.0);
            }
        }
    }

    const RUN_KEY: PCWSTR = w!("Software\\Microsoft\\Windows\\CurrentVersion\\Run");
    const VALUE_NAME: PCWSTR = w!("PaperVocab");

    pub fn is_enabled() -> Result<bool, String> {
        let mut handle = HKEY::default();
        let status = unsafe {
            RegOpenKeyExW(
                HKEY_CURRENT_USER,
                RUN_KEY,
                Some(0),
                KEY_QUERY_VALUE,
                &mut handle,
            )
        };
        if status == ERROR_FILE_NOT_FOUND {
            return Ok(false);
        }
        if status != ERROR_SUCCESS {
            return Err(format!("无法读取开机自启状态（错误码 {}）", status.0));
        }
        let _guard = RegKeyGuard(handle);
        let status = unsafe { RegQueryValueExW(handle, VALUE_NAME, None, None, None, None) };
        if status == ERROR_SUCCESS {
            Ok(true)
        } else if status == ERROR_FILE_NOT_FOUND {
            Ok(false)
        } else {
            Err(format!("无法读取开机自启配置（错误码 {}）", status.0))
        }
    }

    pub fn set_enabled(enabled: bool) -> Result<bool, String> {
        let mut handle = HKEY::default();
        let status = unsafe {
            RegCreateKeyExW(
                HKEY_CURRENT_USER,
                RUN_KEY,
                Some(0),
                PCWSTR::null(),
                REG_OPTION_NON_VOLATILE,
                KEY_SET_VALUE,
                None,
                &mut handle,
                None,
            )
        };
        if status != ERROR_SUCCESS {
            return Err(format!("无法更新开机自启设置（错误码 {}）", status.0));
        }
        let _guard = RegKeyGuard(handle);
        if enabled {
            let exe = std::env::current_exe().map_err(|e| e.to_string())?;
            let command = windows_run_command(&exe);
            let wide: Vec<u16> = std::ffi::OsStr::new(&command)
                .encode_wide()
                .chain(Some(0))
                .collect();
            let bytes: &[u8] =
                unsafe { std::slice::from_raw_parts(wide.as_ptr() as *const u8, wide.len() * 2) };
            let status =
                unsafe { RegSetValueExW(handle, VALUE_NAME, Some(0), REG_SZ, Some(bytes)) };
            if status != ERROR_SUCCESS {
                return Err(format!("写入开机自启失败（错误码 {}）", status.0));
            }
            Ok(true)
        } else {
            let status = unsafe { RegDeleteValueW(handle, VALUE_NAME) };
            if status == ERROR_SUCCESS || status == ERROR_FILE_NOT_FOUND {
                Ok(false)
            } else {
                Err(format!("取消开机自启失败（错误码 {}）", status.0))
            }
        }
    }
}

#[cfg(not(any(target_os = "macos", target_os = "windows")))]
mod imp {
    pub fn is_enabled() -> Result<bool, String> {
        Ok(false)
    }

    pub fn set_enabled(_enabled: bool) -> Result<bool, String> {
        Err("当前系统暂不支持开机自启".into())
    }
}

pub fn launched_in_background() -> bool {
    std::env::args().any(|arg| arg == BACKGROUND_ARG)
}

#[tauri::command]
pub(crate) fn get_autostart() -> Result<bool, String> {
    imp::is_enabled()
}

#[tauri::command]
pub(crate) fn set_autostart(window: tauri::WebviewWindow, enabled: bool) -> Result<bool, String> {
    platform::require_main_label(window.label())?;
    imp::set_enabled(enabled)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plist_escapes_special_characters_and_includes_background_arg() {
        let plist = launch_agent_plist(Path::new(
            "/Applications/Paper & Vocab's.app/Contents/MacOS/PaperVocab",
        ));
        assert!(plist.contains("<string>com.papervocab.app</string>"));
        assert!(plist.contains("Paper &amp; Vocab&apos;s.app"));
        assert!(plist.contains("<string>--background</string>"));
        assert!(plist.contains("<true/>"));
    }

    #[test]
    fn windows_run_command_quotes_path_and_strips_embedded_quotes() {
        let cmd = windows_run_command(Path::new(r#"C:\Program Files\PaperVocab\PaperVocab.exe"#));
        assert_eq!(
            cmd,
            r#""C:\Program Files\PaperVocab\PaperVocab.exe" --background"#
        );
    }
}
