use super::*;
use serde_json::json;
use std::collections::HashMap;

fn status(
    dir: &Path,
    data: &Value,
    cache: &mut HashMap<String, bool>,
) -> (&'static str, Vec<String>) {
    let cards = data["cards"]
        .as_array()
        .map(Vec::as_slice)
        .unwrap_or_default();
    if cards.is_empty()
        || cards
            .iter()
            .any(|c| c["take"].as_str().unwrap_or("").is_empty())
    {
        return if has_script(data) {
            ("draft", vec![])
        } else {
            ("missing", vec!["Script and narration".into()])
        };
    }
    let mut missing = vec![];
    let mut check = |take: &Value, label: String| {
        let digest = take.as_str().unwrap_or("");
        if !*cache
            .entry(digest.to_string())
            .or_insert_with(|| read_audio(dir, digest).is_ok())
        {
            missing.push(label);
        }
    };
    for (i, c) in cards.iter().enumerate() {
        check(&c["take"], format!("Scene {} narration", i + 1));
    }
    if let Some(track) = data.get("soundtrack") {
        check(&track["take"], "Background music".to_string());
    }
    if missing.is_empty() && assets(data).is_err() {
        missing.push("Valid scene details".to_owned());
    }
    match backgrounds::ids(data) {
        Ok(keys) => {
            for (i, key) in keys.iter().enumerate() {
                if !*cache
                    .entry(format!("background:{key}"))
                    .or_insert_with(|| backgrounds::read(dir, key).is_ok())
                {
                    missing.push(format!("Background {}", i + 1));
                }
            }
        }
        Err(_) => missing.push("Valid background details".to_owned()),
    }
    (
        if missing.is_empty() {
            "ready"
        } else {
            "missing"
        },
        missing,
    )
}

// A file may have changed since the home screen was populated. Verify it
// before the editor switches projects or attempts to generate any narration.
pub(super) fn open_saved(dir: &Path, previous: bool) -> Result<Value, String> {
    let p = versions(dir)
        .get(usize::from(previous))
        .and_then(|path| unpack(path))
        .ok_or("This saved version is unreadable.")?;
    if p["cards"].as_array().is_some_and(|cards| !cards.is_empty())
        && status(dir, &p, &mut HashMap::new()).0 != "ready"
    {
        return Err("The saved lesson is incomplete.".into());
    }
    Ok(p)
}

fn has_script(data: &Value) -> bool {
    data["draft"]
        .as_str()
        .is_some_and(|text| !text.trim().is_empty())
}

// Compare adjacent playable saves only. Never attribute a change to a
// particular save if an unreadable checkpoint sits between the two.
fn scene_change(before: &Value, after: &Value) -> Option<Value> {
    let old = before["cards"].as_array()?;
    let new = after["cards"].as_array()?;
    if old.len() != new.len() {
        return Some(json!({"from":old.len(),"to":new.len()}));
    }
    let changed: Vec<_> = old
        .iter()
        .zip(new)
        .enumerate()
        .filter(|(_, (a, b))| a != b)
        .collect();
    if changed.is_empty() {
        return None;
    }
    if changed.len() > 1 {
        return Some(json!({"count":changed.len()}));
    }
    let (index, (a, b)) = changed[0];
    let mut fields = Vec::new();
    if a["text"] != b["text"] {
        fields.push("words");
    } else if a["take"] != b["take"] {
        fields.push("narration");
    }
    if a["background"] != b["background"] {
        fields.push("background");
    }
    Some(json!({"scene":index+1,"fields":fields}))
}

fn list(dir: &Path) -> Vec<Value> {
    let mut cache = HashMap::new();
    let mut previous = None;
    let mut rows = Vec::new();
    for path in versions(dir).into_iter().rev() {
        let Some(when) = path.file_stem().and_then(|s| s.to_str()) else {
            continue;
        };
        let Some(p) = unpack(&path) else {
            previous = None;
            rows.push(json!({"version":when,"when":when,"state":"unreadable","missing":[]}));
            continue;
        };
        let (state, missing) = status(dir, &p, &mut cache);
        let change = if state == "ready" {
            previous.as_ref().and_then(|old| scene_change(old, &p))
        } else {
            None
        };
        rows.push(json!({
            "version":when,"when":when,"title":p["title"],"revision":p["revision"],
            "scenes":p["cards"].as_array().unwrap().len(),"state":state,"missing":missing,
            "hasScript":has_script(&p),"change":change
        }));
        previous = (state == "ready").then_some(p);
    }
    rows.reverse();
    rows
}

fn recover(
    dir: &Path,
    version: &str,
    new_dir: &Path,
    new_project: &str,
    script_only: bool,
) -> Result<Value, String> {
    if !id(new_project, 32) || new_dir.exists() {
        return Err("Choose a new recovery destination.".into());
    }
    // Only use a validated checkpoint returned by the directory listing.
    let mut p = versions(dir)
        .iter()
        .find(|f| f.file_stem().and_then(|s| s.to_str()) == Some(version))
        .and_then(|f| unpack(f))
        .ok_or("This saved version is unavailable.")?;
    let (state, missing) = status(dir, &p, &mut HashMap::new());
    if script_only && !has_script(&p) {
        return Err("This version has no saved script.".into());
    }
    if !script_only && !missing.is_empty() {
        return Err(format!("Missing media: {}", missing.join(", ")));
    }
    let title = p["title"]
        .as_str()
        .filter(|t| !t.is_empty())
        .unwrap_or("Lesson")
        .chars()
        .take(45)
        .collect::<String>();
    p["title"] = json!(format!("{title} (Recovered)"));
    p["id"] = json!(new_project);
    if state == "ready" && !script_only {
        let bytes = portable_bytes(dir, &p)?;
        return import(new_dir, new_project, &bytes);
    }
    // A script copy starts with clean lesson defaults. References to missing
    // recordings, pictures, templates or music must never follow it.
    let mut draft = json!({
        "version":1, "id":new_project, "title":p["title"], "draft":p["draft"],
        "source":"", "columns":p["columns"].as_bool().unwrap_or(false),
        "style":"Paper", "characterStyle":"modern", "revision":1,
        "cards":[], "assets":{}, "captions":[], "notes":[]
    });
    if let Some(rules) = p.get("pronunciations") {
        draft["pronunciations"] = rules.clone();
    }
    fs::create_dir(new_dir).map_err(|e| e.to_string())?;
    if let Err(error) = checkpoint(new_dir, &draft) {
        let _ = fs::remove_dir_all(new_dir);
        return Err(error);
    }
    Ok(draft)
}

#[tauri::command]
pub async fn project_versions(app: AppHandle, project: String) -> Result<Vec<Value>, String> {
    let dir = folder(&app, &project)?;
    tauri::async_runtime::spawn_blocking(move || list(&dir))
        .await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn recover_checkpoint(
    app: AppHandle,
    project: String,
    version: String,
    new_project: String,
    script_only: Option<bool>,
) -> Result<Value, String> {
    let original = folder(&app, &project)?;
    let target = folder(&app, &new_project)?;
    tauri::async_runtime::spawn_blocking(move || {
        recover(
            &original,
            &version,
            &target,
            &new_project,
            script_only.unwrap_or(false),
        )
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn damaged_saves_stay_visible_and_never_replace_the_original() {
        let base = std::env::temp_dir().join(format!("os-history-{}", number()));
        let id = "a".repeat(32);
        let dir = base.join(&id);
        let p =
            json!({"version":1,"id":id,"title":"Library","source":"","draft":"First","cards":[]});
        checkpoint(&dir, &p).unwrap();
        let old = versions(&dir)[0].clone();
        checkpoint(&dir, &p).unwrap();
        let latest = versions(&dir)[0].clone();
        fs::write(&latest, b"interrupted").unwrap();
        let recent = recent_in(&base).unwrap();
        assert_eq!(recent.len(), 1);
        assert_eq!(recent[0]["recovered"], true);
        assert_eq!(recent[0]["title"], "Library");
        assert!(open_saved(&dir, false).is_err());
        assert_eq!(open_saved(&dir, true).unwrap(), p);
        let rows = list(&dir);
        assert_eq!(rows[0]["state"], "unreadable");
        assert_eq!(rows[1]["state"], "draft");
        let new_id = "b".repeat(32);
        let restore = |index: usize| {
            recover(
                &dir,
                rows[index]["version"].as_str().unwrap(),
                &base.join(&new_id),
                &new_id,
                true,
            )
        };
        assert!(restore(0).is_err());
        assert_eq!(restore(1).unwrap()["draft"], "First");
        assert_eq!(fs::read(&latest).unwrap(), b"interrupted");
        assert_eq!(unpack(&old).unwrap(), p);
        // An otherwise valid save with a different identity cannot stand in for this one.
        fs::copy(&versions(&base.join(&new_id))[0], &old).unwrap();
        let recent = recent_in(&base).unwrap();
        let row = recent.iter().find(|v| v["id"] == id).unwrap();
        assert_eq!(row["unreadable"], true);
        assert!(list(&dir).iter().all(|v| v["state"] == "unreadable"));
        fs::remove_dir_all(base).unwrap();
    }

    #[test]
    fn distinguishes_scene_changes_from_a_rename() {
        let before = json!({"cards":[{"text":"Start"},{"text":"Update","background":{"id":"a"}}]});
        let mut after = before.clone();
        after["title"] = json!("Revised");
        assert!(scene_change(&before, &after).is_none());
        after["cards"][1]["text"] = json!("Reminder");
        assert_eq!(
            scene_change(&before, &after).unwrap(),
            json!({"scene":2,"fields":["words"]})
        );
        let mut office = after.clone();
        office["cards"][1]["background"]["id"] = json!("b");
        assert_eq!(
            scene_change(&after, &office).unwrap(),
            json!({"scene":2,"fields":["background"]})
        );
        office["cards"][0]["text"] = json!("New");
        assert_eq!(scene_change(&before, &office).unwrap(), json!({"count":2}));
    }

    #[test]
    fn recovery_is_independent_and_verifies_all_audio() {
        let base = std::env::temp_dir().join(format!("os-restore-{}", number()));
        let dir = base.join("original");
        let new = base.join("new");
        let new_id = "3".repeat(32);
        fs::create_dir_all(dir.join("takes")).unwrap();
        let mut wav = include_bytes!("../../../fixtures/listen.wav").to_vec();
        let mut asset = || {
            let key = format!("{:x}", Sha256::digest(&wav));
            file(&dir.join(format!("takes/{key}.wav")), &wav).unwrap();
            wav[200] ^= 42;
            key
        };
        let key = asset();
        let music = asset();
        let p = json!({"version":1,"revision":5,"id":"project","title":"Listen","source":"hello","draft":"hello",
            "notes":[],"cards":[{"text":"hello","heading":"Hello","art":"Listen","wordIds":["a"],"take":key,
            "hostRig":{"pose":"cover","actor":"olive"}}],"soundtrack":{"take":music}});
        checkpoint(&dir, &p).unwrap();
        let rows = list(&dir);
        let version = rows[0]["version"].as_str().unwrap();
        assert_eq!(rows[0]["state"], "ready");
        assert!(editable_version(&dir, "project", 5).is_ok());
        assert!(editable_version(&dir, "project", 6).is_err());
        assert!(recover(&dir, "../escape", &new, &new_id, false).is_err());
        let copy = recover(&dir, version, &new, &new_id, false).unwrap();
        assert_eq!(copy["id"], new_id);
        assert_eq!(copy["cards"], p["cards"]);
        assert_eq!(copy["title"], "Listen (Recovered)");
        assert!(recover(&dir, version, &new, &new_id, false).is_err());
        assert_eq!(unpack(&versions(&dir)[0]).unwrap(), p);
        fs::write(dir.join(format!("takes/{music}.wav")), b"corrupt").unwrap();
        assert_eq!(list(&dir)[0]["missing"], json!(["Background music"]));
        assert!(open_saved(&dir, false).is_err());
        let damaged = base.join("damaged");
        assert!(recover(&dir, version, &damaged, &new_id, false).is_err());
        assert!(!damaged.exists());
        assert_eq!(list(&dir)[0]["hasScript"], true);
        let draft = recover(&dir, version, &damaged, &new_id, true).unwrap();
        assert_eq!(draft["draft"], "hello");
        assert_eq!(list(&damaged)[0]["state"], "draft");
        assert_eq!(draft["cards"], json!([]));
        assert!(!damaged.join("takes").exists());
        assert_eq!(unpack(&versions(&dir)[0]).unwrap(), p);
        assert_eq!(list(&new)[0]["state"], "ready");
        assert!(portable_bytes(&new, &copy).is_ok());
        fs::remove_dir_all(base).unwrap();
    }
    #[test]
    fn incomplete_draft_recovers_only_its_text() {
        let base = std::env::temp_dir().join(format!("os-draft-{}", number()));
        let dir = base.join("original");
        let draft = json!({"version":1,"source":"hello","draft":"updated draft","cards":[{}],
            "assets":{"bad":1},"soundtrack":{"take":"bogus"},"captions":["old"]});
        checkpoint(&dir, &draft).unwrap();
        let rows = list(&dir);
        assert_eq!(rows[0]["state"], "draft");
        let copy = recover(
            &dir,
            rows[0]["version"].as_str().unwrap(),
            &base.join("new"),
            &"1".repeat(32),
            true,
        )
        .unwrap();
        assert_eq!(copy["draft"], "updated draft");
        assert_eq!(copy["cards"], json!([]));
        assert!(copy.get("soundtrack").is_none());
        assert_eq!(copy["assets"], json!({}));
        fs::remove_dir_all(base).unwrap();
    }
}
