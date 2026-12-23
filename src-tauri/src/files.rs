use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    sync::Mutex,
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{
    ipc::{InvokeBody, Request},
    AppHandle, Manager,
};

#[derive(Default)]
pub struct Latest(pub Mutex<Option<PathBuf>>);
mod lesson;

#[derive(serde::Deserialize)]
struct Source {
    id: String,
    revision: u64,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct Info {
    title: String,
    vtt: String,
    transcript: String,
    srt: Option<String>,
    chapters: Option<String>,
    storyboard: Option<String>,
    player: Option<String>,
    manifest: Option<String>,
    source_project: Option<Source>,
    #[serde(default)]
    bundle: bool,
}

pub fn root(app: &AppHandle) -> Result<PathBuf, String> {
    if portable() {
        return std::env::current_exe()
            .map_err(|e| e.to_string())?
            .parent()
            .map(|p| p.join("Explainer Data"))
            .ok_or_else(|| "No app folder".to_string());
    }
    // Keep lessons out of the application's installation and WebView profile
    // directories. Setup may clean either of those when changing versions.
    app.path().local_data_dir().map(library).map_err(|e| e.to_string())
}

fn library(base: PathBuf) -> PathBuf {
    base.join("OpenStage").join("Preview 95").join("Library")
}

#[test]
fn preview_library_is_separate_from_setup_and_webview() {
    let parent = PathBuf::from("Local");
    let path = library(parent.clone());
    assert_eq!(path, parent.join("OpenStage/Preview 95/Library"));
    for setup_path in ["Programs", "OpenStage Explainer Preview",
                       "com.openstageauthor.explainer.preview95",
                       "com.openstageauthor.explainer.preview93"] {
        assert!(!path.starts_with(parent.join(setup_path)));
    }
}

fn portable() -> bool {
    std::env::args_os().any(|a| a == "--portable")
}
pub fn number() -> u128 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_micros()
}

pub fn file(p: &Path, b: &[u8]) -> Result<(), String> {
    let mut f = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(p)
        .map_err(|e| e.to_string())?;
    f.write_all(b)
        .and_then(|_| f.sync_all())
        .map_err(|e| e.to_string())
}

fn store(
    base: &Path,
    data: &[u8],
    editable: impl FnOnce(&Source) -> Result<Vec<u8>, String>,
) -> Result<PathBuf, String> {
    if data.len() > 192 * 1024 * 1024 {
        return Err("This export exceeds 192 MB. Save Project, then choose the smaller Classroom / LMS preset or split the lesson.".into());
    }
    if data.len() < 24 {
        return Err("Incomplete export. The saved lesson is unchanged.".into());
    }
    let n = u32::from_le_bytes(data[..4].try_into().unwrap()) as usize;
    if n > 4 * 1024 * 1024 || n + 16 > data.len() {
        return Err("Invalid header".into());
    }
    let info: Info = serde_json::from_slice(&data[4..4 + n]).map_err(|e| e.to_string())?;
    let mp4 = &data[4 + n..];
    if !info.vtt.starts_with("WEBVTT") || &mp4[4..8] != b"ftyp" {
        return Err("Invalid movie or captions".into());
    }
    let title: String = info
        .title
        .chars()
        .filter(|c| c.is_alphanumeric() || " -_".contains(*c))
        .take(48)
        .collect();
    let name = format!("Lesson {} {}", title.trim(), number());
    fs::create_dir_all(base).map_err(|e| e.to_string())?;
    let dir = base.join(&name);
    let stage = base.join(format!(".writing-{}", number()));
    fs::create_dir(&stage).map_err(|e| e.to_string())?;
    let result = (|| {
        if info.bundle {
            let source = info.source_project.as_ref().map(editable).transpose()?;
            lesson::package(&stage, &info, mp4, source.as_deref())?;
        } else {
            if info.source_project.is_some() {
                return Err("Choose a ZIP to include an editable project.".into());
            }
            lesson::movie(&stage, &info, mp4)?;
        }
        fs::rename(&stage, &dir).map_err(|e| e.to_string())?;
        Ok(dir)
    })();
    if result.is_err() {
        let _ = fs::remove_dir_all(stage);
    }
    result
}

#[tauri::command]
pub fn save_video(
    app: AppHandle,
    request: Request<'_>,
    last: tauri::State<'_, Latest>,
) -> Result<String, String> {
    let InvokeBody::Raw(data) = request.body() else {
        return Err("Missing video".into());
    };
    let base = exports(&app)?;
    let dir = store(&base, data, |source| {
        crate::projects::editable(&app, &source.id, source.revision)
    })
    .map_err(|e| format!("Could not save in {}. {e}", base.display()))?;
    *last.0.lock().map_err(|_| "Saved video unavailable")? = Some(dir.clone());
    Ok(dir.to_string_lossy().into_owned())
}

#[tauri::command]
pub fn show_export(movie: bool, last: tauri::State<'_, Latest>) -> Result<(), String> {
    let dir = last
        .0
        .lock()
        .map_err(|_| "Saved video unavailable")?
        .clone()
        .ok_or("Save a video first.")?;
    let target = if movie { dir.join("Lesson.mp4") } else { dir };
    open_in_system(&target)
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Companion {
    Examples,
    Checker,
}

impl Companion {
    fn path(&self, root: &Path) -> Result<PathBuf, String> {
        let examples = root.join("Examples");
        let checker = root.join("Check a video.html");
        match self {
            Self::Examples if examples.join("Lesson.txt").is_file() => Ok(examples),
            Self::Checker if checker.is_file() => Ok(checker),
            _ => Err("Missing companion files. Extract the complete Windows ZIP or run Setup again.".into()),
        }
    }
}

// The WebView can request these two installed items, never a caller-supplied path.
#[tauri::command]
pub fn show_companion(app: AppHandle, item: Companion) -> Result<(), String> {
    let root = app.path().resource_dir().map_err(|e| e.to_string())?;
    let target = item.path(&root)?;
    #[cfg(feature = "qa")]
    {
        // Keep the hidden test separate from the user's Explorer and browser.
        tauri::Emitter::emit(&app, "qa-companion", target.file_name().and_then(|s| s.to_str()))
            .map_err(|e| e.to_string())
    }
    #[cfg(not(feature = "qa"))]
    open_in_system(&target)
}

fn open_in_system(target: &Path) -> Result<(), String> {
    #[cfg(windows)]
    let program = PathBuf::from(std::env::var_os("SystemRoot").ok_or("No Windows folder")?)
        .join("explorer.exe");
    #[cfg(target_os = "macos")]
    let program = "/usr/bin/open";
    #[cfg(all(not(windows), not(target_os = "macos")))]
    let program = "xdg-open";
    std::process::Command::new(program)
        .arg(target)
        .spawn()
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg(windows)]
#[tauri::command]
pub fn download_kokoro_voice(app: AppHandle, voice_id: String) -> Result<(), String> {
    let url = crate::avatar_voice::download_url(&voice_id).ok_or("Unknown Kokoro voice.")?;
    #[cfg(feature = "qa")]
    {
        tauri::Emitter::emit(&app, "qa-voice-link", url).map_err(|e| e.to_string())
    }
    #[cfg(not(feature = "qa"))]
    {
        let _ = app;
        open_in_system(Path::new(&url))
    }
}

#[tauri::command]
pub async fn voices() -> Result<Vec<(String, String, String)>, String> {
    tauri::async_runtime::spawn_blocking(|| {
        #[cfg(windows)]
        let mut rows = crate::avatar_voice::available();
        #[cfg(not(windows))]
        let mut rows = Vec::new();
        rows.extend(crate::voice::available().unwrap_or_default());
        Ok(rows)
    })
    .await
    .map_err(|e| e.to_string())?
}
#[tauri::command]
pub async fn narrate(
    text: String,
    voice_id: Option<String>,
    pace: Option<f64>,
    preview: Option<bool>,
) -> Result<tauri::ipc::Response, String> {
    let data = tauri::async_runtime::spawn_blocking(move || {
        #[cfg(windows)]
        let voice_id = voice_id.filter(|v| !v.is_empty()).or_else(crate::avatar_voice::default_id);
        #[cfg(not(windows))]
        let _ = preview;
        #[cfg(windows)]
        if let Some(id) = voice_id.as_deref().filter(|v| v.starts_with("avatar:")) {
            if preview == Some(true) && pace.unwrap_or(1.0) == 1.0 && text == crate::avatar_voice::PREVIEW_LINE {
                if let Some(clip) = crate::avatar_voice::preview(id) {
                    return Ok(clip);
                }
            }
            return crate::avatar_voice::read(&text, id, pace.unwrap_or(1.0));
        }
        crate::voice::read(text, voice_id, pace)
    })
    .await
    .map_err(|e| e.to_string())??;
    Ok(tauri::ipc::Response::new(data))
}

pub fn exports(app: &AppHandle) -> Result<PathBuf, String> {
    let base = if portable() {
        root(app)?.join("Exports")
    } else {
        app.path()
            .video_dir()
            .unwrap_or(root(app)?)
            .join("OpenStage Explainer")
    };
    Ok(base)
}
