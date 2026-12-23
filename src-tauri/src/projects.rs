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

// Same resource bounds as scene/duration.js. The decoded mix is mono f32
// at 44.1 kHz. A continuous WAV uses a 44-byte header and i16 samples.
pub(crate) const MAX_SCENES: usize = 4096;
const MAX_MIX_SECONDS: usize = 768 * 1024 * 1024 / 4 / 44_100;
const MAX_TAKE_BYTES: usize = 44 + MAX_MIX_SECONDS * 44_100 * 2;
const MAX_AUDIO_BYTES: usize = 416 * 1024 * 1024;
pub(crate) const MAX_PORTABLE: usize = 512 * 1024 * 1024;
const MAX_MANIFEST: usize = 16 * 1024 * 1024;

fn valid_take_header(wave: &[u8], size: usize) -> bool {
    if !(44..=MAX_TAKE_BYTES).contains(&size)
        || wave.len() < 44
        || &wave[..4] != b"RIFF"
        || &wave[8..12] != b"WAVE"
    {
        return false;
    }
    if size <= 32_000_000 {
        return true;
    }
    let u32_at =
        |offset: usize| u32::from_le_bytes(wave[offset..offset + 4].try_into().unwrap()) as usize;
    size % 2 == 0
        && u32_at(4) == size - 8
        && &wave[12..16] == b"fmt "
        && u32_at(16) == 16
        && wave[20..24] == [1, 0, 1, 0]
        && u32_at(24) == 44_100
        && u32_at(28) == 88_200
        && wave[32..36] == [2, 0, 16, 0]
        && &wave[36..40] == b"data"
        && u32_at(40) == size - 44
}
pub mod backgrounds;
pub mod recovery;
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
    // A save contains the JSON payload as an escaped string. Even if every
    // byte needs escaping it must fit within this bound.
    if fs::metadata(p).ok()?.len() > 6 * MAX_MANIFEST as u64 + 1_024 {
        return None;
    }
    let envelope: Value = serde_json::from_slice(&fs::read(p).ok()?).ok()?;
    let body = envelope.get("payload")?.as_str()?;
    if body.len() > MAX_MANIFEST
        || format!("{:x}", Sha256::digest(body.as_bytes())) != envelope.get("sha256")?.as_str()?
    {
        return None;
    }
    let data: Value = serde_json::from_str(body).ok()?;
    // Do not offer a checkpoint copied into another project's directory.
    let key = p.parent()?.file_name()?.to_str()?;
    if id(key, 32) && data["id"] != key {
        return None;
    }
    (data["version"] == 1 && data["cards"].is_array() && data["source"].is_string()).then_some(data)
}
fn checkpoint(dir: &Path, data: &Value) -> Result<(), String> {
    let _lock = WRITER.lock().map_err(|_| "Another save is in progress.")?;
    let body = serde_json::to_string(data).map_err(|e| e.to_string())?;
    if body.len() > MAX_MANIFEST
        || data["version"] != 1
        || !data["cards"].as_array().is_some_and(|cards| cards.len() <= MAX_SCENES)
        || !data["source"].is_string()
    {
        return Err("Invalid project".into());
    }
    backgrounds::validate(dir, data)?;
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
fn recent_in(projects: &Path) -> Result<Vec<Value>, String> {
    let mut items = vec![];
    let entries = match fs::read_dir(projects) {
        Ok(entries) => entries,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(items),
        Err(e) => return Err(format!("Could not read the project library. {e}")),
    };
    for entry in entries.flatten() {
        let key = entry.file_name().to_string_lossy().into_owned();
        if !id(&key, 32) {
            continue;
        }
        let paths = versions(&entry.path());
        let Some(latest) = paths.first() else {
            continue;
        };
        let saved = paths.iter().enumerate().find_map(|(i, path)| {
            let p = unpack(path)?;
            let cards = p["cards"].as_array()?;
            Some(serde_json::json!({
                "id":key, "title":p["title"], "when":path.file_stem()?.to_str()?,
                "recovered":i>0, "scenes":cards.len(),
                "draft":cards.is_empty() || cards.iter().any(|c| c["take"].as_str().unwrap_or("").is_empty())
            }))
        });
        items.push(saved.unwrap_or_else(|| serde_json::json!({
            "id":key, "title":"Unreadable project", "when":latest.file_stem().unwrap().to_string_lossy(),
            "recovered":true, "unreadable":true
        })));
    }
    items.sort_by(|a, b| b["when"].as_str().cmp(&a["when"].as_str()));
    Ok(items)
}
#[tauri::command]
pub async fn recent(app: AppHandle) -> Result<Vec<Value>, String> {
    let projects = root(&app)?.join("projects");
    tauri::async_runtime::spawn_blocking(move || recent_in(&projects))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn load_project(
    app: AppHandle,
    project: String,
    previous: bool,
) -> Result<Value, String> {
    let dir = folder(&app, &project)?;
    tauri::async_runtime::spawn_blocking(move || recovery::open_saved(&dir, previous))
        .await
        .map_err(|e| e.to_string())?
}
#[tauri::command]
pub fn put_take(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected audio".into());
    };
    if bytes.len() < 76 || !valid_take_header(&bytes[32..], bytes.len() - 32) {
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
    read_audio(&folder(&app, &project)?, &digest).map(Response::new)
}
fn read_audio(dir: &Path, digest: &str) -> Result<Vec<u8>, String> {
    if !id(digest, 64) {
        return Err("Invalid take".into());
    }
    let p = dir.join("takes").join(format!("{}.wav", digest));
    if !(44..=MAX_TAKE_BYTES as u64).contains(&fs::metadata(&p).map_err(|e| e.to_string())?.len()) {
        return Err("Invalid recording size.".into());
    }
    let b = fs::read(p).map_err(|e| e.to_string())?;
    if !valid_take_header(&b, b.len()) || format!("{:x}", Sha256::digest(&b)) != digest {
        return Err("The recording changed on disk.".into());
    }
    Ok(b)
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn full_length_editor_recording_and_bounds() {
        let mut header = [0u8; 44];
        header[..4].copy_from_slice(b"RIFF");
        header[8..16].copy_from_slice(b"WAVEfmt ");
        header[20..24].copy_from_slice(&[1, 0, 1, 0]);
        header[32..36].copy_from_slice(&[2, 0, 16, 0]);
        header[36..40].copy_from_slice(b"data");
        for (offset, n) in [
            (4, MAX_TAKE_BYTES - 8),
            (16, 16),
            (24, 44100),
            (28, 88200),
            (40, MAX_TAKE_BYTES - 44),
        ] {
            header[offset..offset + 4].copy_from_slice(&(n as u32).to_le_bytes());
        }
        assert_eq!(MAX_MIX_SECONDS, 4565);
        assert!(MAX_TAKE_BYTES > 60 * 60 * 88_200);
        assert!(valid_take_header(&header, MAX_TAKE_BYTES));
        assert!(!valid_take_header(&header, MAX_TAKE_BYTES + 2));
        assert!(!valid_take_header(&header, MAX_TAKE_BYTES - 2));
        assert!(!valid_take_header(&header[..43], MAX_TAKE_BYTES));
        header[22] = 2;
        assert!(!valid_take_header(&header, MAX_TAKE_BYTES));
        assert!(valid_take_header(&header, 32_000_000));
    }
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
        || cards.len() > MAX_SCENES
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
    if let Some(music) = p.get("soundtrack") {
        let digest = music["take"]
            .as_str()
            .filter(|s| id(s, 64))
            .ok_or("Invalid music reference")?;
        if !keys.iter().any(|key| key == digest) {
            keys.push(digest.to_owned());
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
        let wav = read_audio(dir, &key)?;
        total += wav.len();
        if total > MAX_AUDIO_BYTES {
            return Err("The recordings exceed the 416 MiB project audio budget. Split this lesson.".into());
        }
        zip.start_file(rel, opt).map_err(|e| e.to_string())?;
        std::io::Write::write_all(&mut zip, &wav).map_err(|e| e.to_string())?;
    }
    let mut total = 0;
    for key in backgrounds::ids(p)? {
        let (image, ext) = backgrounds::read(dir, key)?;
        total += image.len();
        backgrounds::check_total(total)?;
        zip.start_file(format!("backgrounds/{key}.{ext}"), opt)
            .map_err(|e| e.to_string())?;
        std::io::Write::write_all(&mut zip, &image).map_err(|e| e.to_string())?;
    }
    let result = zip.finish().map_err(|e| e.to_string())?.into_inner();
    if result.len() > MAX_PORTABLE {
        return Err("Remove unused media to keep the project under 512 MiB.".into());
    }
    Ok(result)
}
fn import(dir: &Path, project: &str, bytes: &[u8]) -> Result<Value, String> {
    use std::io::{Cursor, Read};
    if bytes.len() > MAX_PORTABLE || dir.exists() {
        return Err("Choose a new project or smaller file.".into());
    }
    let mut zip =
        zip::ZipArchive::new(Cursor::new(bytes)).map_err(|_| "This is not a portable lesson.")?;
    if zip.len() > MAX_SCENES + 34 {
        return Err("Too many assets".into());
    }
    let names = zip
        .file_names()
        .map(|name| name.map(|value| value.into_owned()))
        .collect::<Result<Vec<_>, _>>()
        .map_err(|_| "This lesson contains an unreadable file name.")?;
    let mut read = |name: &str, limit: u64| -> Result<Vec<u8>, String> {
        let f = zip.by_name(name).map_err(|_| "Missing entry")?;
        if f.compression() != zip::CompressionMethod::Stored || f.size() > limit {
            return Err("Unsupported or oversized asset".into());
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
    let mut data: Value = serde_json::from_slice(&read("project.json", MAX_MANIFEST as u64)?)
        .map_err(|_| "Invalid manifest")?;
    let keys = assets(&data)?;
    let photos = backgrounds::import_names(&names, &data)?;
    data["id"] = Value::from(project);
    fs::create_dir_all(dir.parent().ok_or("Missing folder")?).map_err(|e| e.to_string())?;
    fs::create_dir(dir).map_err(|e| e.to_string())?;
    let result = (|| {
        fs::create_dir(dir.join("takes")).map_err(|e| e.to_string())?;
        let mut total = 0;
        for digest in keys {
            let rel = format!("takes/{digest}.wav");
            let wave = read(&rel, MAX_TAKE_BYTES as u64)?;
            total += wave.len();
            if total > MAX_AUDIO_BYTES
                || !valid_take_header(&wave, wave.len())
                || format!("{:x}", Sha256::digest(&wave)) != digest
            {
                return Err("A recording did not match the project.".into());
            }
            file(&dir.join(rel), &wave)?;
        }
        let mut total = 0;
        for (key, name) in photos {
            let image = read(&name, backgrounds::LIMIT)?;
            total += image.len();
            backgrounds::check_total(total)?;
            backgrounds::import_image(dir, &key, &name, &image)?;
        }
        checkpoint(dir, &data)?;
        Ok(data)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(dir);
    }
    result
}
/// Author's copy of a lesson. It keeps its identity when this library has never seen it, or when the library's newest save is the very
/// same one, so editing a lesson again and again does not fill the library with copies. A lesson that has moved on here is left alone,
/// and Author's copy opens beside it as a separate project.
pub fn open_source(app: &AppHandle, bytes: &[u8]) -> Result<Value, String> {
    open_source_in(&root(app)?.join("projects"), bytes)
}
fn open_source_in(projects: &Path, bytes: &[u8]) -> Result<Value, String> {
    let text = {
        use std::io::Read;
        let mut zip = zip::ZipArchive::new(std::io::Cursor::new(bytes))
            .map_err(|_| "This is not a portable lesson.")?;
        let entry = zip.by_name("project.json").map_err(|_| "Missing entry")?;
        let mut text = String::new();
        entry
            .take(MAX_MANIFEST as u64 + 1)
            .read_to_string(&mut text)
            .map_err(|_| "Invalid manifest")?;
        text
    };
    let incoming: Value = serde_json::from_str(&text).map_err(|_| "Invalid manifest")?;
    if let Some(key) = incoming["id"].as_str().filter(|key| id(key, 32)) {
        let dir = projects.join(key);
        if !dir.exists() {
            return import(&dir, key, bytes);
        }
        let saved = versions(&dir).iter().find_map(|p| unpack(p));
        // Compare the saved words: the portable copy was written from exactly this text.
        if let Some(saved) = saved.filter(|p| p.to_string() == text) {
            if portable_bytes(&dir, &saved).is_ok() {
                return Ok(saved);
            }
        }
    }
    let key = format!("{:032x}", number());
    import(&projects.join(&key), &key, bytes)
}
pub fn editable(app: &AppHandle, project: &str, revision: u64) -> Result<Vec<u8>, String> {
    let dir = folder(app, project)?;
    editable_version(&dir, project, revision)
}
fn editable_version(dir: &Path, project: &str, revision: u64) -> Result<Vec<u8>, String> {
    let p = versions(dir)
        .iter()
        .find_map(|x| unpack(x))
        .ok_or("Save the project first.")?;
    if p["id"] != project || p["revision"].as_u64() != Some(revision) {
        return Err("The project changed while exporting. Save it and export again.".into());
    }
    portable_bytes(dir, &p)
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
    fn a_lesson_from_author_keeps_its_identity_without_replacing_newer_work() {
        let base = std::env::temp_dir().join(format!("explainer-source-{}", number()));
        let key = "0123456789abcdef0123456789abcdef";
        let dir = base.join("first").join(key);
        let wav = &include_bytes!("../../fixtures/listen.wav")[..];
        let take = format!("{:x}", Sha256::digest(wav));
        fs::create_dir_all(dir.join("takes")).unwrap();
        file(&dir.join(format!("takes/{take}.wav")), wav).unwrap();
        let mut p = serde_json::json!({"version":1,"id":key,"revision":3,"title":"Audio","source":"listen","draft":"listen","notes":[],"cards":[{"text":"listen","heading":"listen","art":"Listen","wordIds":["a"],"take":take,"ms":1234.5678}]});
        checkpoint(&dir, &p).unwrap();
        let sent = editable_version(&dir, key, 3).unwrap();
        let count = |library: &str| fs::read_dir(base.join(library)).unwrap().count();
        // The same computer, unchanged: no copy. Another computer: the same identity, once.
        for library in ["first", "second", "second"] {
            let opened = open_source_in(&base.join(library), &sent).unwrap();
            assert_eq!((opened["id"].as_str(), count(library)), (Some(key), 1));
        }
        // Newer work here is kept, and Author's copy opens beside it.
        p["revision"] = 4.into();
        p["title"] = "Newer".into();
        checkpoint(&dir, &p).unwrap();
        let opened = open_source_in(&base.join("first"), &sent).unwrap();
        assert_ne!(opened["id"], key);
        assert_eq!((opened["title"].as_str(), count("first")), (Some("Audio"), 2));
        assert_eq!(unpack(&versions(&dir)[0]).unwrap()["title"], "Newer");
        assert!(open_source_in(&base.join("first"), b"not a lesson").is_err());
        fs::remove_dir_all(base).unwrap();
    }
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
