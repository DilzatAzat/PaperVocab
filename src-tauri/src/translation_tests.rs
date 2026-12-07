// Exercise the production save, settings, HTTP, parsing, and transactional writeback paths.
use super::*;
use std::{
    io::{BufRead, BufReader, Read, Write},
    net::TcpListener,
    time::Instant,
};

const SENTENCE: &str = "The robust estimate resists outliers.";
fn state(listener: &TcpListener, key: Option<&str>) -> AppState {
    let db = Connection::open_in_memory().unwrap();
    init_schema(&db).unwrap();
    db.execute(
        "INSERT INTO settings VALUES ('api_base_url',?1)",
        [format!("http://{}/v1", listener.local_addr().unwrap())],
    )
    .unwrap();
    AppState {
        db: Mutex::new(db),
        capture_busy: AtomicBool::new(false),
        popup: Mutex::default(),
        client: Client::builder()
            .no_proxy()
            .timeout(Duration::from_secs(3))
            .build()
            .unwrap(),
        credentials: Box::new(SystemCredentials),
        api_key_cache: Mutex::new(Some(key.map(str::to_owned))),
        settings_change: Mutex::new(()),
    }
}

fn save(state: &AppState, text: &str, sentence: &str) -> TranslationJob {
    let selection = capture::Selection {
        text: text.into(),
        source_sentence: Some(sentence.into()),
        source_app: Some("private-reader".into()),
        source_title: Some("/private/never-send.pdf".into()),
        capture_method: "ax",
    };
    save_encounter(&state.db.lock().unwrap(), &selection, "中文").unwrap()
}

fn complete(state: &AppState, job: &TranslationJob) -> Option<Word> {
    translate_job(state, job, cloud_settings(state)).unwrap()
}

#[test]
fn offline_hit_and_miss_send_zero_requests() {
    let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    listener.set_nonblocking(true).unwrap();
    let state = state(&listener, None);
    let job = save(&state, "robust", SENTENCE);
    assert!(job.word.dictionary_meaning.is_some());
    let hit = complete(&state, &job).unwrap();
    assert_eq!(hit.translation_status, "translated");
    assert_eq!(hit.translation_source.as_deref(), Some("dictionary"));
    assert_eq!(hit.meaning_zh, hit.dictionary_meaning);
    assert!(hit.translation_message.is_none());
    let miss = complete(&state, &save(&state, "unknown-zx", SENTENCE)).unwrap();
    assert_eq!(miss.translation_status, "failed");
    assert_eq!(
        miss.translation_message.as_deref(),
        Some("离线词库未收录；配置 API 密钥后可获取论文语境释义")
    );
    assert_eq!(
        listener.accept().unwrap_err().kind(),
        std::io::ErrorKind::WouldBlock
    );
}

fn serve(
    listener: TcpListener,
    status: u16,
    bodies: Vec<String>,
) -> thread::JoinHandle<Vec<serde_json::Value>> {
    thread::spawn(move || {
        listener.set_nonblocking(true).unwrap();
        let mut requests = Vec::new();
        let deadline = Instant::now() + Duration::from_secs(8);
        while requests.len() < bodies.len() {
            let (mut socket, _addr) = match listener.accept() {
                Ok(pair) => pair,
                Err(e)
                    if e.kind() == std::io::ErrorKind::WouldBlock && Instant::now() < deadline =>
                {
                    thread::sleep(Duration::from_millis(5));
                    continue;
                }
                Err(e) => panic!("mock accept: {e}"),
            };
            socket
                .set_read_timeout(Some(Duration::from_secs(3)))
                .unwrap();
            let mut reader = BufReader::new(&socket);
            let mut header = String::new();
            reader.read_line(&mut header).unwrap();
            assert_eq!(header.trim(), "POST /v1/chat/completions HTTP/1.1");
            let mut length = None;
            loop {
                header.clear();
                assert_ne!(reader.read_line(&mut header).unwrap(), 0);
                if header == "\r\n" {
                    break;
                }
                if let Some((key, value)) = header.split_once(':') {
                    if key.eq_ignore_ascii_case("content-length") {
                        length = Some(value.trim().parse::<usize>().unwrap());
                    }
                }
            }
            let mut bytes = vec![0; length.unwrap()];
            reader.read_exact(&mut bytes).unwrap();
            requests.push(serde_json::from_slice(&bytes).unwrap());
            let body = &bodies[requests.len() - 1];
            write!(socket,"HTTP/1.1 {status} Test\r\nContent-Type: application/json\r\nContent-Length: {}\r\nConnection: close\r\n\r\n{body}",body.len()).unwrap();
        }
        requests
    })
}

fn reply(meaning: &str) -> String {
    serde_json::json!({"choices":[{"message":{"content":serde_json::json!({"part_of_speech":"adj.","meaning":meaning}).to_string()}}]}).to_string()
}

#[test]
fn http_context_upgrades_only_the_originating_encounter() {
    let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let state = state(&listener, Some("fixture-key"));
    let first = save(&state, "robust", SENTENCE);
    let second = save(&state, "robust", "A different robust model.");
    let server = serve(listener, 200, vec![reply("稳健模型"), reply("稳健估计")]);
    let current = complete(&state, &second).unwrap();
    assert_eq!(current.translation_source.as_deref(), Some("llm"));
    assert!(complete(&state, &first).is_none());
    let requests = server.join().unwrap();
    for (request, expected) in requests.into_iter().zip([second.sentence, first.sentence]) {
        let prompt = request["messages"][1]["content"].as_str().unwrap();
        assert!(prompt.contains(expected.as_deref().unwrap()));
        for secret in ["private-reader", "never-send.pdf", "fixture-key"] {
            assert!(!request.to_string().contains(secret));
        }
    }
    let db = state.db.lock().unwrap();
    let rows = encounter_rows(&db, Some(current.id), None, 3).unwrap();
    assert_eq!(rows.len(), 2);
    assert_eq!(
        rows[0].source_sentence.as_deref(),
        Some("A different robust model.")
    );
    assert_eq!(rows[1].source_sentence.as_deref(), Some(SENTENCE));
    assert_eq!(rows[0].context_meaning.as_deref(), Some("稳健模型"));
    assert_eq!(rows[1].context_meaning.as_deref(), Some("稳健估计"));
    assert_eq!(
        find_word(&db, current.id).unwrap().meaning_zh.as_deref(),
        Some("稳健模型")
    );
    assert_eq!(current.distinct_sources, Some(1));
}

#[test]
fn http_401_429_and_invalid_json_keep_offline_definition() {
    for (status, body, count) in [(401, "{}", 1), (429, "{}", 2), (200, "not json", 1)] {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let state = state(&listener, Some("fixture-key"));
        let server = serve(listener, status, vec![body.into(); count]);
        let updated = complete(&state, &save(&state, "robust", SENTENCE)).unwrap();
        assert_eq!(server.join().unwrap().len(), count);
        assert_eq!(updated.translation_status, "translated");
        assert_eq!(updated.translation_source.as_deref(), Some("dictionary"));
        assert_eq!(updated.meaning_zh, updated.dictionary_meaning);
        assert!(updated.translation_message.unwrap().contains("离线词典"));
        assert!(
            encounter_rows(&state.db.lock().unwrap(), Some(updated.id), None, 1).unwrap()[0]
                .context_meaning
                .is_none()
        );
    }
}
