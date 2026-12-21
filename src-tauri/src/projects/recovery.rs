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
        return if data["draft"].as_str().is_some_and(|t| !t.trim().is_empty()) {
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

fn list(dir: &Path) -> Vec<Value> {
    let mut cache = HashMap::new();
    versions(dir)
        .iter()
        .filter_map(|path| {
            let p = unpack(path)?;
            let when = path.file_stem()?.to_str()?;
            let (state, missing) = status(dir, &p, &mut cache);
            Some(json!({"version":when,"when":when,"title":p["title"],
            "scenes":p["cards"].as_array()?.len(),"state":state,"missing":missing}))
        })
        .collect()
}

fn recover(dir: &Path, version: &str, new_dir: &Path, new_project: &str) -> Result<Value, String> {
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
    if !missing.is_empty() {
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
    if state == "ready" {
        let bytes = portable_bytes(dir, &p)?;
        return import(new_dir, new_project, &bytes);
    }
    p["cards"] = json!([]);
    p["assets"] = json!({});
    p["captions"] = json!([]);
    p.as_object_mut()
        .ok_or("Invalid project")?
        .remove("backgrounds");
    p.as_object_mut()
        .ok_or("Invalid project")?
        .remove("soundtrack");
    fs::create_dir(new_dir).map_err(|e| e.to_string())?;
    checkpoint(new_dir, &p)?;
    Ok(p)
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
) -> Result<Value, String> {
    let original = folder(&app, &project)?;
    let target = folder(&app, &new_project)?;
    tauri::async_runtime::spawn_blocking(move || {
        recover(&original, &version, &target, &new_project)
    })
    .await
    .map_err(|e| e.to_string())?
}

#[cfg(test)]
mod tests {
    use super::*;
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
        assert!(recover(&dir, "../escape", &new, &new_id).is_err());
        let copy = recover(&dir, version, &new, &new_id).unwrap();
        assert_eq!(copy["id"], new_id);
        assert_eq!(copy["cards"], p["cards"]);
        assert_eq!(copy["title"], "Listen (Recovered)");
        assert!(recover(&dir, version, &new, &new_id).is_err());
        assert_eq!(unpack(&versions(&dir)[0]).unwrap(), p);
        fs::write(dir.join(format!("takes/{music}.wav")), b"corrupt").unwrap();
        assert_eq!(list(&dir)[0]["missing"], json!(["Background music"]));
        assert!(recover(&dir, version, &base.join("damaged"), &new_id).is_err());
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
        )
        .unwrap();
        assert_eq!(copy["draft"], "updated draft");
        assert_eq!(copy["cards"], json!([]));
        assert!(copy.get("soundtrack").is_none());
        assert_eq!(copy["assets"], json!({}));
        fs::remove_dir_all(base).unwrap();
    }
}
