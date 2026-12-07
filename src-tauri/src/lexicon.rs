//! Embedded academic dictionary. Leave ambiguous case-folded abbreviations unresolved.
use std::{collections::HashMap, sync::OnceLock};

#[derive(Clone, Copy)]
struct Entry {
    pos: &'static str,
    zh: &'static str,
    en: &'static str,
}

struct Index {
    exact: HashMap<&'static str, Entry>,
    folded: HashMap<String, Option<Entry>>,
}

fn index() -> &'static Index {
    static INDEX: OnceLock<Index> = OnceLock::new();
    INDEX.get_or_init(|| {
        let mut exact = HashMap::new();
        let mut folded = HashMap::new();
        for line in include_str!("../data/academic_lexicon.tsv")
            .lines()
            .filter(|line| !line.is_empty() && !line.starts_with('#'))
        {
            let mut fields = line.split('\t');
            let head = fields.next().expect("headword");
            let entry = Entry {
                pos: fields.next().expect("pos"),
                zh: fields.next().expect("Chinese meaning"),
                en: fields.next().expect("English meaning"),
            };
            exact.insert(head, entry);
            folded
                .entry(head.to_lowercase())
                .and_modify(|e| *e = None)
                .or_insert(Some(entry));
        }
        Index { exact, folded }
    })
}

pub fn lookup(text: &str, language: &str) -> Option<(&'static str, &'static str)> {
    let idx = index();
    let text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let lower = text.to_lowercase();
    let find = |s: &str| {
        idx.exact
            .get(s)
            .copied()
            .or_else(|| idx.folded.get(s).copied().flatten())
    };
    let entry = idx
        .exact
        .get(text.as_str())
        .copied()
        .or_else(|| find(&lower))
        .or_else(|| {
            for (suffix, replacement) in [
                ("ies", "y"),
                ("ied", "y"),
                ("ily", "y"),
                ("ier", "y"),
                ("iest", "y"),
                ("ing", ""),
                ("ed", ""),
                ("est", ""),
                ("er", ""),
                ("ly", ""),
                ("es", ""),
                ("s", ""),
            ] {
                if let Some(stem) = lower.strip_suffix(suffix).filter(|s| s.len() >= 2) {
                    if let Some(e) = find(&format!("{stem}{replacement}")) {
                        return Some(e);
                    }
                    if matches!(suffix, "ing" | "ed" | "er" | "est") {
                        if let Some(e) = find(&format!("{stem}e")) {
                            return Some(e);
                        }
                        let mut chars = stem.chars().rev();
                        if let Some(last) = chars.next().filter(|last| Some(*last) == chars.next())
                        {
                            if let Some(e) = find(&stem[..stem.len() - last.len_utf8()]) {
                                return Some(e);
                            }
                        }
                    }
                }
            }
            None
        })?;
    Some((
        entry.pos,
        if language == "English" {
            entry.en
        } else {
            entry.zh
        },
    ))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn exact_case_phrases_inflections_and_languages() {
        assert_ne!(
            lookup("mAP", "English").unwrap(),
            lookup("MAP", "English").unwrap()
        );
        assert!(lookup("map", "English").is_none());
        for (form, lemma) in [
            ("ABLATION   STUDIES", "ablation study"),
            ("confidence intervals", "confidence interval"),
            ("accelerated", "accelerate"),
            ("accelerating", "accelerate"),
            ("biases", "bias"),
            ("significantly", "significant"),
            ("robuster", "robust"),
            ("robustest", "robust"),
        ] {
            assert_eq!(
                lookup(form, "English").unwrap(),
                lookup(lemma, "English").unwrap(),
                "{form}"
            );
        }
        assert_ne!(lookup("robust", "English"), lookup("robust", "Deutsch"));
    }
}
