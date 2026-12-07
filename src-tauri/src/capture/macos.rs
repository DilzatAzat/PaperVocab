use super::{is_new_text, should_restore};

use core_foundation::{
    base::{CFRange, CFType, CFTypeRef, TCFType},
    boolean::CFBoolean,
    dictionary::CFDictionary,
    number::CFNumber,
    string::{CFString, CFStringRef},
};
use core_graphics::{
    event::{CGEvent, CGEventFlags},
    event_source::{CGEventSource, CGEventSourceStateID},
};
use objc2::{
    rc::{autoreleasepool, Retained},
    runtime::ProtocolObject,
};
use objc2_app_kit::{NSPasteboard, NSPasteboardItem, NSPasteboardTypeString, NSPasteboardWriting};
use objc2_foundation::NSArray;
use std::{
    ffi::c_void,
    ptr, thread,
    time::{Duration, Instant},
};

// Public Accessibility APIs. Their Create/Copy results follow CF ownership rules.
#[link(name = "ApplicationServices", kind = "framework")]
extern "C" {
    fn AXIsProcessTrusted() -> u8;
    fn AXIsProcessTrustedWithOptions(options: *const c_void) -> u8;
    static kAXTrustedCheckOptionPrompt: CFStringRef;
    fn AXUIElementCreateSystemWide() -> CFTypeRef;
    fn AXUIElementCopyAttributeValue(
        element: CFTypeRef,
        attribute: CFStringRef,
        value: *mut CFTypeRef,
    ) -> i32;
    fn AXUIElementGetPid(element: CFTypeRef, pid: *mut i32) -> i32;
    fn AXUIElementSetMessagingTimeout(element: CFTypeRef, timeout: f32) -> i32;
    fn AXUIElementCopyParameterizedAttributeValue(
        element: CFTypeRef,
        attribute: CFStringRef,
        parameter: CFTypeRef,
        value: *mut CFTypeRef,
    ) -> i32;
    fn AXValueGetTypeID() -> usize;
    fn AXValueGetValue(value: CFTypeRef, kind: u32, output: *mut c_void) -> u8;
    fn AXValueCreate(kind: u32, value: *const c_void) -> CFTypeRef;
    fn AXUIElementGetTypeID() -> usize;
}

#[link(name = "CoreGraphics", kind = "framework")]
extern "C" {
    fn CGEventSourceKeyState(state_id: i32, key: u16) -> bool;
}

pub fn accessibility_granted() -> bool {
    // This query does not display a permission dialog.
    unsafe { AXIsProcessTrusted() != 0 }
}

pub fn request_accessibility() -> bool {
    let prompt_key = unsafe { CFString::wrap_under_get_rule(kAXTrustedCheckOptionPrompt) };
    let options = CFDictionary::from_CFType_pairs(&[(prompt_key, CFBoolean::true_value())]);
    unsafe { AXIsProcessTrustedWithOptions(options.as_concrete_TypeRef().cast()) != 0 }
}

pub struct Source {
    pid: i32,
    system: CFType,
    application: CFType,
    window: Option<CFType>,
}

fn owned_ax(value: CFTypeRef) -> Result<CFType, String> {
    if value.is_null() {
        return Err("无法读取阅读器焦点，请重新选择后取词".into());
    }
    // Each input is exclusively a Create/Copy-owned reference, released by CFType.
    let value = unsafe { CFType::wrap_under_create_rule(value) };
    if value.type_of() != unsafe { AXUIElementGetTypeID() } {
        return Err("阅读器没有可访问的选区窗口，请使用手动收词".into());
    }
    unsafe { AXUIElementSetMessagingTimeout(value.as_CFTypeRef(), 0.2) };
    Ok(value)
}

fn attribute(element: &CFType, name: &str) -> Option<CFType> {
    let name = CFString::new(name);
    let mut value = ptr::null();
    let error = unsafe {
        AXUIElementCopyAttributeValue(
            element.as_CFTypeRef(),
            name.as_concrete_TypeRef(),
            &mut value,
        )
    };
    if error != 0 || value.is_null() {
        return None;
    }
    // AX Copy returns a retained CF object, whose concrete type varies by attribute.
    Some(unsafe { CFType::wrap_under_create_rule(value) })
}

fn ax_element(element: &CFType, name: &str) -> Option<CFType> {
    let value =
        attribute(element, name).filter(|v| v.type_of() == unsafe { AXUIElementGetTypeID() })?;
    unsafe { AXUIElementSetMessagingTimeout(value.as_CFTypeRef(), 0.2) };
    Some(value)
}

fn ax_string(element: &CFType, name: &str) -> Option<String> {
    attribute(element, name)?
        .downcast::<CFString>()
        .map(|s| s.to_string())
        .filter(|s| !s.trim().is_empty())
}

fn pid(application: &CFType) -> Option<i32> {
    let mut pid = 0;
    (unsafe { AXUIElementGetPid(application.as_CFTypeRef(), &mut pid) } == 0 && pid > 0)
        .then_some(pid)
}

pub fn foreground() -> Result<Source, String> {
    if !accessibility_granted() {
        return Err("取词需要辅助功能权限；请在 PaperVocab 设置中授权后重试".into());
    }
    let system = owned_ax(unsafe { AXUIElementCreateSystemWide() })?;
    let application = ax_element(&system, "AXFocusedApplication").ok_or("无法读取前台阅读器")?;
    let pid = pid(&application).ok_or("无法识别阅读器，请重新选择后取词")?;
    let window = ax_element(&application, "AXFocusedWindow");
    Ok(Source {
        pid,
        system,
        application,
        window,
    })
}

fn same_source(source: &Source) -> bool {
    let Some(app) = ax_element(&source.system, "AXFocusedApplication") else {
        return false;
    };
    if pid(&app) != Some(source.pid) {
        return false;
    }
    match (&source.window, ax_element(&app, "AXFocusedWindow")) {
        (Some(old), Some(current)) => old == &current,
        _ => true,
    }
}

fn sequence() -> isize {
    NSPasteboard::generalPasteboard().changeCount()
}

type ClipboardSnapshot = Retained<NSArray<ProtocolObject<dyn NSPasteboardWriting>>>;

fn snapshot() -> Result<ClipboardSnapshot, String> {
    let board = NSPasteboard::generalPasteboard();
    let mut copies = Vec::new();
    let mut bytes = 0usize;
    if let Some(items) = board.pasteboardItems() {
        for item in items.iter() {
            let copy = NSPasteboardItem::new();
            for kind in item.types().iter() {
                let data = item
                    .dataForType(&kind)
                    .ok_or("当前剪贴板内容无法备份，请使用手动收词")?;
                bytes = bytes.saturating_add(data.length());
                if bytes > 16 * 1024 * 1024 {
                    return Err("剪贴板超过 16 MiB，请使用手动收词".into());
                }
                if !copy.setData_forType(&data, &kind) {
                    return Err("无法保留原剪贴板格式，请使用手动收词".into());
                }
            }
            copies.push(ProtocolObject::from_retained(copy));
        }
    } else if board.types().is_some_and(|types| types.count() > 0) {
        return Err("无法读取原剪贴板项目，请使用手动收词".into());
    }
    Ok(NSArray::from_retained_slice(&copies))
}

fn restore(previous: ClipboardSnapshot, expected: isize) -> Result<(), String> {
    let board = NSPasteboard::generalPasteboard();
    if !should_restore(expected, board.changeCount()) {
        return Ok(());
    }
    let cleared = board.clearContents();
    if previous.count() > 0
        && should_restore(cleared, board.changeCount())
        && !board.writeObjects(&previous)
    {
        return Err("无法恢复原剪贴板，请重新取词".into());
    }
    Ok(())
}

fn command_copy(pid: i32) -> Result<(), String> {
    let source = CGEventSource::new(CGEventSourceStateID::Private)
        .map_err(|_| "系统无法创建复制事件，请稍后重试")?;
    // Create every event before posting any, so allocation failure cannot leave a
    // synthetic Command key held. C=8, left Command=55 in Apple's virtual key map.
    let events = [(55, true), (8, true), (8, false), (55, false)]
        .into_iter()
        .map(|(key, down)| {
            CGEvent::new_keyboard_event(source.clone(), key, down)
                .map_err(|_| "系统无法创建复制事件，请稍后重试".to_string())
        })
        .collect::<Result<Vec<_>, _>>()?;
    for (index, event) in events.iter().enumerate() {
        event.set_flags(if index < 3 {
            CGEventFlags::CGEventFlagCommand
        } else {
            CGEventFlags::empty()
        });
        event.post_to_pid(pid);
        if index + 1 < events.len() {
            thread::sleep(Duration::from_millis(10));
        }
    }
    Ok(())
}

fn sentence_for_selection(element: &CFType, text: &str) -> Option<String> {
    // AX ranges use UTF-16 code units, including surrogate pairs.
    const CF_RANGE: u32 = 4;
    let value = attribute(element, "AXSelectedTextRange")?;
    if value.type_of() != unsafe { AXValueGetTypeID() } {
        return None;
    }
    let mut range = CFRange {
        location: 0,
        length: 0,
    };
    if unsafe { AXValueGetValue(value.as_CFTypeRef(), CF_RANGE, (&raw mut range).cast()) } == 0
        || range.location < 0
        || !(1..=4096).contains(&range.length)
    {
        return None;
    }
    let total = isize::try_from(
        attribute(element, "AXNumberOfCharacters")?
            .downcast::<CFNumber>()?
            .to_i64()?,
    )
    .ok()?;
    let end = range.location.checked_add(range.length)?;
    if end > total {
        return None;
    }
    let left = range.location.saturating_sub(280).max(0);
    let right = end.saturating_add(280).min(total);
    let window = CFRange {
        location: left,
        length: right - left,
    };
    let ptr = unsafe { AXValueCreate(CF_RANGE, (&raw const window).cast()) };
    if ptr.is_null() {
        return None;
    }
    let parameter = unsafe { CFType::wrap_under_create_rule(ptr) };
    let name = CFString::new("AXStringForRange");
    let mut result = ptr::null();
    if unsafe {
        AXUIElementCopyParameterizedAttributeValue(
            element.as_CFTypeRef(),
            name.as_concrete_TypeRef(),
            parameter.as_CFTypeRef(),
            &mut result,
        )
    } != 0
        || result.is_null()
    {
        return None;
    }
    let string = unsafe { CFType::wrap_under_create_rule(result) }
        .downcast::<CFString>()?
        .to_string();
    let units: Vec<_> = string.encode_utf16().collect();
    let start = (range.location - left) as usize;
    let stop = (end - left) as usize;
    if String::from_utf16(units.get(start..stop)?).ok()? != text {
        return None;
    }
    super::sentence_at(
        &String::from_utf16(units.get(..start)?).ok()?,
        text,
        &String::from_utf16(units.get(stop..)?).ok()?,
        left == 0,
        right == total,
    )
}

pub fn selection(source: Source) -> Result<super::Selection, String> {
    autoreleasepool(|_| {
        let selected = ax_element(&source.system, "AXFocusedUIElement")
            .filter(|e| pid(e) == Some(source.pid))
            .and_then(|e| {
                let text = ax_string(&e, "AXSelectedText")?;
                let sentence = sentence_for_selection(&e, &text);
                Some((text, sentence, "ax"))
            });
        let (text, source_sentence, capture_method) = match selected {
            Some(result) => result,
            None => (selection_inner(&source)?, None, "clipboard"),
        };
        if !same_source(&source) {
            return Err("取词期间阅读器焦点已改变".into());
        }
        Ok(super::Selection {
            text,
            source_sentence,
            capture_method,
            source_app: ax_string(&source.application, "AXTitle"),
            source_title: source.window.as_ref().and_then(|w| ax_string(w, "AXTitle")),
        })
    })
}

fn selection_inner(source: &Source) -> Result<String, String> {
    let deadline = Instant::now() + Duration::from_secs(2);
    // Read the physical HID state, including both sides of every modifier.
    while [54, 55, 56, 60, 58, 61, 59, 62]
        .iter()
        .any(|key| unsafe { CGEventSourceKeyState(1, *key) })
    {
        if Instant::now() >= deadline {
            return Err("请松开快捷键后再试".into());
        }
        thread::sleep(Duration::from_millis(15));
    }
    if !same_source(source) {
        return Err("阅读器焦点已改变，请重新选择后取词".into());
    }
    let before = sequence();
    let previous = snapshot()?;
    if sequence() != before {
        return Err("剪贴板已变化，请重新取词".into());
    }
    if !same_source(source) {
        return Err("阅读器焦点已改变，请重新选择后取词".into());
    }
    command_copy(source.pid)?;
    let mut copied_sequence = None;
    let deadline = Instant::now() + Duration::from_millis(900);
    loop {
        if !same_source(source) {
            return Err("取词期间阅读器焦点已改变".into());
        }
        let current = sequence();
        if current != before {
            if copied_sequence.is_some_and(|observed| observed != current) {
                return Err("剪贴板再次变化，请重新取词".into());
            }
            copied_sequence = Some(current);
            if let Some(text) =
                NSPasteboard::generalPasteboard().stringForType(unsafe { NSPasteboardTypeString })
            {
                let text = text.to_string();
                let after = sequence();
                if after != current {
                    return Err("剪贴板再次变化，请重新取词".into());
                }
                if !is_new_text(before, after, &text) {
                    restore(previous, after)?;
                    return Err("选区没有文字".into());
                }
                restore(previous, after)?;
                return Ok(text);
            }
        }
        if Instant::now() >= deadline {
            if let Some(copied) = copied_sequence {
                restore(previous, copied)?;
                return Err("选区未提供可复制的文字".into());
            }
            return Err(
                "没有新的可复制文本；请确认辅助功能授权和选区，扫描 PDF 暂不支持取词".into(),
            );
        }
        thread::sleep(Duration::from_millis(20));
    }
}
