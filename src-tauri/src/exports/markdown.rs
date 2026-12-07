use super::Item;
use crate::Encounter;
use std::{collections::BTreeMap, fmt::Write};

const END: &str = "<!-- /papervocab -->";
fn marker(kind: &str, id: &str) -> String {
    let safe = id
        .replace('%', "%25")
        .replace('<', "%3C")
        .replace('>', "%3E")
        .replace('\n', "%0A")
        .replace('\r', "%0D");
    format!("<!-- papervocab:{kind}:{safe} -->")
}
fn inline(s: &str) -> String {
    s.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('[', r"\[")
        .replace(']', r"\]")
}

pub(super) fn render(items: &[Item]) -> String {
    let mut groups = BTreeMap::<Option<&str>, BTreeMap<&str, (&Item, Vec<&Encounter>)>>::new();
    for item in items {
        let key = item.word.normalized_key.as_str();
        if item.encounters.is_empty() {
            groups.entry(None).or_default().insert(key, (item, vec![]));
        }
        for e in &item.encounters {
            let title = e
                .source_title
                .as_deref()
                .map(str::trim)
                .filter(|s| !s.is_empty());
            groups
                .entry(title)
                .or_default()
                .entry(key)
                .or_insert_with(|| (item, vec![]))
                .1
                .push(e);
        }
    }
    let mut out = format!("{}\n# PaperVocab\n{END}\n", marker("document", "v1"));
    for (title, words) in groups {
        writeln!(
            out,
            "{}\n## {}\n{END}",
            marker("source", title.unwrap_or("")),
            inline(title.unwrap_or("未标注来源"))
        )
        .unwrap();
        for (key, (item, encounters)) in words {
            let w = &item.word;
            writeln!(
                out,
                "{}\n### {}\n\n- 释义：{}\n- 遇见次数：{}",
                marker("word", key),
                inline(&w.original),
                inline(
                    w.meaning_zh
                        .as_deref()
                        .or(w.dictionary_meaning.as_deref())
                        .unwrap_or("待补充")
                ),
                w.encounter_count
            )
            .unwrap();
            for e in encounters {
                if let Some(s) = &e.source_sentence {
                    writeln!(out, "- 原句：{}", inline(s)).unwrap();
                }
                if let Some(s) = &e.context_meaning {
                    writeln!(out, "- 语境义：{}", inline(s)).unwrap();
                }
            }
            writeln!(out, "{END}").unwrap();
        }
    }
    merge_obsidian_markdown("", &out)
}

// Only replace marked, closed generated blocks. Preserve the bytes between them,
// including user notes following a word that has since moved or been deleted.
pub(crate) fn merge_obsidian_markdown(existing: &str, generated: &str) -> String {
    fn blocks(s: &str) -> Vec<((String, String), std::ops::Range<usize>)> {
        let mut out = Vec::new();
        let mut group = String::new();
        let mut pending = None;
        let mut offset = 0;
        for line in s.split_inclusive('\n') {
            let value = line.trim_end_matches(['\n', '\r']);
            if value.starts_with("<!-- papervocab:") && value.ends_with(" -->") {
                if value.starts_with("<!-- papervocab:source:") {
                    group = value.into();
                }
                pending = Some(((group.clone(), value.to_owned()), offset));
            } else if value == END {
                if let Some((key, start)) = pending.take() {
                    out.push((key, start..offset + line.len()));
                }
            }
            offset += line.len();
        }
        out
    }
    let old = blocks(existing);
    let mut notes = BTreeMap::new();
    let mut out = existing[..old.first().map_or(existing.len(), |(_, r)| r.start)].to_owned();
    for (i, (key, r)) in old.iter().enumerate() {
        let stop = old.get(i + 1).map_or(existing.len(), |(_, r)| r.start);
        notes.insert(key.clone(), &existing[r.end..stop]);
    }
    if !out.is_empty() && !out.ends_with('\n') {
        out.push('\n');
    }
    for (key, r) in blocks(generated) {
        out.push_str(&generated[r]);
        if let Some(note) = notes.remove(&key) {
            out.push_str(note);
            if !note.is_empty() && !note.ends_with('\n') {
                out.push('\n');
            }
        }
    }
    for note in notes.into_values() {
        out.push_str(note);
    }
    out
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn repeat_export_preserves_handwritten_notes_in_each_source() {
        let blocks = format!(
            "{}\n## A\n{END}\n{}\n### old\n{END}\n{}\n## B\n{END}\n{}\n### old\n{END}\n",
            marker("source", "A"),
            marker("word", "power"),
            marker("source", "B"),
            marker("word", "power")
        );
        let existing = format!(
            "preface\n{}",
            blocks.replacen(
                "### old\n<!-- /papervocab -->\n",
                "### old\n<!-- /papervocab -->\nmy handwritten note\n",
                1
            )
        );
        let new = blocks.replace("### old", "### new");
        let merged = merge_obsidian_markdown(&existing, &new);
        assert_eq!(merged, existing.replace("### old", "### new"));
        assert_eq!(merge_obsidian_markdown(&merged, &new), merged);
    }
}
