pub struct Selection {
    pub text: String,
    pub source_sentence: Option<String>,
    pub capture_method: &'static str,
    pub source_app: Option<String>,
    pub source_path: Option<String>,
    pub source_page: Option<i64>,
    pub source_title: Option<String>,
}

impl Selection {
    pub fn manual(
        text: String,
        source_sentence: Option<String>,
        source_title: Option<String>,
    ) -> Self {
        Self {
            text: clean_pdf_text(&text),
            source_sentence: source_sentence.map(|s| clean_pdf_text(&s)),
            source_path: None,
            source_page: None,
            source_app: None,
            source_title: source_title
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty()),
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
    let sentence = clean_pdf_text(full.get(start?..stop?)?);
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

pub fn clean_pdf_text(raw: &str) -> String {
    let mut expanded = String::new();
    let mut chars = raw.chars().peekable();
    while let Some(c) = chars.next() {
        if c == '-' && expanded.ends_with(char::is_alphabetic) {
            let mut next = chars.clone();
            if next.next_if_eq(&'\r').is_some() || next.peek() == Some(&'\n') {
                next.next_if_eq(&'\n');
                while next.next_if(|c| matches!(c, ' ' | '\t')).is_some() {}
                if next.peek().is_some_and(|c| c.is_alphabetic()) {
                    chars = next;
                    continue;
                }
            }
        }
        match c {
            'ﬁ' => expanded.push_str("fi"),
            'ﬂ' => expanded.push_str("fl"),
            'ﬀ' => expanded.push_str("ff"),
            'ﬃ' => expanded.push_str("ffi"),
            'ﬄ' => expanded.push_str("ffl"),
            'ﬅ' | 'ﬆ' => expanded.push_str("st"),
            _ => expanded.push(c),
        }
    }
    expanded.split_whitespace().collect::<Vec<_>>().join(" ")
}

#[test]
fn cleans_pdf_breaks_and_ligatures_only() {
    assert_eq!(
        clean_pdf_text(
            "repre-\nsentation normaliza-\r\n tion multi-head self-attention\nﬁ ﬂ ﬀ ﬃ ﬄ ﬅ ﬆ"
        ),
        "representation normalization multi-head self-attention fi fl ff ffi ffl st st"
    );
}
