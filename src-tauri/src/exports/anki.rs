use super::{zip, Item};
use rusqlite::{params, Connection, DatabaseName};
use serde_json::{json, Value};

const MODEL: i64 = 1_730_000_000_001;
const DECK: i64 = 1_730_000_000_002;

// Legacy Anki uses the first four bytes of SHA-1 of the plain sort field for csum.
// The namespaced note GUID also derives from this stable algorithm, never a row ID.
fn sha1(input: &[u8]) -> [u8; 20] {
    let mut bytes = input.to_vec();
    bytes.push(0x80);
    while bytes.len() % 64 != 56 {
        bytes.push(0);
    }
    bytes.extend(((input.len() as u64) * 8).to_be_bytes());
    let mut h = [
        0x67452301u32,
        0xefcdab89,
        0x98badcfe,
        0x10325476,
        0xc3d2e1f0,
    ];
    for chunk in bytes.as_chunks::<64>().0 {
        let mut w = [0u32; 80];
        for (slot, word) in w.iter_mut().zip(chunk.as_chunks::<4>().0) {
            *slot = u32::from_be_bytes(*word);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, word) in w.into_iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | (!b & d), 0x5a827999),
                20..=39 => (b ^ c ^ d, 0x6ed9eba1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8f1bbcdc),
                _ => (b ^ c ^ d, 0xca62c1d6),
            };
            let next = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(word);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = next;
        }
        for (state, value) in h.iter_mut().zip([a, b, c, d, e]) {
            *state = state.wrapping_add(value);
        }
    }
    let mut hash = [0u8; 20];
    for (out, n) in hash.as_chunks_mut::<4>().0.iter_mut().zip(h) {
        out.copy_from_slice(&n.to_be_bytes());
    }
    hash
}

fn html(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('\u{1f}', " ")
        .replace('\n', "<br>")
}

fn model(now: i64) -> Value {
    let fields:Vec<_>=["Word","Meaning","Context"].iter().enumerate().map(|(ord,name)|json!({"name":name,"ord":ord,"sticky":false,"rtl":false,"font":"Arial","size":20,"media":[]})).collect();
    json!({"id":MODEL,"name":"PaperVocab","type":0,"mod":now,"usn":-1,"sortf":0,"did":DECK,"flds":fields,
        "tmpls":[{"name":"Recall","ord":0,"qfmt":"{{Word}}","afmt":"{{FrontSide}}<hr id=answer>{{Meaning}}<br>{{Context}}","did":null,"bqfmt":"","bafmt":""}],
        "css":".card { font-family: sans-serif; }","latexPre":"","latexPost":"","latexsvg":false,"req":[[0,"all",[0]]],"tags":[],"vers":[]})
}
fn deck(id: i64, name: &str, now: i64) -> Value {
    json!({"id":id,"name":name,"mod":now,"usn":-1,"desc":"","dyn":0,"collapsed":false,"browserCollapsed":false,"conf":1,"extendNew":0,"extendRev":0,"newToday":[0,0],"revToday":[0,0],"lrnToday":[0,0],"timeToday":[0,0]})
}
fn collection(items: &[Item]) -> rusqlite::Result<Connection> {
    let mut db = Connection::open_in_memory()?;
    let tx = db.transaction()?;
    tx.execute_batch(include_str!("collection.sql"))?;
    let time = chrono::Utc::now();
    let now = time.timestamp();
    let conf = json!({"activeDecks":[DECK],"curDeck":DECK,"curModel":MODEL,"newSpread":0,"nextPos":items.len()+1,"sortType":"noteFld","sortBackwards":false,"addToCur":true,"estTimes":true,"dueCounts":true,"timeLim":0,"collapseTime":1200,"newBury":true});
    let config = json!({"1":{"id":1,"name":"Default","mod":0,"usn":0,"maxTaken":60,"autoplay":true,"timer":0,"replayq":true,"dyn":false,
        "new":{"delays":[1,10],"ints":[1,4,7],"initialFactor":2500,"order":1,"perDay":20,"bury":false},
        "rev":{"perDay":200,"ease4":1.3,"fuzz":0.05,"ivlFct":1,"maxIvl":36500,"hardFactor":1.2,"bury":false},
        "lapse":{"delays":[10],"mult":0,"minInt":1,"leechFails":8,"leechAction":0}}});
    tx.execute(
        "INSERT INTO col VALUES(1,?1,?2,?2,11,0,0,0,?3,?4,?5,?6,'{}')",
        params![
            now,
            time.timestamp_millis(),
            conf.to_string(),
            json!({MODEL.to_string():model(now)}).to_string(),
            json!({"1":deck(1,"Default",now),DECK.to_string():deck(DECK,"PaperVocab",now)})
                .to_string(),
            config.to_string()
        ],
    )?;
    for (i, item) in items.iter().enumerate() {
        let word = &item.word;
        let plain = word.original.replace('\u{1f}', " ");
        let hash = sha1(format!("PaperVocab/word/{}", word.normalized_key).as_bytes());
        let guid: String = hash[..12].iter().map(|b| format!("{b:02x}")).collect();
        let checksum = u32::from_be_bytes(sha1(plain.as_bytes())[..4].try_into().unwrap());
        let context = item
            .encounters
            .iter()
            .filter_map(|e| {
                let pieces: Vec<_> = [&e.source_sentence, &e.context_meaning, &e.source_title]
                    .into_iter()
                    .flatten()
                    .map(|s| html(s))
                    .collect();
                (!pieces.is_empty()).then(|| pieces.join("<br>"))
            })
            .collect::<Vec<_>>()
            .join("<hr>");
        let fields = [
            html(&plain),
            html(
                word.meaning_zh
                    .as_deref()
                    .or(word.dictionary_meaning.as_deref())
                    .unwrap_or(""),
            ),
            context,
        ]
        .join("\u{1f}");
        let id = time.timestamp_millis() + i as i64;
        tx.execute(
            "INSERT INTO notes VALUES(?1,?2,?3,?4,-1,'',?5,?6,?7,0,'')",
            params![id, guid, MODEL, now, fields, plain, checksum],
        )?;
        tx.execute(
            "INSERT INTO cards VALUES(?1,?1,?2,0,?3,-1,0,0,?4,0,0,0,0,0,0,0,0,'')",
            params![id, DECK, now, i as i64 + 1],
        )?;
    }
    tx.commit()?;
    Ok(db)
}
pub(super) fn package(items: &[Item]) -> Result<Vec<u8>, String> {
    let db = collection(items).map_err(|e| e.to_string())?;
    let data = db
        .serialize(DatabaseName::Main)
        .map_err(|e| e.to_string())?;
    zip::stored(&[("collection.anki2", &data), ("media", b"{}")])
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::{collections::BTreeMap, fs, io::Write};

    fn u16_at(data: &[u8], offset: usize) -> usize {
        u16::from_le_bytes(data[offset..offset + 2].try_into().unwrap()) as usize
    }
    fn u32_at(data: &[u8], offset: usize) -> usize {
        u32::from_le_bytes(data[offset..offset + 4].try_into().unwrap()) as usize
    }

    fn entries(package: &[u8]) -> BTreeMap<&str, &[u8]> {
        let end = package.len() - 22;
        assert_eq!(u32_at(package, end), 0x06054b50);
        assert_eq!(u16_at(package, end + 8), 2);
        assert_eq!(u16_at(package, end + 10), 2);
        let mut dir = u32_at(package, end + 16);
        assert_eq!(dir + u32_at(package, end + 12), end);
        let mut entries = BTreeMap::new();
        for _ in 0..2 {
            assert_eq!(u32_at(package, dir), 0x02014b50);
            let local = u32_at(package, dir + 42);
            assert_eq!(u32_at(package, local), 0x04034b50);
            assert_eq!(u16_at(package, local + 8), 0);
            let len = u32_at(package, dir + 20);
            assert_eq!(u32_at(package, local + 18), len);
            assert_eq!(u32_at(package, local + 22), len);
            let n = u16_at(package, dir + 28);
            assert_eq!(u16_at(package, local + 26), n);
            let name = &package[dir + 46..dir + 46 + n];
            assert_eq!(&package[local + 30..local + 30 + n], name);
            let start = local + 30 + n + u16_at(package, local + 28);
            let data = &package[start..start + len];
            let crc = super::super::zip::crc32(data) as usize;
            assert_eq!(u32_at(package, dir + 16), crc);
            assert_eq!(u32_at(package, local + 14), crc);
            entries.insert(std::str::from_utf8(name).unwrap(), data);
            dir += 46 + n + u16_at(package, dir + 30) + u16_at(package, dir + 32);
        }
        assert_eq!(dir, end);
        entries
    }

    fn exported_note(data: &[u8]) -> (String, String) {
        let parts = entries(data);
        assert_eq!(parts["media"], b"{}");
        let path = std::env::temp_dir().join(format!(
            "papervocab-anki-test-{}-{}.sqlite",
            std::process::id(),
            chrono::Utc::now().timestamp_nanos_opt().unwrap()
        ));
        let mut file = fs::File::create_new(&path).unwrap();
        file.write_all(parts["collection.anki2"]).unwrap();
        drop(file);
        let db =
            Connection::open_with_flags(&path, rusqlite::OpenFlags::SQLITE_OPEN_READ_ONLY).unwrap();
        let version: i32 = db
            .query_row("SELECT ver FROM col", [], |r| r.get(0))
            .unwrap();
        assert_eq!(version, 11);
        assert_eq!(
            db.query_row("PRAGMA integrity_check", [], |r| r.get::<_, String>(0))
                .unwrap(),
            "ok"
        );
        for (table, count) in [
            ("col", 1),
            ("cards", 1),
            ("notes", 1),
            ("graves", 0),
            ("revlog", 0),
        ] {
            assert_eq!(
                db.query_row(&format!("SELECT COUNT(*) FROM {table}"), [], |r| r
                    .get::<_, i64>(0))
                    .unwrap(),
                count
            );
        }
        let note=db.query_row("SELECT n.guid,n.flds FROM cards c JOIN notes n ON n.id=c.nid JOIN col ON json_extract(col.models,'$.' || n.mid || '.id')=n.mid AND json_extract(col.decks,'$.' || c.did || '.id')=c.did",[],|r|Ok((r.get(0)?,r.get(1)?))).unwrap();
        drop(db);
        fs::remove_file(path).unwrap();
        note
    }
    #[test]
    fn standard_package_contains_collection_media_and_stable_note() {
        assert_eq!(
            sha1(b"abc"),
            [
                0xa9, 0x99, 0x3e, 0x36, 0x47, 0x06, 0x81, 0x6a, 0xba, 0x3e, 0x25, 0x71, 0x78, 0x50,
                0xc2, 0x6c, 0x9c, 0xd0, 0xd8, 0x9d
            ]
        );
        let source = Connection::open_in_memory().unwrap();
        crate::init_schema(&source).unwrap();
        let word =
            crate::upsert_word(&source, "robust", Some("A robust <model>."), "中文").unwrap();
        source
            .execute("UPDATE encounters SET context_meaning='上下文释义'", [])
            .unwrap();
        let mut items = super::super::items(&source).unwrap();
        let (guid, fields) = exported_note(&package(&items).unwrap());
        assert_eq!(fields.split('\u{1f}').count(), 3);
        assert!(fields.contains("A robust &lt;model&gt;."));
        assert!(fields.contains("上下文释义"));
        assert!(fields.contains(word.dictionary_meaning.as_deref().unwrap()));
        items[0].word.id += 100;
        items[0].word.meaning_zh = Some("new meaning".into());
        let (again, fields) = exported_note(&package(&items).unwrap());
        assert_eq!(guid, again);
        assert!(fields.contains("new meaning"));
    }
}
