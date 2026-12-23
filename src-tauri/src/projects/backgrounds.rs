//! Project-local image storage. Only a validated digest becomes a file name.
//! The browser also decodes and checks the actual dimensions on every open.
use super::*;
use std::collections::{HashMap, HashSet};

pub(super) const LIMIT: u64 = 12_000_000;
const TOTAL: usize = 96_000_000;

fn digest_id(s: &str) -> bool {
    id(s, 64) && !s.bytes().any(|n| n.is_ascii_uppercase())
}
fn bounded(n: &Value, low: u64, high: u64) -> Result<u64, String> {
    n.as_u64()
        .filter(|v| (low..=high).contains(v))
        .ok_or_else(|| "Invalid background dimensions or framing.".into())
}
pub(super) fn ids(p: &Value) -> Result<Vec<&str>, String> {
    let mut set = Vec::new();
    let mut pixels = 0;
    if let Some(list) = p.get("backgrounds") {
        let entries = list
            .as_array()
            .filter(|items| items.len() <= 32)
            .ok_or("Expected at most 32 project backgrounds.")?;
        for entry in entries {
            let digest = entry["id"]
                .as_str()
                .filter(|s| digest_id(s))
                .ok_or("Invalid image reference.")?;
            if set.contains(&digest) {
                return Err("Duplicate project background.".into());
            }
            entry["name"]
                .as_str()
                .filter(|s| !s.trim().is_empty() && s.encode_utf16().count() <= 80)
                .ok_or("Invalid background name.")?;
            let area = bounded(&entry["width"], 1, 8192)? * bounded(&entry["height"], 1, 8192)?;
            pixels += area;
            if area > 4096 * 4096 || pixels > 32 * 4096 * 1024 {
                return Err("Images exceed the background resolution limit.".into());
            }
            set.push(digest);
        }
    }
    // PNG props and location photos share the checked, content-addressed
    // collection. Never save a dangling link to an original image.
    if let Some(items) = p["media"].as_array() {
        for item in items {
            if let Some(key) = item.get("originalId") {
                if !set.contains(&key.as_str().ok_or("Invalid original PNG reference.")?) {
                    return Err("The original PNG for a prop is missing.".into());
                }
            }
        }
    }
    for card in p["cards"].as_array().ok_or("Missing scenes.")? {
        if let Some(b) = card.get("background") {
            if !set.contains(&b["id"].as_str().ok_or("Invalid background reference.")?) {
                return Err("A scene refers to a missing background.".into());
            }
            bounded(&b["x"], 0, 100)?;
            bounded(&b["y"], 0, 100)?;
            bounded(&b["floor"], 50, 80)?;
            for key in ["fullFrame", "title"] {
                if b.get(key).is_some_and(|flag| !flag.is_boolean()) {
                    return Err("Invalid framing option.".into());
                }
            }
        }
    }
    Ok(set)
}

fn extension(bytes: &[u8]) -> Result<&'static str, String> {
    if !(24..=LIMIT as usize).contains(&bytes.len()) {
        return Err("Choose a background up to 12 MB.".into());
    }
    if bytes.starts_with(b"\xff\xd8\xff") {
        Ok("jpg")
    } else if bytes.starts_with(b"\x89PNG\r\n\x1a\n") && &bytes[12..16] == b"IHDR" {
        Ok("png")
    } else if bytes.starts_with(b"RIFF") && &bytes[8..12] == b"WEBP" {
        Ok("webp")
    } else {
        Err("Choose a JPEG, PNG or WebP background.".into())
    }
}

fn verified(bytes: &[u8], key: &str) -> Result<&'static str, String> {
    let ext = extension(bytes)?;
    if format!("{:x}", Sha256::digest(bytes)) != key {
        return Err("A project background has changed or is damaged.".into());
    }
    Ok(ext)
}

fn path(dir: &Path, key: &str) -> Result<PathBuf, String> {
    if !digest_id(key) {
        return Err("Invalid background identifier.".into());
    }
    Ok(dir.join("backgrounds").join(key))
}
pub(super) fn read(dir: &Path, key: &str) -> Result<(Vec<u8>, &'static str), String> {
    let p = path(dir, key)?;
    if !fs::metadata(&p).is_ok_and(|f| f.is_file() && f.len() <= LIMIT) {
        return Err("A project background is missing or too large.".into());
    }
    let bytes = fs::read(p).map_err(|e| e.to_string())?;
    let ext = verified(&bytes, key)?;
    Ok((bytes, ext))
}
pub(super) fn validate(dir: &Path, p: &Value) -> Result<(), String> {
    let mut total = 0;
    for digest in ids(p)? {
        total += read(dir, digest)?.0.len();
        check_total(total)?;
    }
    Ok(())
}
pub(super) fn check_total(total: usize) -> Result<(), String> {
    if total > TOTAL {
        Err("Backgrounds exceed 96 MB.".into())
    } else {
        Ok(())
    }
}
fn store(dir: &Path, bytes: &[u8]) -> Result<String, String> {
    extension(bytes)?;
    let digest = format!("{:x}", Sha256::digest(bytes));
    let dest = path(dir, &digest)?;
    let _lock = WRITER.lock().map_err(|_| "A save is in progress.")?;
    if dest.exists() {
        read(dir, &digest)?;
    } else {
        fs::create_dir_all(dir.join("backgrounds")).map_err(|e| e.to_string())?;
        let temp = dest.with_extension(format!("{}.tmp", number()));
        file(&temp, bytes)?;
        fs::rename(&temp, &dest).map_err(|e| e.to_string())?;
    }
    Ok(digest)
}
#[tauri::command]
pub fn put_background(app: AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected image bytes.".into());
    };
    let key = std::str::from_utf8(bytes.get(..32).ok_or("Missing project identifier.")?)
        .map_err(|_| "Invalid project identifier.")?;
    store(&folder(&app, key)?, &bytes[32..])
}
#[tauri::command]
pub fn get_background(app: AppHandle, project: String, digest: String) -> Result<Response, String> {
    let (bytes, _) = read(&folder(&app, &project)?, &digest)?;
    Ok(Response::new(bytes))
}

// Resolve entries by verified ID and canonical extension. Never pass a raw ZIP
// name to the filesystem, even when the archive originates from this app.
pub(super) fn import_names(names: &[String], p: &Value) -> Result<HashMap<String, String>, String> {
    let expected = ids(p)?.into_iter().collect::<HashSet<_>>();
    let mut files = HashMap::new();
    for name in names.iter().filter(|s| s.starts_with("backgrounds/")) {
        let (key, ext) = name["backgrounds/".len()..]
            .split_once('.')
            .ok_or("Invalid background file.")?;
        if !matches!(ext, "png" | "jpg" | "webp")
            || !expected.contains(key)
            || files.insert(key.to_owned(), name.clone()).is_some()
        {
            return Err("Invalid or unexpected background in project.".into());
        }
    }
    if files.len() != expected.len() {
        return Err("Missing project background.".into());
    }
    Ok(files)
}
pub(super) fn import_image(dir: &Path, key: &str, name: &str, bytes: &[u8]) -> Result<(), String> {
    let ext = verified(bytes, key)?;
    if name != format!("backgrounds/{key}.{ext}") {
        return Err("Incorrect background file type.".into());
    }
    fs::create_dir_all(dir.join("backgrounds")).map_err(|e| e.to_string())?;
    file(&path(dir, key)?, bytes)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test]
    fn prop_original_must_travel_in_the_project() {
        let key = "a".repeat(64);
        let mut p = json!({"cards":[{}], "media":[{"id":"face0000face0000","originalId":key}]});
        assert!(ids(&p).is_err());
        p["backgrounds"] = json!([{"id":key,"name":"Pine","width":1728,"height":2304}]);
        assert_eq!(ids(&p).unwrap(), vec![key.as_str()]);
        p["media"][0]["originalId"] = json!(50);
        assert!(ids(&p).is_err());
    }
    #[test]
    fn portable_roundtrip_with_still_and_audio() {
        let dir = std::env::temp_dir().join(format!("os-locations-{}", number()));
        let wav = include_bytes!("../../../fixtures/listen.wav");
        let audio = format!("{:x}", Sha256::digest(wav));
        fs::create_dir_all(dir.join("takes")).unwrap();
        file(&dir.join(format!("takes/{audio}.wav")), wav).unwrap();
        let png = include_bytes!("../../../docs/Explainer_Brand/PNG/32x32.png");
        let key = store(&dir, png).unwrap();
        assert_eq!(store(&dir, png).unwrap(), key);
        let p = json!({"version":1,"title":"Two rooms","source":"Hey","draft":"Hey","notes":[],
        "backgrounds":[{"id":key,"name":"Imported PNG","width":32,"height":32}],
        "cards":[{"heading":"One","text":"Hey","art":"Listen","take":audio,"wordIds":["a"],
        "background":{"id":key,"x":73,"y":50,"floor":75,"fullFrame":true,"title":false}}]});
        checkpoint(&dir, &p).unwrap();
        let bytes = portable_bytes(&dir, &p).unwrap();
        let copy = dir.join("copy");
        let imported = import(&copy, &"a".repeat(32), &bytes).unwrap();
        assert_eq!(imported["backgrounds"], p["backgrounds"]);
        assert_eq!(imported["cards"], p["cards"]);
        assert_eq!(read(&copy, &key).unwrap().0, png);
        fs::write(path(&dir, &key).unwrap(), b"damaged").unwrap();
        assert!(checkpoint(&dir, &p).is_err());
        assert!(portable_bytes(&dir, &p).is_err());
        assert!(portable_bytes(&copy, &imported).is_ok());
        fs::remove_dir_all(dir).unwrap();
    }
    #[test]
    fn reject_malformed_image_paths_and_framing() {
        let key = "a".repeat(64);
        let mut p = json!({"backgrounds":[{"id":key,"name":"Scene","width":4096,"height":1024}],
            "cards":[{"background":{"id":key,"floor":72,"x":10,"y":20}}]});
        let name = format!("backgrounds/{key}.jpg");
        assert!(import_names(&[name.clone()], &p).is_ok());
        assert!(import_names(&[name.clone(), name], &p).is_err());
        assert!(import_names(&[], &p).is_err());
        assert!(import_names(&["backgrounds/../../test.jpg".into()], &p).is_err());
        assert!(path(Path::new("."), "../test").is_err());
        p["cards"][0]["background"]["floor"] = json!(81);
        assert!(ids(&p).is_err());
        p["cards"][0]["background"]["floor"] = json!(80);
        p["backgrounds"][0]["width"] = json!(8193);
        assert!(ids(&p).is_err());
        p["backgrounds"] = json!([]);
        assert!(ids(&p).is_err());
    }
}
