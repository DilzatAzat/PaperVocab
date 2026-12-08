use crate::{AppState, Encounter, Word};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow};

#[derive(Clone, Debug, Serialize)]
pub(crate) struct CaptureEvent {
    pub capture_id: u64,
    #[serde(skip_serializing_if = "Option::is_none")]
    word_id: Option<i64>,
    original: String,
    status: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub message: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    word: Option<Word>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_app: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_sentence: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_path: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_page: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub recent_encounters: Option<Vec<Encounter>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub distinct_sources: Option<i64>,
}

impl CaptureEvent {
    pub fn update(
        &self,
        status: &'static str,
        word: Option<&Word>,
        message: Option<String>,
    ) -> Self {
        let mut event = self.clone();
        event.status = status;
        event.message = message;
        if let Some(word) = word {
            event.word_id = Some(word.id);
            event.original.clone_from(&word.original);
            event.word = Some(word.clone());
        }
        event
    }
}

#[derive(Default)]
pub(crate) struct PopupState {
    next_id: u64,
    active_capture_id: Option<u64>,
    popup_dismissed: bool,
    latest: Option<CaptureEvent>,
    shown: bool,
}
impl PopupState {
    pub fn begin(&mut self, popup: bool) -> CaptureEvent {
        self.next_id += 1;
        let event = CaptureEvent {
            capture_id: self.next_id,
            word_id: None,
            original: String::new(),
            status: "loading",
            message: None,
            word: None,
            source_app: None,
            source_title: None,
            source_sentence: None,
            recent_encounters: None,
            source_path: None,
            source_page: None,
            distinct_sources: None,
        };
        if popup {
            self.active_capture_id = Some(event.capture_id);
            self.popup_dismissed = false;
            self.shown = false;
            self.latest = Some(event.clone());
        }
        event
    }
    pub fn for_retry(&mut self, word_id: i64) -> CaptureEvent {
        if let Some(event) = self.latest.as_ref().filter(|e| e.word_id == Some(word_id)) {
            return event.clone();
        }
        self.begin(false)
    }
    fn should_show(&self, id: u64) -> bool {
        self.active_capture_id == Some(id) && !self.popup_dismissed && !self.shown
    }
    fn record(&mut self, event: &CaptureEvent) {
        if self.active_capture_id == Some(event.capture_id) {
            self.latest = Some(event.clone());
        }
    }
}

pub(crate) fn publish(app: &AppHandle, mut event: CaptureEvent) {
    let state = app.state::<AppState>();
    if let Some(word) = event.word.as_ref() {
        event.distinct_sources = word.distinct_sources;
        if let Ok(db) = state.db.lock() {
            event.recent_encounters = crate::encounter_rows(&db, Some(word.id), None, 3).ok();
        }
    }
    let (is_active, show) = {
        let mut popup = state.popup.lock().expect("popup state");
        popup.record(&event);
        (
            popup.active_capture_id == Some(event.capture_id),
            popup.should_show(event.capture_id),
        )
    };
    // Non-popup translations still refresh the library, without replacing a capture snapshot.
    if is_active {
        let _ = app.emit("capture-status", &event);
    } else {
        let _ = app.emit_to("main", "capture-status", &event);
    }
    if show {
        let handle = app.clone();
        let _ = app.run_on_main_thread(move || {
            if let Err(error) = present_current(&handle, event.capture_id) {
                eprintln!("PaperVocab popup: {error}");
            }
        });
    }
}

fn present_current(app: &AppHandle, id: u64) -> Result<(), String> {
    let state = app.state::<AppState>();
    // All native show/hide operations execute on the event loop. Recheck the ID
    // there: a queued show from an older capture must not undo a dismissal.
    if !state
        .popup
        .lock()
        .map_err(|_| "浮窗状态不可用")?
        .should_show(id)
    {
        return Ok(());
    }
    let window = app.get_webview_window("capture").ok_or("取词浮窗不可用")?;
    present(&window)?;
    let mut popup = state.popup.lock().map_err(|_| "浮窗状态不可用")?;
    if popup.active_capture_id == Some(id) {
        popup.shown = true;
    }
    Ok(())
}

// Coordinates increase toward the right/bottom. Prefer after the cursor,
// flip to the opposite side near the edge, then clamp to the work area.
fn adjacent(cursor: f64, origin: f64, extent: f64, size: f64, gap: f64) -> f64 {
    let end = origin + extent;
    let start = if cursor + gap + size <= end {
        cursor + gap
    } else {
        cursor - size - gap
    };
    start.clamp(origin, (end - size).max(origin))
}

#[cfg(target_os = "macos")]
mod macos {
    use super::*;
    use objc2::{rc::Retained, MainThreadMarker, MainThreadOnly};
    use objc2_app_kit::{
        NSApplication, NSBackingStoreType, NSColor, NSEvent, NSEventType, NSFloatingWindowLevel,
        NSPanel, NSScreen, NSWindow, NSWindowCollectionBehavior as Behavior, NSWindowStyleMask,
    };
    use std::cell::OnceCell;

    // NSPanel's nonactivating style must be chosen at creation. Keep Tauri's
    // hidden host alive for IPC and move its existing Wry view (not a second
    // webview) into the panel. AppKit objects never leave the main thread.
    thread_local! { static PANEL: OnceCell<Retained<NSPanel>> = const { OnceCell::new() }; }

    fn panel(window: &WebviewWindow, mtm: MainThreadMarker) -> Result<Retained<NSPanel>, String> {
        PANEL.with(|slot| {
            if let Some(panel) = slot.get() {
                return Ok(panel.clone());
            }
            let ptr = window.ns_window().map_err(|e| e.to_string())?;
            let host = unsafe { ptr.cast::<NSWindow>().as_ref() }.ok_or("取词浮窗不可用")?;
            let content = host.contentView().ok_or("取词浮窗尚未初始化")?;
            let panel = NSPanel::initWithContentRect_styleMask_backing_defer(
                NSPanel::alloc(mtm),
                content.bounds(),
                NSWindowStyleMask::NonactivatingPanel,
                NSBackingStoreType::Buffered,
                false,
            );
            panel.setFloatingPanel(true);
            panel.setBecomesKeyOnlyIfNeeded(true);
            panel.setHidesOnDeactivate(false);
            panel.setHasShadow(true);
            panel.setOpaque(false);
            panel.setBackgroundColor(Some(&NSColor::clearColor()));
            // The retained reference owns the panel for the event loop lifetime.
            unsafe {
                panel.setReleasedWhenClosed(false);
            }
            host.setContentView(None);
            panel.setContentView(Some(&content));
            content.setWantsLayer(true);
            if let Some(layer) = content.layer() {
                layer.setCornerRadius(16.0);
                layer.setMasksToBounds(true);
            }
            panel.invalidateShadow();
            slot.set(panel.clone()).map_err(|_| "取词浮窗重复初始化")?;
            Ok(panel)
        })
    }

    pub(super) fn hide() {
        PANEL.with(|slot| {
            if let Some(panel) = slot.get() {
                panel.orderOut(None);
            }
        });
    }

    pub(super) fn drag() -> Result<(), String> {
        let mtm = MainThreadMarker::new().ok_or("需要主线程拖动浮窗")?;
        PANEL.with(|slot| {
            let panel = slot.get().ok_or("浮窗尚未显示")?;
            if let Some(event) = NSApplication::sharedApplication(mtm).currentEvent() {
                if event.windowNumber() == panel.windowNumber()
                    && matches!(
                        event.r#type(),
                        NSEventType::LeftMouseDown | NSEventType::LeftMouseDragged
                    )
                {
                    panel.performWindowDragWithEvent(&event);
                }
            }
            Ok(())
        })
    }

    pub(super) fn present(window: &WebviewWindow) -> Result<(), String> {
        let mtm = MainThreadMarker::new().ok_or("浮窗需要在主线程显示")?;
        let native = panel(window, mtm)?;
        let cursor = NSEvent::mouseLocation();
        let screens = NSScreen::screens(mtm);
        if let Some(screen) = screens.iter().find(|s| {
            let f = s.frame();
            cursor.x >= f.origin.x
                && cursor.x < f.origin.x + f.size.width
                && cursor.y >= f.origin.y
                && cursor.y < f.origin.y + f.size.height
        }) {
            let work = screen.visibleFrame();
            let size = native.frame().size;
            let x = adjacent(cursor.x, work.origin.x, work.size.width, size.width, 12.);
            let y = -adjacent(
                -cursor.y,
                -work.origin.y - work.size.height,
                work.size.height,
                size.height,
                16.,
            );
            let mut top_left = cursor;
            top_left.x = x;
            top_left.y = y;
            native.setFrameTopLeftPoint(top_left);
        }
        native.setCollectionBehavior(
            (native.collectionBehavior()
                & !(Behavior::FullScreenPrimary
                    | Behavior::FullScreenNone
                    | Behavior::MoveToActiveSpace))
                | Behavior::CanJoinAllSpaces
                | Behavior::FullScreenAuxiliary,
        );
        native.setLevel(NSFloatingWindowLevel);
        native.orderFrontRegardless();
        native.invalidateShadow();
        Ok(())
    }
}

#[cfg(target_os = "macos")]
use macos::present;

#[tauri::command]
pub(crate) fn start_capture_drag(window: WebviewWindow) -> Result<(), String> {
    if window.label() != "capture" {
        return Err("仅取词浮窗可调用此操作".into());
    }
    #[cfg(target_os = "macos")]
    {
        macos::drag()
    }
    #[cfg(target_os = "windows")]
    {
        window.start_dragging().map_err(|e| e.to_string())
    }
}

#[cfg(target_os = "windows")]
fn present(window: &WebviewWindow) -> Result<(), String> {
    use windows::Win32::{
        Foundation::{HWND, POINT},
        UI::WindowsAndMessaging::{
            GetCursorPos, SetWindowPos, HWND_TOPMOST, SWP_NOACTIVATE, SWP_NOSIZE, SWP_SHOWWINDOW,
        },
    };
    let mut cursor = POINT::default();
    unsafe { GetCursorPos(&mut cursor) }.map_err(|e| e.to_string())?;
    let monitor = window
        .monitor_from_point(cursor.x as f64, cursor.y as f64)
        .map_err(|e| e.to_string())?
        .ok_or("无法获取光标显示器")?;
    let work = monitor.work_area();
    let scale = monitor.scale_factor();
    let size = window
        .outer_size()
        .map_err(|e| e.to_string())?
        .to_logical::<f64>(window.scale_factor().map_err(|e| e.to_string())?);
    let x = adjacent(
        cursor.x as f64,
        work.position.x as f64,
        work.size.width as f64,
        size.width * scale,
        12. * scale,
    );
    let y = adjacent(
        cursor.y as f64,
        work.position.y as f64,
        work.size.height as f64,
        size.height * scale,
        16. * scale,
    );
    let hwnd = window.hwnd().map_err(|e| e.to_string())?;
    unsafe {
        SetWindowPos(
            HWND(hwnd.0),
            Some(HWND_TOPMOST),
            x.round() as i32,
            y.round() as i32,
            0,
            0,
            SWP_NOACTIVATE | SWP_NOSIZE | SWP_SHOWWINDOW,
        )
    }
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub(crate) fn get_latest_capture(state: State<'_, AppState>) -> Option<CaptureEvent> {
    state.popup.lock().ok()?.latest.clone()
}

#[tauri::command]
pub(crate) fn dismiss_capture_popup(
    app: AppHandle,
    state: State<'_, AppState>,
) -> Result<(), String> {
    state
        .popup
        .lock()
        .map_err(|_| "浮窗状态不可用")?
        .popup_dismissed = true;
    #[cfg(target_os = "macos")]
    macos::hide();
    app.get_webview_window("capture")
        .ok_or("取词浮窗不可用")?
        .hide()
        .map_err(|e| e.to_string())
}

// Synchronous commands run on the Tauri event loop. Legacy callers may still
// request a show; they obey the same capture ID and dismissal rules.
#[tauri::command]
pub(crate) fn show_capture_window(
    app: AppHandle,
    window: WebviewWindow,
    state: State<'_, AppState>,
) -> Result<(), String> {
    crate::platform::require_main_label(window.label())?;
    let id = {
        let mut popup = state.popup.lock().map_err(|_| "浮窗状态不可用")?;
        match popup.active_capture_id {
            Some(id) => id,
            None => popup.begin(true).capture_id,
        }
    };
    present_current(&app, id)
}

#[tauri::command]
pub(crate) fn open_main_window(app: AppHandle, word_id: Option<i64>) -> Result<(), String> {
    let main = app.get_webview_window("main").ok_or("主窗口不可用")?;
    main.unminimize().map_err(|e| e.to_string())?;
    main.show().map_err(|e| e.to_string())?;
    main.set_focus().map_err(|e| e.to_string())?;
    if let Some(id) = word_id {
        main.emit_to("main", "focus-word", serde_json::json!({"word_id":id}))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn late_completion_keeps_dismissal_and_newer_snapshot() {
        let mut s = PopupState::default();
        let first = s.begin(true);
        s.popup_dismissed = true;
        s.record(&first.update("translated", None, None));
        assert!(!s.should_show(first.capture_id));
        let next = s.begin(true);
        let manual = s.begin(false);
        s.record(&manual);
        s.record(&first);
        assert_eq!(s.latest.unwrap().capture_id, next.capture_id);
    }
    #[test]
    fn capture_event_wire_fields_and_retry_identity() {
        let mut s = PopupState::default();
        let mut event = s.begin(true);
        event.word_id = Some(12);
        event.original = "robust".into();
        event.source_app = Some("Preview".into());
        event.source_title = Some("paper.pdf".into());
        let failed = event.update("failed", None, Some("offline".into()));
        s.record(&failed);
        assert_eq!(
            serde_json::to_value(&failed).unwrap(),
            serde_json::json!({
                "capture_id":1,"word_id":12,"original":"robust","source_app":"Preview",
                "source_title":"paper.pdf","status":"failed","message":"offline"
            })
        );
        assert_eq!(s.for_retry(12).capture_id, 1);
        assert_ne!(s.for_retry(24).capture_id, 1);
        assert_eq!(s.latest.unwrap().word_id, Some(12));
    }
    #[test]
    fn clamps_to_work_area_including_negative_origins() {
        assert_eq!(adjacent(-100., -1200., 1200., 420., 12.), -532.);
        assert_eq!(adjacent(10., 0., 300., 420., 12.), 0.);
        assert_eq!(adjacent(20., 0., 800., 420., 12.), 32.);
    }
}
