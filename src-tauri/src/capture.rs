pub struct Selection {
    pub text: String,
    pub source_sentence: Option<String>,
    pub capture_method: &'static str,
    pub source_app: Option<String>,
    pub source_title: Option<String>,
}

impl Selection {
    pub fn manual(text: String, source_sentence: Option<String>) -> Self {
        Self {
            text,
            source_sentence,
            source_app: None,
            source_title: None,
            capture_method: "manual",
        }
    }
}

#[cfg(target_os = "windows")]
mod windows;
#[cfg(target_os = "windows")]
pub use windows::{foreground, selection};

#[cfg(target_os = "macos")]
mod macos;
#[cfg(target_os = "macos")]
pub use macos::{accessibility_granted, foreground, request_accessibility, selection};

// Windows uses a wrapping u32 sequence; macOS uses an NSInteger change count.
// Only equality matters, so neither platform may accept unchanged clipboard text.
fn is_new_text<T: PartialEq>(before: T, after: T, text: &str) -> bool {
    before != after && !text.trim().is_empty()
}

fn should_restore<T: PartialEq>(expected_sequence: T, current_sequence: T) -> bool {
    expected_sequence == current_sequence
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn old_clipboard_is_never_accepted() {
        assert!(!is_new_text(10_u32, 10, "old text"));
        assert!(!is_new_text(10_u32, 11, "  "));
        assert!(is_new_text(u32::MAX, 0, "new selection"));
        assert!(!is_new_text(10_isize, 10, "old macOS text"));
        assert!(is_new_text(isize::MAX, isize::MIN, "new macOS selection"));
    }

    #[test]
    fn clipboard_is_restored_only_when_sequence_is_stable() {
        assert!(should_restore(22_u32, 22));
        assert!(!should_restore(22_u32, 23));
        // Never truncate macOS counters to Windows' u32 representation.
        assert!(!should_restore(22_i64, 22 + (1_i64 << 32)));
    }
}

#[cfg(any(target_os = "macos", test))]
fn sentence_at(
    before: &str,
    selected: &str,
    after: &str,
    at_start: bool,
    at_end: bool,
) -> Option<String> {
    let full = format!("{before}{selected}{after}");
    let mut start = at_start.then_some(0);
    let mut stop = at_end.then_some(full.len());
    for (index, c) in full.char_indices() {
        let end = index + c.len_utf8();
        let tail = &full[end..];
        if !matches!(c, '。' | '？' | '！')
            && !(matches!(c, '.' | '?' | '!')
                && tail.chars().next().is_none_or(char::is_whitespace))
        {
            continue;
        }
        if end <= before.len() {
            start = Some(end)
        }
        if end >= before.len() + selected.len() {
            stop = Some(end);
            break;
        }
    }
    let sentence = full
        .get(start?..stop?)?
        .replace("-\r\n", "")
        .replace("-\n", "")
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ");
    (!sentence.is_empty()).then_some(sentence)
}

#[cfg(test)]
mod sentence_tests {
    use super::*;
    #[test]
    fn sentence_uses_exact_selection_and_rejects_clipped_edges() {
        assert_eq!(
            sentence_at(
                "Old robust. Our hy-\nphenated ",
                "robust",
                " result. Next.",
                false,
                false
            )
            .as_deref(),
            Some("Our hyphenated robust result.")
        );
        assert_eq!(
            sentence_at("One ", "word", " only", true, true).as_deref(),
            Some("One word only")
        );
        assert_eq!(
            sentence_at("truncated ", "word", " without its end", false, false),
            None
        );
    }
}
