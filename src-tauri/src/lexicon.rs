//! Embedded academic dictionary with clean academic morphology, irregular forms,
//! British/American spelling fallback, and exact-case-first lookup.
//! Ambiguous case-folded abbreviations (e.g., `mAP` vs `MAP`) remain distinct.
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

const IRREGULAR_LEMMAS: &[(&str, &str)] = &[
    // Classical / academic plurals
    ("addenda", "addendum"),
    ("algae", "alga"),
    ("alumni", "alumnus"),
    ("analyses", "analysis"),
    ("antennae", "antenna"),
    ("appendices", "appendix"),
    ("axes", "axis"),
    ("bacteria", "bacterium"),
    ("bases", "basis"),
    ("corrigenda", "corrigendum"),
    ("crises", "crisis"),
    ("criteria", "criterion"),
    ("curricula", "curriculum"),
    ("data", "datum"),
    ("diagnoses", "diagnosis"),
    ("ellipses", "ellipsis"),
    ("errata", "erratum"),
    ("foci", "focus"),
    ("formulae", "formula"),
    ("fungi", "fungus"),
    ("genera", "genus"),
    ("hypotheses", "hypothesis"),
    ("indices", "index"),
    ("larvae", "larva"),
    ("loci", "locus"),
    ("matrices", "matrix"),
    ("maxima", "maximum"),
    ("media", "medium"),
    ("memoranda", "memorandum"),
    ("minima", "minimum"),
    ("nebulae", "nebula"),
    ("nuclei", "nucleus"),
    ("oases", "oasis"),
    ("optima", "optimum"),
    ("parentheses", "parenthesis"),
    ("phenomena", "phenomenon"),
    ("prognoses", "prognosis"),
    ("quanta", "quantum"),
    ("radii", "radius"),
    ("schemata", "schema"),
    ("spectra", "spectrum"),
    ("stimuli", "stimulus"),
    ("strata", "stratum"),
    ("symposia", "symposium"),
    ("synopses", "synopsis"),
    ("syntheses", "synthesis"),
    ("theses", "thesis"),
    ("vertebrae", "vertebra"),
    ("vertices", "vertex"),
    ("vortices", "vortex"),
    // Common irregular academic verbs
    ("arisen", "arise"),
    ("arose", "arise"),
    ("began", "begin"),
    ("begun", "begin"),
    ("borne", "bear"),
    ("bound", "bind"),
    ("broke", "break"),
    ("broken", "break"),
    ("brought", "bring"),
    ("built", "build"),
    ("chose", "choose"),
    ("chosen", "choose"),
    ("drawn", "draw"),
    ("drew", "draw"),
    ("driven", "drive"),
    ("drove", "drive"),
    ("fallen", "fall"),
    ("fell", "fall"),
    ("forgone", "forgo"),
    ("found", "find"),
    ("gave", "give"),
    ("given", "give"),
    ("grew", "grow"),
    ("grown", "grow"),
    ("held", "hold"),
    ("kept", "keep"),
    ("knew", "know"),
    ("known", "know"),
    ("laid", "lay"),
    ("led", "lead"),
    ("meant", "mean"),
    ("met", "meet"),
    ("outperformed", "outperform"),
    ("overcame", "overcome"),
    ("proven", "prove"),
    ("risen", "rise"),
    ("rose", "rise"),
    ("saw", "see"),
    ("seen", "see"),
    ("shrank", "shrink"),
    ("shrunk", "shrink"),
    ("shown", "show"),
    ("sought", "seek"),
    ("spent", "spend"),
    ("spoke", "speak"),
    ("spoken", "speak"),
    ("stood", "stand"),
    ("struck", "strike"),
    ("taken", "take"),
    ("taught", "teach"),
    ("thought", "think"),
    ("threw", "throw"),
    ("thrown", "throw"),
    ("took", "take"),
    ("underwent", "undergo"),
    ("undergone", "undergo"),
    ("underlain", "underlie"),
    ("underlay", "underlie"),
    ("understood", "understand"),
    ("withdrew", "withdraw"),
    ("withdrawn", "withdraw"),
    ("written", "write"),
    ("wrote", "write"),
];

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

fn find_folded(idx: &Index, candidate: &str) -> Option<Entry> {
    idx.exact
        .get(candidate)
        .copied()
        .or_else(|| idx.folded.get(candidate).copied().flatten())
}

fn lookup_stem(idx: &Index, lower: &str) -> Option<Entry> {
    if let Some(e) = find_folded(idx, lower) {
        return Some(e);
    }
    if let Some((_, lemma)) = IRREGULAR_LEMMAS.iter().find(|(form, _)| *form == lower) {
        if let Some(e) = find_folded(idx, lemma) {
            return Some(e);
        }
    }
    for (suffix, replacement) in [
        ("ies", "y"),
        ("ied", "y"),
        ("ily", "y"),
        ("ier", "y"),
        ("iest", "y"),
        ("ally", "al"),
        ("ically", "ic"),
        ("ing", ""),
        ("ed", ""),
        ("est", ""),
        ("er", ""),
        ("ly", ""),
        ("es", ""),
        ("s", ""),
    ] {
        if let Some(stem) = lower.strip_suffix(suffix).filter(|s| s.len() >= 2) {
            if let Some(e) = find_folded(idx, &format!("{stem}{replacement}")) {
                return Some(e);
            }
            if matches!(suffix, "ing" | "ed" | "er" | "est") {
                if let Some(e) = find_folded(idx, &format!("{stem}e")) {
                    return Some(e);
                }
                let mut chars = stem.chars().rev();
                if let Some(last) = chars.next().filter(|last| Some(*last) == chars.next()) {
                    if let Some(e) = find_folded(idx, &stem[..stem.len() - last.len_utf8()]) {
                        return Some(e);
                    }
                }
            }
        }
    }
    None
}

fn british_to_american(lower: &str) -> Vec<String> {
    let mut out = Vec::new();
    for (uk, us) in [
        ("isation", "ization"),
        ("isations", "izations"),
        ("ised", "ized"),
        ("ising", "izing"),
        ("iser", "izer"),
        ("isers", "izers"),
        ("ises", "izes"),
        ("ise", "ize"),
        ("ysed", "yzed"),
        ("ysing", "yzing"),
        ("yses", "yzes"),
        ("yse", "yze"),
        ("lling", "ling"),
        ("lled", "led"),
        ("ller", "ler"),
        ("our", "or"),
        ("ours", "ors"),
        ("oured", "ored"),
        ("ouring", "oring"),
        ("oural", "oral"),
        ("ogue", "og"),
        ("ogues", "ogs"),
    ] {
        if let Some(prefix) = lower.strip_suffix(uk).filter(|p| p.len() >= 2) {
            out.push(format!("{prefix}{us}"));
        }
    }
    if let Some(prefix) = lower.strip_suffix("re").filter(|p| p.len() >= 3) {
        out.push(format!("{prefix}er"));
    }
    out
}

pub fn entry_count() -> usize {
    index().exact.len()
}

pub fn lookup(text: &str, language: &str) -> Option<(&'static str, &'static str)> {
    let idx = index();
    let text = text.split_whitespace().collect::<Vec<_>>().join(" ");
    let lower = text.to_lowercase();
    let entry = idx
        .exact
        .get(text.as_str())
        .copied()
        .or_else(|| lookup_stem(idx, &lower))
        .or_else(|| {
            // Hyphenated compound fallback (e.g. `non-linear` -> `nonlinear`, `fine-tuning` -> `fine tuning`)
            // Never strips negating prefixes like `non-` or `un-`.
            if lower.contains('-') {
                let joined = lower.replace('-', "");
                if let Some(e) = lookup_stem(idx, &joined) {
                    return Some(e);
                }
                let spaced = lower.replace('-', " ");
                if let Some(e) = lookup_stem(idx, &spaced) {
                    return Some(e);
                }
            }
            None
        })
        .or_else(|| {
            for variant in british_to_american(&lower) {
                if let Some(e) = lookup_stem(idx, &variant) {
                    return Some(e);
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
            // Classical plurals & British spellings
            ("hypotheses", "hypothesis"),
            ("matrices", "matrix"),
            ("indices", "index"),
            ("phenomena", "phenomenon"),
            ("optimisation", "optimization"),
            ("generalised", "generalize"),
            ("sub-optimal", "suboptimal"),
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
