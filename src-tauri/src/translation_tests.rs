// Exercise the production save, settings, HTTP, parsing, and transactional writeback paths.
use super::*;
use std::{
    collections::HashMap,
    io::{BufRead, BufReader, Read, Write},
    net::TcpListener,
    time::{Duration, Instant},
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
        client: translation::client_builder()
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
        source_page: None,
        source_path: None,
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

struct Received {
    line: String,
    headers: HashMap<String, String>,
    body: serde_json::Value,
}

fn serve(
    listener: TcpListener,
    status: u16,
    bodies: Vec<String>,
) -> thread::JoinHandle<Vec<Received>> {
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
            socket.set_nonblocking(false).unwrap();
            socket
                .set_read_timeout(Some(Duration::from_secs(3)))
                .unwrap();
            let mut reader = BufReader::new(&socket);
            let mut header = String::new();
            reader.read_line(&mut header).unwrap();
            let line = header.trim().to_owned();
            let mut headers = HashMap::new();
            loop {
                header.clear();
                assert_ne!(reader.read_line(&mut header).unwrap(), 0);
                if header == "\r\n" {
                    break;
                }
                if let Some((key, value)) = header.split_once(':') {
                    headers.insert(key.to_ascii_lowercase(), value.trim().to_owned());
                }
            }
            let mut bytes = vec![0; headers["content-length"].parse().unwrap()];
            reader.read_exact(&mut bytes).unwrap();
            requests.push(Received {
                line,
                headers,
                body: serde_json::from_slice(&bytes).unwrap(),
            });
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
        assert_eq!(request.line, "POST /v1/chat/completions HTTP/1.1");
        assert_eq!(request.headers["authorization"], "Bearer fixture-key");
        let request = request.body;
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

#[test]
fn native_requests_roundtrip_context_and_connection_test() {
    use serde_json::json;
    for protocol in ["anthropic", "gemini"] {
        let listener = TcpListener::bind(("127.0.0.1", 0)).unwrap();
        let state = state(&listener, Some("stored-fixture"));
        let base = format!("http://{}", listener.local_addr().unwrap());
        let old = settings_snapshot(&state).unwrap();
        let mut next = settings_snapshot(&state).unwrap();
        next.api_base_url.clone_from(&base);
        next.model = "sample-1.0".into();
        // Install the saved association in the isolated fixture.
        next.api_protocol = protocol.into();
        let db = state.db.lock().unwrap();
        let tx = db.unchecked_transaction().unwrap();
        store_settings(&tx, &next).unwrap();
        tx.commit().unwrap();
        drop(db);
        assert_eq!(old.api_protocol, "openai");
        let start = r#"{"part_of_speech":"adj.","meaning":""#;
        let end = r#"分段释义"}"#;
        let response = match protocol {
            "anthropic" => json!({"content":[{"type":"thinking","text":"ignore"},{"type":"text","text":start},{"type":"text","text":end}]}),
            _ => json!({"candidates":[{"content":{"parts":[{"text":start},{"text":end}]}}]}),
        }.to_string();
        let server = serve(listener, 200, vec![response.clone(), response]);
        let updated = complete(&state, &save(&state, "robust", SENTENCE)).unwrap();
        assert_eq!(updated.meaning_zh.as_deref(), Some("分段释义"));
        let checked = translation::check_connection(
            &state,
            &base,
            &next.model,
            Some("temporary-fixture"),
            None,
        )
        .unwrap();
        assert_eq!(checked.meaning, "分段释义");
        for (request, key) in server
            .join()
            .unwrap()
            .into_iter()
            .zip(["stored-fixture", "temporary-fixture"])
        {
            let (path, prompt) = if protocol == "anthropic" {
                assert_eq!(request.headers["x-api-key"], key);
                assert_eq!(request.headers["anthropic-version"], "2023-06-01");
                assert!(!request.headers.contains_key("x-goog-api-key"));
                assert_eq!(request.body["max_tokens"], 1024);
                assert_eq!(request.body["model"], next.model);
                assert!(request.body["system"].is_string());
                assert_eq!(request.body["messages"][0]["role"], "user");
                ("/v1/messages", &request.body["messages"][0]["content"])
            } else {
                assert_eq!(request.headers["x-goog-api-key"], key);
                assert!(!request.headers.contains_key("x-api-key"));
                assert!(request.body["systemInstruction"]["parts"][0]["text"].is_string());
                assert_eq!(
                    request.body["generationConfig"]["responseMimeType"],
                    "application/json"
                );
                assert_eq!(request.body["contents"][0]["role"], "user");
                (
                    "/v1beta/models/sample-1.0:generateContent",
                    &request.body["contents"][0]["parts"][0]["text"],
                )
            };
            assert_eq!(request.line, format!("POST {path} HTTP/1.1"));
            assert!(!request.headers.contains_key("authorization"));
            assert!(!request.body.to_string().contains(key));
            assert!(prompt.as_str().unwrap().contains("robust"));
            if key == "stored-fixture" {
                assert!(prompt.as_str().unwrap().contains(SENTENCE));
            }
        }
    }
}

#[test]
fn different_origin_or_protocol_cannot_receive_saved_key() {
    let source = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let dest = TcpListener::bind(("127.0.0.1", 0)).unwrap();
    let state = state(&source, Some("stored-fixture"));
    let old = settings_snapshot(&state).unwrap();
    let other_base = format!("http://{}", dest.local_addr().unwrap());
    for (base, protocol) in [(&other_base, "openai"), (&old.api_base_url, "gemini")] {
        let mut next = settings_snapshot(&state).unwrap();
        next.api_base_url = base.clone();
        next.api_protocol = protocol.into();
        assert!(state
            .persist_settings(&old, &mut next, None)
            .unwrap_err()
            .contains("重新填写"));
        assert!(
            translation::check_connection(&state, base, "model", Some(" "), Some(protocol))
                .unwrap_err()
                .contains("请先输入")
        );
    }
    for listener in [source, dest] {
        listener.set_nonblocking(true).unwrap();
        assert_eq!(
            listener.accept().unwrap_err().kind(),
            std::io::ErrorKind::WouldBlock
        );
    }
}
