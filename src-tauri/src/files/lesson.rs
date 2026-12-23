use super::{file, Info};
use std::{fs, io::Write, path::Path};
use zip::{write::SimpleFileOptions, CompressionMethod, ZipWriter};

pub(super) fn movie(dir: &Path, info: &Info) -> Result<(), String> {
    file(&dir.join("Lesson.vtt"), info.vtt.as_bytes())?;
    file(&dir.join("Lesson.txt"), info.transcript.as_bytes())?;
    for (name, text) in [
        ("Lesson.srt", &info.srt),
        ("Credits.txt", &info.credits),
        ("Lesson.chapters.txt", &info.chapters),
        ("Lesson.storyboard.html", &info.storyboard),
        ("Lesson.lesson.html", &info.player),
    ] {
        if let Some(body) = text {
            file(&dir.join(name), body.as_bytes())?;
        }
    }
    Ok(())
}

pub(super) fn package(
    dir: &Path,
    info: &Info,
    mp4: &mut fs::File,
    images: &[(String, std::path::PathBuf)],
    source: Option<&[u8]>,
) -> Result<(), String> {
    let output = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(dir.join("Lesson.zip"))
        .map_err(|e| e.to_string())?;
    let mut zip = ZipWriter::new(output);
    let options = SimpleFileOptions::default().compression_method(CompressionMethod::Stored);
    let mut put = |name: &str, bytes: &[u8]| -> Result<(), String> {
        zip.start_file(name, options).map_err(|e| e.to_string())?;
        zip.write_all(bytes).map_err(|e| e.to_string())
    };
    let manifest = info.manifest.as_deref().ok_or("Missing lesson manifest.")?;
    let parsed: serde_json::Value =
        serde_json::from_str(manifest).map_err(|_| "Invalid lesson manifest.")?;
    if parsed["format"] != "openstage.lesson"
        || parsed["version"] != 1
        || parsed["video"] != "lesson.mp4"
        || parsed["source"].as_str() != source.map(|_| "source.osexplain")
    {
        return Err("The lesson manifest does not match this export.".into());
    }
    put("openstage-lesson.json", manifest.as_bytes())?;
    put("captions.vtt", info.vtt.as_bytes())?;
    put(
        "captions.srt",
        info.srt
            .as_deref()
            .ok_or("Missing SRT captions.")?
            .as_bytes(),
    )?;
    put("transcript.txt", info.transcript.as_bytes())?;
    put(
        "lesson.html",
        info.player
            .as_deref()
            .ok_or("Missing lesson player.")?
            .as_bytes(),
    )?;
    if let Some(text) = &info.chapters {
        put("chapters.txt", text.as_bytes())?;
    }
    if let Some(text) = &info.storyboard {
        put("storyboard.html", text.as_bytes())?;
    }
    if let Some(credits) = &info.credits {
        put("Credits.txt", credits.as_bytes())?;
    }
    if let Some(bytes) = source {
        put("source.osexplain", bytes)?;
    }
    // Copy from disk with a bounded buffer. Media is already compressed.
    let size = mp4.metadata().map_err(|e| e.to_string())?.len();
    zip.start_file("lesson.mp4", options.large_file(size >= u32::MAX as u64))
        .map_err(|e| e.to_string())?;
    std::io::copy(mp4, &mut zip).map_err(|e| e.to_string())?;
    for (name, path) in images {
        zip.start_file(name.as_str(), options).map_err(|e| e.to_string())?;
        let mut image = fs::File::open(path).map_err(|e| e.to_string())?;
        std::io::copy(&mut image, &mut zip).map_err(|e| e.to_string())?;
    }
    zip.finish()
        .map_err(|e| e.to_string())?
        .sync_all()
        .map_err(|e| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::files::{number, store};
    use serde_json::json;
    use std::io::Read;
    fn bytes(bundle: bool, editable: bool) -> Vec<u8> {
        let mut manifest = json!({"format":"openstage.lesson","version":1,"video":"lesson.mp4"});
        if editable {
            manifest["source"] = json!("source.osexplain");
        }
        let mut info = json!({"title":"..\\..\\demo","vtt":"WEBVTT\n","srt":"subtitles","transcript":"words",
            "player":"<video>","chapters":"Intro","storyboard":"<body>","bundle":bundle,"manifest":manifest.to_string()});
        if editable {
            info["sourceProject"] = json!({"id":"example","revision":42});
        }
        let header = info.to_string();
        let mut data = (header.len() as u32).to_le_bytes().to_vec();
        data.extend_from_slice(header.as_bytes());
        data.extend_from_slice(b"\0\0\0\x20ftypisom");
        data
    }
    #[test]
    fn export_uses_only_fixed_filenames() {
        let base = std::env::temp_dir().join(format!("os-export-{}", number()));
        let dir = store(&base, &bytes(false, false), |_| unreachable!()).unwrap();
        assert_eq!(dir.parent(), Some(base.as_path()));
        for suffix in [
            "mp4",
            "vtt",
            "txt",
            "chapters.txt",
            "storyboard.html",
            "lesson.html",
            "srt",
        ] {
            assert!(dir.join(format!("Lesson.{suffix}")).exists());
        }
        for editable in [true, false] {
            let out = store(&base, &bytes(true, editable), |s| {
                assert!(editable && s.revision == 42 && s.id == "example");
                Ok(b"Project".to_vec())
            })
            .unwrap();
            let mut archive =
                zip::ZipArchive::new(fs::File::open(out.join("Lesson.zip")).unwrap()).unwrap();
            assert_eq!(archive.len(), if editable { 9 } else { 8 });
            assert!(archive.by_name("lesson.mp4").is_ok());
            assert!(archive.by_name("storyboard.html").is_ok());
            if editable {
                let mut body = String::new();
                archive
                    .by_name("source.osexplain")
                    .unwrap()
                    .read_to_string(&mut body)
                    .unwrap();
                assert_eq!(body, "Project");
            }
        }
        fs::remove_dir_all(base).unwrap();
    }
    #[test]
    fn interrupted_export_never_publishes_partial_results() {
        let base = std::env::temp_dir().join(format!("os-interrupt-{}", number()));
        assert!(store(&base, &bytes(true, true), |_| Err("stale revision".into())).is_err());
        assert!(store(&base, &bytes(false, true), |_| unreachable!()).is_err());
        let mut broken = bytes(false, false);
        broken.pop();
        assert!(store(&base, &broken, |_| unreachable!()).is_err());
        assert_eq!(fs::read_dir(&base).unwrap().count(), 0);
        fs::remove_dir_all(base).unwrap();
    }
}
