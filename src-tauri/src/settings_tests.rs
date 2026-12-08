use super::*;
use std::sync::{atomic::AtomicUsize, Arc};

#[derive(Clone, Default)]
struct MockCredentials {
    reads: Arc<AtomicUsize>,
    value: Arc<Mutex<Option<String>>>,
    reject_write: bool,
}

impl CredentialStore for MockCredentials {
    fn read(&self) -> Result<Option<String>, String> {
        self.reads.fetch_add(1, Ordering::SeqCst);
        Ok(self.value.lock().unwrap().clone())
    }

    fn write(&self, value: &str) -> Result<(), String> {
        if self.reject_write {
            return Err("write denied".into());
        }
        *self.value.lock().unwrap() = Some(value.into());
        Ok(())
    }
}

fn state(credentials: &MockCredentials) -> AppState {
    let db = Connection::open_in_memory().unwrap();
    init_schema(&db).unwrap();
    AppState {
        db: Mutex::new(db),
        capture_busy: AtomicBool::new(false),
        popup: Mutex::default(),
        client: Client::new(),
        api_key_cache: Mutex::default(),
        settings_change: Mutex::default(),
        credentials: Box::new(credentials.clone()),
    }
}

#[test]
fn startup_settings_use_cache_then_marker_without_credential_reads() {
    let credentials = MockCredentials::default();
    let state = state(&credentials);
    assert!(!settings_snapshot(&state).unwrap().has_api_key);
    store_key_presence(&state.db.lock().unwrap(), true).unwrap();
    assert!(settings_snapshot(&state).unwrap().has_api_key);
    *state.api_key_cache.lock().unwrap() = Some(None);
    assert!(!settings_snapshot(&state).unwrap().has_api_key);
    assert_eq!(credentials.reads.load(Ordering::SeqCst), 0);
}

#[test]
fn replacement_key_is_written_without_a_read_and_only_presence_is_persisted() {
    let credentials = MockCredentials::default();
    *credentials.value.lock().unwrap() = Some("old-fixture".into());
    let state = state(&credentials);
    let old = settings_snapshot(&state).unwrap();
    let mut next = settings_snapshot(&state).unwrap();
    state
        .persist_settings(&old, &mut next, Some("new-fixture"))
        .unwrap();
    assert!(next.has_api_key);
    assert_eq!(state.api_key().unwrap().as_deref(), Some("new-fixture"));
    assert_eq!(
        credentials.value.lock().unwrap().as_deref(),
        Some("new-fixture")
    );
    *state.api_key_cache.lock().unwrap() = None;
    assert!(settings_snapshot(&state).unwrap().has_api_key);
    assert_eq!(credentials.reads.load(Ordering::SeqCst), 0);
    let db = state.db.lock().unwrap();
    assert_eq!(get_setting(&db, "has_api_key", ""), "1");
    assert!(!db
        .query_row(
            "SELECT EXISTS(SELECT 1 FROM settings WHERE value LIKE '%fixture%')",
            [],
            |row| row.get::<_, bool>(0)
        )
        .unwrap());
    assert!(!serde_json::to_string(&next).unwrap().contains("fixture"));
}

#[test]
fn legacy_save_confirms_presence_once_and_later_lookup_refreshes_it() {
    let credentials = MockCredentials::default();
    *credentials.value.lock().unwrap() = Some("legacy-fixture".into());
    let state = state(&credentials);
    let old = settings_snapshot(&state).unwrap();
    let mut next = settings_snapshot(&state).unwrap();
    state.persist_settings(&old, &mut next, None).unwrap();
    assert!(next.has_api_key);
    assert_eq!(
        get_setting(&state.db.lock().unwrap(), "has_api_key", ""),
        "1"
    );
    *state.api_key_cache.lock().unwrap() = None;
    state.persist_settings(&old, &mut next, None).unwrap();
    assert_eq!(credentials.reads.load(Ordering::SeqCst), 1);
    *credentials.value.lock().unwrap() = None;
    assert_eq!(state.api_key().unwrap(), None);
    assert_eq!(
        get_setting(&state.db.lock().unwrap(), "has_api_key", ""),
        "0"
    );
}

#[test]
fn rejected_credential_write_rolls_back_settings_and_presence() {
    let credentials = MockCredentials {
        reject_write: true,
        ..Default::default()
    };
    let state = state(&credentials);
    let old = settings_snapshot(&state).unwrap();
    let mut next = settings_snapshot(&state).unwrap();
    next.model = "replacement".into();
    assert!(state
        .persist_settings(&old, &mut next, Some("fixture"))
        .is_err());
    let actual = settings_snapshot(&state).unwrap();
    assert_eq!(actual.model, old.model);
    assert!(!actual.has_api_key);
    assert_eq!(credentials.reads.load(Ordering::SeqCst), 0);
}

#[test]
fn legacy_key_isolated_on_switch_and_same_origin_edits_reuse_it() {
    let credentials = MockCredentials::default();
    *credentials.value.lock().unwrap() = Some("legacy-fixture".into());
    let state = state(&credentials);
    let old = settings_snapshot(&state).unwrap();
    let mut next = settings_snapshot(&state).unwrap();
    next.api_base_url = "https://another.example/v1".into();
    next.api_protocol = "anthropic".into();
    assert!(state.persist_settings(&old, &mut next, None).is_err());
    assert_eq!(settings_snapshot(&state).unwrap().api_protocol, "openai");
    state
        .persist_settings(&old, &mut next, Some("replacement"))
        .unwrap();
    let saved = settings_snapshot(&state).unwrap();
    assert_eq!(saved.api_protocol, "anthropic");
    next.api_base_url = "https://ANOTHER.example:443/proxy".into();
    next.model = "different-model".into();
    state.persist_settings(&saved, &mut next, None).unwrap();
    for other in ["http://another.example", "https://another.example:8443"] {
        assert!(!translation::same_provider(&saved, other, "anthropic"));
    }
    assert_eq!(state.api_key().unwrap().as_deref(), Some("replacement"));
}

#[test]
fn offline_capture_with_explicit_absent_key_never_reads_credentials() {
    let credentials = MockCredentials::default();
    let state = state(&credentials);
    store_key_presence(&state.db.lock().unwrap(), false).unwrap();
    assert!(cloud_settings(&state).unwrap().is_none());
    assert_eq!(credentials.reads.load(Ordering::SeqCst), 0);
}
