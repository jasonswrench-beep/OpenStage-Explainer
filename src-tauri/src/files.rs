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
pub mod stream;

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
    credits: Option<String>,
    #[serde(default)]
    materials_only: bool,
    poster_scene: Option<u32>,
    #[serde(default)]
    scene_images: Vec<u32>,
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

// The folder keeps its Preview name on Windows, where lessons are already in it.
#[cfg(not(target_os = "macos"))]
fn library(base: PathBuf) -> PathBuf {
    base.join("OpenStage").join("Preview 95").join("Library")
}
#[cfg(target_os = "macos")]
fn library(base: PathBuf) -> PathBuf {
    base.join("OpenStage").join("Explainer").join("Library")
}

#[cfg(not(target_os = "macos"))]
#[test]
fn preview_library_is_separate_from_setup_and_webview() {
    let parent = PathBuf::from("Local");
    let path = library(parent.clone());
    assert_eq!(path, parent.join("OpenStage/Preview 95/Library"));
    for setup_path in ["Programs", "OpenStage Explainer", "OpenStage Explainer Preview",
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
    let mut pending = stream::Pending::new(base)?;
    pending.append_legacy(mp4)?;
    pending.publish(info, editable)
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
            _ => Err("Missing companion files. Install the complete program again.".into()),
        }
    }
}

// The WebView can request these two installed items, never a caller-supplied path.
#[tauri::command]
pub fn show_companion(app: AppHandle, item: Companion) -> Result<(), String> {
    let root = app.path().resource_dir().map_err(|e| e.to_string())?;
    let target = item.path(&root)?;
    // The Mac's file chooser does not open programs, and a file changed inside one breaks its signature.
    #[cfg(target_os = "macos")]
    let target = if matches!(item, Companion::Examples) {
        let folder = exports(&app)?.join("Examples");
        copy_missing(&target, &folder)?;
        for guide in ["Quick start.txt", "Local data.txt"] {
            copy_missing(&root.join(guide), &folder.join(guide))?;
        }
        folder
    } else {
        target
    };
    #[cfg(feature = "qa")]
    {
        // Keep the hidden test separate from the user's Explorer and browser.
        tauri::Emitter::emit(&app, "qa-companion", target.file_name().and_then(|s| s.to_str()))
            .map_err(|e| e.to_string())
    }
    #[cfg(not(feature = "qa"))]
    open_in_system(&target)
}

/// Copies what is not there yet. A file the user changed stays as it is.
#[cfg(any(target_os = "macos", test))]
fn copy_missing(from: &Path, to: &Path) -> Result<(), String> {
    let problem = |e: std::io::Error| format!("Could not copy the examples to {}. {e}", to.display());
    if from.is_dir() {
        fs::create_dir_all(to).map_err(problem)?;
        for entry in fs::read_dir(from).map_err(problem)? {
            let entry = entry.map_err(problem)?;
            copy_missing(&entry.path(), &to.join(entry.file_name()))?;
        }
    } else if !to.exists() {
        fs::copy(from, to).map_err(problem)?;
    }
    Ok(())
}

#[test]
fn examples_are_copied_once() {
    let base = std::env::temp_dir().join(format!("explainer-examples-{}", number()));
    let (from, to) = (base.join("from"), base.join("to"));
    fs::create_dir_all(from.join("Olive")).unwrap();
    fs::write(from.join("Olive/a.txt"), "first").unwrap();
    copy_missing(&from, &to).unwrap();
    fs::write(to.join("Olive/a.txt"), "mine").unwrap();
    fs::write(from.join("b.txt"), "second").unwrap();
    copy_missing(&from, &to).unwrap();
    assert_eq!(fs::read_to_string(to.join("Olive/a.txt")).unwrap(), "mine");
    assert_eq!(fs::read_to_string(to.join("b.txt")).unwrap(), "second");
    fs::remove_dir_all(base).unwrap();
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

#[cfg(any(windows, target_os = "macos"))]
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
        #[cfg(any(windows, target_os = "macos"))]
        let mut rows = crate::avatar_voice::available();
        #[cfg(not(any(windows, target_os = "macos")))]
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
        #[cfg(any(windows, target_os = "macos"))]
        let voice_id = voice_id.filter(|v| !v.is_empty()).or_else(crate::avatar_voice::default_id);
        #[cfg(not(any(windows, target_os = "macos")))]
        let _ = preview;
        #[cfg(any(windows, target_os = "macos"))]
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
