use crate::files::{file, number, root};
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    AppHandle,
};

static WRITER: Mutex<()> = Mutex::new(());
fn id(key: &str, n: usize) -> bool {
    key.len() == n && key.bytes().all(|b| b.is_ascii_hexdigit())
}
fn folder(app: &AppHandle, project: &str) -> Result<PathBuf, String> {
    if !id(project, 32) {
        return Err("Invalid project identifier".into());
    }
    Ok(root(app)?.join("projects").join(project))
}
fn versions(dir: &Path) -> Vec<PathBuf> {
    let mut v = vec![];
    if let Ok(rd) = fs::read_dir(dir) {
        for e in rd.flatten() {
            let p = e.path();
            if p.extension().and_then(|x| x.to_str()) == Some("osexplain")
                && p.file_stem()
                    .is_some_and(|x| x.to_string_lossy().bytes().all(|n| n.is_ascii_digit()))
            {
                v.push(p)
            }
        }
    }
    v.sort_unstable_by(|a, b| b.cmp(a));
    v
}
fn unpack(p: &Path) -> Option<Value> {
    let envelope: Value = serde_json::from_slice(&fs::read(p).ok()?).ok()?;
    let body = envelope.get("payload")?.as_str()?;
    if format!("{:x}", Sha256::digest(body.as_bytes())) != envelope.get("sha256")?.as_str()? {
        return None;
    }
    let data: Value = serde_json::from_str(body).ok()?;
    (data["version"] == 1 && data["cards"].is_array() && data["source"].is_string()).then_some(data)
}
fn checkpoint(dir: &Path, data: &Value) -> Result<(), String> {
    let _lock = WRITER.lock().map_err(|_| "Another save is in progress.")?;
    let body = serde_json::to_string(data).map_err(|e| e.to_string())?;
    if body.len() > 4_000_000
        || data["version"] != 1
        || !data["cards"].is_array()
        || !data["source"].is_string()
    {
        return Err("Invalid project".into());
    }
    fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    let now = number();
    let temp = dir.join(format!("{now}.tmp"));
    let dest = dir.join(format!("{now}.osexplain"));
    let payload = serde_json::json!({"sha256":format!("{:x}",Sha256::digest(body.as_bytes())),"payload":body});
    file(&temp, payload.to_string().as_bytes())?;
    fs::rename(&temp, &dest).map_err(|e| e.to_string())?;
    if unpack(&dest).is_none() {
        return Err("Could not verify this save. The previous copy is intact.".into());
    }
    let mut kept = 0;
    for p in versions(dir) {
        if unpack(&p).is_some() {
            kept += 1;
            if kept > 5 {
                let _ = fs::remove_file(p);
            }
        }
    }
    Ok(())
}
#[tauri::command]
pub fn save_project(app: AppHandle, data: Value) -> Result<(), String> {
    let dir = folder(&app, data["id"].as_str().unwrap_or(""))?;
    checkpoint(&dir, &data)
}
#[tauri::command]
pub fn recent(app: AppHandle) -> Result<Vec<Value>, String> {
    let mut items = vec![];
    if let Ok(entries) = fs::read_dir(root(&app)?.join("projects")) {
        for entry in entries.flatten() {
            let key = entry.file_name().to_string_lossy().into_owned();
            if !id(&key, 32) {
                continue;
            }
            for (i, path) in versions(&entry.path()).iter().enumerate() {
                if let Some(p) = unpack(path) {
                    items.push(serde_json::json!({"id":key,"title":p["title"],"when":path.file_stem().unwrap().to_string_lossy(),"recovered":i>0}));
                    break;
                }
            }
        }
    }
    items.sort_by(|a, b| b["when"].as_str().cmp(&a["when"].as_str()));
    Ok(items)
}
#[tauri::command]
pub fn load_project(app: AppHandle, project: String, previous: bool) -> Result<Value, String> {
    versions(&folder(&app, &project)?)
        .iter()
        .filter_map(|p| unpack(p))
        .nth(previous as usize)
        .ok_or_else(|| "No earlier complete copy is available.".into())
}
#[tauri::command]
pub fn put_take(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected audio".into());
    };
    if bytes.len() < 76
        || bytes.len() > 32_000_000
        || &bytes[32..36] != b"RIFF"
        || &bytes[40..44] != b"WAVE"
    {
        return Err("Invalid WAV recording".into());
    }
    let dir = folder(
        &app,
        std::str::from_utf8(&bytes[..32]).map_err(|_| "Invalid project")?,
    )?
    .join("takes");
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    let digest = format!("{:x}", Sha256::digest(&bytes[32..]));
    let path = dir.join(format!("{}.wav", digest));
    if !path.exists() {
        let temp = dir.join(format!("{}.tmp", number()));
        file(&temp, &bytes[32..])?;
        fs::rename(temp, &path).map_err(|e| e.to_string())?;
    } else if fs::read(&path).map_err(|e| e.to_string())? != bytes[32..] {
        return Err("A saved take needs repair.".into());
    }
    Ok(digest)
}
#[tauri::command]
pub fn get_take(app: AppHandle, project: String, digest: String) -> Result<Response, String> {
    if !id(&digest, 64) {
        return Err("Invalid take".into());
    }
    let p = folder(&app, &project)?
        .join("takes")
        .join(format!("{}.wav", digest));
    let b = fs::read(p).map_err(|e| e.to_string())?;
    if format!("{:x}", Sha256::digest(&b)) != digest {
        return Err("The recording changed on disk.".into());
    }
    Ok(Response::new(b))
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn retain_five_and_recover() {
        let d = std::env::temp_dir().join(format!("explainer-test-{}", number()));
        for i in 0..7 {
            checkpoint(
                &d,
                &serde_json::json!({"version":1,"source":"test","cards":[],"rev":i}),
            )
            .unwrap();
        }
        assert_eq!(versions(&d).len(), 5);
        fs::write(d.join("interrupted.tmp"), b"incomplete").unwrap();
        fs::write(&versions(&d)[0], b"{}").unwrap();
        assert_eq!(
            versions(&d).iter().find_map(|p| unpack(p)).unwrap()["rev"],
            5
        );
        assert!(!id("../other", 8));
        fs::remove_dir_all(d).unwrap();
    }
}

// Portable copies use a fixed layout. Names read from a ZIP never become filesystem paths.
fn assets(p: &Value) -> Result<Vec<String>, String> {
    let cards = p["cards"].as_array().ok_or("Missing scenes")?;
    if p["version"] != 1
        || cards.is_empty()
        || cards.len() > 90
        || !p["source"].is_string()
        || !p["title"].is_string()
        || !p["draft"].is_string()
        || !p["notes"].is_array()
    {
        return Err("Unsupported project".into());
    }
    let mut keys = Vec::new();
    for c in cards {
        if !c["text"].is_string()
            || !c["wordIds"].is_array()
            || !c["heading"].is_string()
            || !c["art"].is_string()
        {
            return Err("Invalid scene".into());
        }
        let digest = c["take"].as_str().ok_or("Missing take")?;
        if !id(digest, 64) {
            return Err("Bad audio reference".into());
        }
        let key = digest.to_string();
        if !keys.contains(&key) {
            keys.push(key);
        }
    }
    Ok(keys)
}
fn portable_bytes(dir: &Path, p: &Value) -> Result<Vec<u8>, String> {
    use std::io::Cursor;
    let mut zip = zip::ZipWriter::new(Cursor::new(Vec::new()));
    let opt =
        zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Stored);
    zip.start_file("project.json", opt)
        .map_err(|e| e.to_string())?;
    std::io::Write::write_all(&mut zip, p.to_string().as_bytes()).map_err(|e| e.to_string())?;
    let mut total = 0;
    for key in assets(p)? {
        let rel = format!("takes/{key}.wav");
        let wav = fs::read(dir.join(&rel)).map_err(|e| e.to_string())?;
        total += wav.len();
        if total > 64_000_000 || format!("{:x}", Sha256::digest(&wav)) != key {
            return Err("Recording verification or size check failed".into());
        }
        zip.start_file(rel, opt).map_err(|e| e.to_string())?;
        std::io::Write::write_all(&mut zip, &wav).map_err(|e| e.to_string())?;
    }
    Ok(zip.finish().map_err(|e| e.to_string())?.into_inner())
}
fn import(dir: &Path, project: &str, bytes: &[u8]) -> Result<Value, String> {
    use std::io::{Cursor, Read};
    if bytes.len() > 70_000_000 || dir.exists() {
        return Err("Choose a new project or smaller file.".into());
    }
    let mut zip =
        zip::ZipArchive::new(Cursor::new(bytes)).map_err(|_| "This is not a portable lesson.")?;
    if zip.len() > 91 {
        return Err("Too many assets".into());
    }
    let mut read = |name: &str, limit: u64| -> Result<Vec<u8>, String> {
        let f = zip.by_name(name).map_err(|_| "Missing entry")?;
        if f.compression() != zip::CompressionMethod::Stored || f.size() > limit {
            return Err("Unsupported recording".into());
        }
        let mut data = vec![];
        f.take(limit + 1)
            .read_to_end(&mut data)
            .map_err(|e| e.to_string())?;
        if data.len() as u64 > limit {
            return Err("Oversized asset".into());
        }
        Ok(data)
    };
    let mut data: Value = serde_json::from_slice(&read("project.json", 4_000_000)?)
        .map_err(|_| "Invalid manifest")?;
    let keys = assets(&data)?;
    data["id"] = Value::from(project);
    fs::create_dir_all(dir.parent().ok_or("Missing folder")?).map_err(|e| e.to_string())?;
    fs::create_dir(dir).map_err(|e| e.to_string())?;
    let result = (|| {
        fs::create_dir(dir.join("takes")).map_err(|e| e.to_string())?;
        let mut total = 0;
        for digest in keys {
            let rel = format!("takes/{digest}.wav");
            let wave = read(&rel, 32_000_000)?;
            total += wave.len();
            if total > 64_000_000
                || wave.len() < 44
                || &wave[..4] != b"RIFF"
                || &wave[8..12] != b"WAVE"
                || format!("{:x}", Sha256::digest(&wave)) != digest
            {
                return Err("A recording did not match the project.".into());
            }
            file(&dir.join(rel), &wave)?;
        }
        checkpoint(dir, &data)?;
        Ok(data)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(dir);
    }
    result
}
#[tauri::command]
pub fn portable_copy(
    app: AppHandle,
    project: String,
    last: tauri::State<'_, crate::files::Latest>,
) -> Result<String, String> {
    let dir = folder(&app, &project)?;
    let p = versions(&dir)
        .iter()
        .find_map(|x| unpack(x))
        .ok_or("First save the project.")?;
    let data = portable_bytes(&dir, &p)?;
    let dest = crate::files::exports(&app)?.join("Projects");
    fs::create_dir_all(&dest).map_err(|e| e.to_string())?;
    let path = dest.join(format!("Lesson-{}.osexplain", number()));
    file(&path, &data)?;
    *last.0.lock().map_err(|_| "Folder unavailable")? = Some(dest);
    Ok(path.to_string_lossy().into_owned())
}
#[tauri::command]
pub fn import_copy(app: AppHandle, request: Request<'_>) -> Result<Value, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Choose an .osexplain project.".into());
    };
    let new_id = format!("{:032x}", number());
    import(&folder(&app, &new_id)?, &new_id, bytes)
}
#[cfg(test)]
mod ziptests {
    use super::*;
    #[test]
    fn roundtrip() {
        let base = std::env::temp_dir().join(format!("explainer-zip-{}", number()));
        fs::create_dir_all(base.join("takes")).unwrap();
        let wav = &include_bytes!("../../fixtures/listen.wav")[..];
        let key = format!("{:x}", Sha256::digest(wav));
        let rel = format!("takes/{key}.wav");
        file(&base.join(&rel), wav).unwrap();
        let p = serde_json::json!({"version":1,"title":"Audio","source":"listen","draft":"listen","notes":[],"cards":[{"text":"listen","heading":"listen","art":"Listen","wordIds":["a"],"take":key}]});
        let mut z = portable_bytes(&base, &p).unwrap();
        let target = base.join("test");
        assert!(import(&target, "new", &z).is_ok());
        assert_eq!(fs::read(target.join(rel)).unwrap(), wav);
        assert!(import(&target, "bad", &z).is_err());
        let k = z.len() / 2;
        z[k] ^= 5;
        assert!(import(&base.join("tampered"), "bad", &z).is_err());
        fs::remove_dir_all(base).unwrap();
    }
}
