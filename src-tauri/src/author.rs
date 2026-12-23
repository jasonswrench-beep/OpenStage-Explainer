//! One lesson edited on behalf of OpenStage Author.
//!
//! Author starts this program with `--author <folder>`. The folder is private to one job. It holds job.json and, for an edit, the
//! lesson Author kept. A finished save is a complete `result` folder, put in place with one rename. No result means the edit was
//! canceled. Without `--author` nothing here runs and the program works on its own as before.
use crate::files::{file, stream};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::{
    fs::{self, File, OpenOptions},
    io,
    path::{Path, PathBuf},
    sync::Mutex,
};
use tauri::{ipc::Request, AppHandle, State};

/// Raise this, author-bridge.json and Author's own number together when an older Author can no longer read a return.
pub const PROTOCOL: u32 = 1;
const AREA: &str = "OpenStage-Explainer-Sessions";
const EDITOR: &str = ".openstage-editor-v1";
const MAX_JOB: u64 = 3_000_000;
const MAX_RETURN: usize = 24 * 1024 * 1024;
const CLOSED: &str = "This edit was already returned to Author. Close this window.";

#[derive(Deserialize, Clone, Copy, PartialEq, Debug)]
#[serde(rename_all = "lowercase")]
enum Mode {
    New,
    Edit,
}

#[derive(Deserialize, Serialize, Clone, Debug)]
struct Stage {
    width: u32,
    height: u32,
}

#[derive(Deserialize, Clone, Debug)]
struct Limits {
    video: u64,
    captions: u64,
    source: u64,
}

#[derive(Deserialize, Clone, Debug)]
struct Job {
    protocol: u32,
    job: String,
    mode: Mode,
    stage: Stage,
    limits: Limits,
    #[serde(default)]
    seed: Option<String>,
    #[serde(default)]
    description: Option<String>,
    /// The SHA-256 of input.osexplain. The return repeats it, so Author can tell which revision was edited.
    #[serde(default)]
    base: Option<String>,
}

struct Session {
    dir: PathBuf,
    job: Job,
    returned: bool,
    // Held until the program ends. Author keeps the folder while either side holds its lock.
    _editor: File,
}

#[derive(Default)]
pub struct Author(Mutex<Option<Session>>);

#[derive(Deserialize)]
struct Project {
    id: String,
    revision: u64,
}

#[derive(Deserialize, Serialize)]
struct Scene {
    id: String,
    start: u64,
    title: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct Return {
    title: String,
    vtt: String,
    transcript: String,
    description: String,
    duration_ms: u64,
    width: u32,
    height: u32,
    project: Project,
    scenes: Vec<Scene>,
}

fn session_name(name: &str) -> bool {
    name.strip_prefix("explainer-")
        .and_then(|s| s.split_once('-'))
        .is_some_and(|(a, b)| {
            [a, b]
                .iter()
                .all(|p| !p.is_empty() && p.len() <= 24 && p.bytes().all(|c| c.is_ascii_digit()))
        })
}

/// A real folder or file, never a link to somewhere else.
fn plain(path: &Path, dir: bool) -> bool {
    let Ok(info) = fs::symlink_metadata(path) else {
        return false;
    };
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if info.file_attributes() & 0x400 != 0 {
            return false;
        }
    }
    !info.is_symlink() && if dir { info.is_dir() } else { info.is_file() }
}

fn open(dir: &Path) -> Result<Session, String> {
    let name = dir.file_name().and_then(|n| n.to_str()).unwrap_or("");
    let area = dir.parent().ok_or("Open a new edit from Author.")?;
    if !dir.is_absolute()
        || !session_name(name)
        || area.file_name().and_then(|n| n.to_str()) != Some(AREA)
        || !plain(area, true)
        || !plain(dir, true)
        || dir.join("result").exists()
    {
        return Err("Open a new edit from Author.".into());
    }
    let marker = dir.join(EDITOR);
    let file = dir.join("job.json");
    if !plain(&marker, false) || !plain(&file, false) {
        return Err("Author did not finish preparing this edit.".into());
    }
    let editor = OpenOptions::new()
        .read(true)
        .write(true)
        .open(marker)
        .map_err(|e| e.to_string())?;
    editor
        .try_lock()
        .map_err(|_| "This edit is already open.".to_string())?;
    if fs::metadata(&file).map_err(|e| e.to_string())?.len() > MAX_JOB {
        return Err("Author sent too much text.".into());
    }
    let job: Job = serde_json::from_slice(&fs::read(file).map_err(|e| e.to_string())?)
        .map_err(|_| "Could not read the edit from Author.")?;
    if job.protocol != PROTOCOL {
        return Err("Update OpenStage Author and OpenStage Explainer to work together.".into());
    }
    let source = dir.join("input.osexplain");
    if job.job != name
        || !(1..=20_000).contains(&job.stage.width)
        || !(1..=20_000).contains(&job.stage.height)
        || (job.mode == Mode::Edit) != (job.base.is_some() && plain(&source, false))
    {
        return Err("The edit from Author is incomplete.".into());
    }
    Ok(Session {
        dir: dir.to_owned(),
        job,
        returned: false,
        _editor: editor,
    })
}

impl Author {
    /// The session named on the command line, or none when the program was opened on its own.
    pub fn from_args(mut args: impl Iterator<Item = std::ffi::OsString>) -> Result<Self, String> {
        while let Some(arg) = args.next() {
            if arg == "--author" {
                let dir = args.next().ok_or("Open a new edit from Author.")?;
                return Ok(Self(Mutex::new(Some(open(Path::new(&dir))?))));
            }
        }
        Ok(Self::default())
    }

    /// Where a movie is written while it is made: inside the session, so it goes when the session does.
    pub fn workspace(&self) -> Result<Option<PathBuf>, String> {
        let guard = self.0.lock().map_err(|_| CLOSED)?;
        match guard.as_ref() {
            Some(session) if session.returned => Err(CLOSED.into()),
            Some(session) => Ok(Some(session.dir.clone())),
            None => Ok(None),
        }
    }
}

#[tauri::command]
pub fn author_job(author: State<'_, Author>) -> Result<Option<Value>, String> {
    let guard = author.0.lock().map_err(|_| CLOSED)?;
    Ok(guard.as_ref().map(|s| {
        json!({
            "edit": s.job.mode == Mode::Edit,
            "stage": s.job.stage,
            "seed": s.job.seed,
            "description": s.job.description,
        })
    }))
}

/// The lesson Author kept, opened in this computer's own library so that autosave and recovery work as usual.
#[tauri::command]
pub async fn author_source(app: AppHandle, author: State<'_, Author>) -> Result<Value, String> {
    let (path, base) = {
        let guard = author.0.lock().map_err(|_| CLOSED)?;
        let session = guard.as_ref().ok_or("No edit from Author is open.")?;
        (
            session.dir.join("input.osexplain"),
            session.job.base.clone().ok_or("This is a new lesson.")?,
        )
    };
    tauri::async_runtime::spawn_blocking(move || {
        if fs::metadata(&path).map_err(|e| e.to_string())?.len()
            > crate::projects::MAX_PORTABLE as u64
        {
            return Err("The lesson from Author is too large.".into());
        }
        let bytes = fs::read(path).map_err(|e| e.to_string())?;
        if format!("{:x}", Sha256::digest(&bytes)) != base {
            return Err("The lesson from Author changed on the way. Open it again.".into());
        }
        crate::projects::open_source(&app, &bytes)
    })
    .await
    .map_err(|e| e.to_string())?
}

fn digest(path: &Path) -> Result<(u64, String), String> {
    let mut from = File::open(path).map_err(|e| e.to_string())?;
    let mut hash = Sha256::new();
    let bytes = io::copy(&mut from, &mut hash).map_err(|e| e.to_string())?;
    Ok((bytes, format!("{:x}", hash.finalize())))
}

fn check(info: &Return) -> Result<(), String> {
    if info.transcript.trim().is_empty() || !info.vtt.contains("-->") {
        return Err("Add narration before saving to Author. Learners need its captions.".into());
    }
    let starts: Vec<_> = info.scenes.iter().map(|s| s.start).collect();
    if info.duration_ms == 0
        || info.project.revision == 0
        || info.scenes.is_empty()
        || info.scenes.len() > crate::projects::MAX_SCENES
        || starts[0] != 0
        || starts.windows(2).any(|w| w[0] > w[1])
        || starts.last().is_some_and(|s| *s > info.duration_ms)
    {
        return Err("Could not read the scene times. Preview the lesson and try again.".into());
    }
    if info.description.len() > 32_000 {
        return Err("Shorten the video description.".into());
    }
    Ok(())
}

fn stage(
    dir: &Path,
    job: &Job,
    movie: stream::Pending,
    info: &Return,
    source: &[u8],
) -> Result<(), String> {
    check(info)?;
    let part = dir.join("result.part");
    if part.exists() {
        fs::remove_dir_all(&part).map_err(|e| e.to_string())?;
    }
    fs::create_dir(&part).map_err(|e| e.to_string())?;
    movie.hand_over(&part.join("clip.mp4"))?;
    file(&part.join("clip.vtt"), info.vtt.as_bytes())?;
    file(&part.join("transcript.txt"), info.transcript.as_bytes())?;
    file(&part.join("source.osexplain"), source)?;
    let mut files = serde_json::Map::new();
    for (name, limit, problem) in [
        ("clip.mp4", job.limits.video, "This video is too large for Author. Choose the Classroom / LMS preset or split the lesson."),
        ("clip.vtt", job.limits.captions, "The captions are too large for Author. Split the lesson."),
        ("transcript.txt", job.limits.captions, "The transcript is too large for Author. Split the lesson."),
        ("source.osexplain", job.limits.source, "The recordings and pictures are too large for Author. Split the lesson."),
    ] {
        let (bytes, sha256) = digest(&part.join(name))?;
        if bytes > limit {
            return Err(problem.into());
        }
        files.insert(name.into(), json!({"bytes": bytes, "sha256": sha256}));
    }
    let manifest = json!({
        "format": "openstage.explainer-return",
        "protocol": PROTOCOL,
        "status": "complete",
        "job": job.job,
        "base": job.base,
        "project": {"id": info.project.id, "revision": info.project.revision},
        "title": info.title,
        "description": info.description,
        "durationMs": info.duration_ms,
        "width": info.width,
        "height": info.height,
        "scenes": info.scenes,
        "files": files,
    });
    file(&part.join("result.json"), manifest.to_string().as_bytes())?;
    fs::rename(&part, dir.join("result")).map_err(|e| e.to_string())
}

/// The movie is already in the session. Add the captions, words and editable lesson, then hand the whole set over at once.
#[tauri::command]
pub async fn return_to_author(
    app: AppHandle,
    request: Request<'_>,
    transfer: State<'_, stream::Transfer>,
    author: State<'_, Author>,
) -> Result<(), String> {
    let (id, data) = stream::packet(&request, 2, MAX_RETURN)?;
    let movie = transfer.take(id)?;
    let info: Return =
        serde_json::from_slice(data).map_err(|_| "Could not read the finished lesson.")?;
    let (dir, job) = {
        let guard = author.0.lock().map_err(|_| CLOSED)?;
        let session = guard.as_ref().ok_or("No edit from Author is open.")?;
        if session.returned {
            return Err(CLOSED.into());
        }
        (session.dir.clone(), session.job.clone())
    };
    tauri::async_runtime::spawn_blocking(move || {
        let source = crate::projects::editable(&app, &info.project.id, info.project.revision)?;
        stage(&dir, &job, movie, &info, &source)
    })
    .await
    .map_err(|_| "Could not finish the return. Your lesson is still saved.")?
    .map_err(|e| format!("Could not save to Author. {e}"))?;
    if let Some(session) = author.0.lock().map_err(|_| CLOSED)?.as_mut() {
        session.returned = true;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct Scratch(PathBuf);
    impl Drop for Scratch {
        fn drop(&mut self) {
            let _ = fs::remove_dir_all(&self.0);
        }
    }

    fn session(test: &str, job: Value) -> (Scratch, PathBuf) {
        let root = std::env::temp_dir().join(format!(
            "explainer-author-{test}-{}-{}",
            std::process::id(),
            crate::files::number()
        ));
        let dir = root.join(AREA).join("explainer-12-34");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join(EDITOR), b"").unwrap();
        fs::write(dir.join("job.json"), job.to_string()).unwrap();
        (Scratch(root), dir)
    }

    fn job() -> Value {
        json!({"protocol": 1, "job": "explainer-12-34", "mode": "new", "stage": {"width": 1280, "height": 720},
            "limits": {"video": 1000, "captions": 1000, "source": 1000}})
    }

    fn finished() -> Return {
        serde_json::from_value(json!({
            "title": "Lesson", "vtt": "WEBVTT\n\n00:00.000 --> 00:01.000\nHello\n", "transcript": "Hello",
            "description": "A teacher at a desk", "durationMs": 2000, "width": 1920, "height": 1080,
            "project": {"id": "a", "revision": 4},
            "scenes": [{"id": "one", "start": 0, "title": "Hello"}, {"id": "two", "start": 1000, "title": "Bye"}]
        }))
        .unwrap()
    }

    fn movie(dir: &Path) -> stream::Pending {
        let mut pending = stream::Pending::new(dir).unwrap();
        pending.append_legacy(b"\0\0\0\x18ftypisom0000").unwrap();
        pending
    }

    #[test]
    fn the_stamp_in_the_program_matches_the_protocol() {
        let stamp: Value = serde_json::from_str(include_str!("../author-bridge.json")).unwrap();
        assert_eq!(stamp, json!({"app": "openstage-explainer", "protocol": PROTOCOL}));
    }

    #[test]
    fn opens_only_a_fresh_session_made_by_author() {
        assert!(Author::from_args(["--portable".into()].into_iter())
            .unwrap()
            .workspace()
            .unwrap()
            .is_none());
        assert!(Author::from_args(["--author".into()].into_iter()).is_err());
        let (_root, dir) = session("open", job());
        let held = open(&dir).unwrap();
        assert!(open(&dir).is_err(), "a second window cannot join");
        drop(held);
        for (key, value) in [
            ("protocol", json!(2)),
            ("job", json!("explainer-12-35")),
            ("mode", json!("edit")),
            ("stage", json!({"width": 0, "height": 1})),
        ] {
            let mut bad = job();
            bad[key] = value;
            fs::write(dir.join("job.json"), bad.to_string()).unwrap();
            assert!(open(&dir).is_err(), "{key}");
        }
        fs::write(dir.join("job.json"), job().to_string()).unwrap();
        fs::create_dir(dir.join("result")).unwrap();
        assert!(open(&dir).is_err(), "already returned");
        for name in ["explainer-1", "explainer--2", "explainer-1-2-3", "avatar-1-2", "explainer-a-2"] {
            assert!(!session_name(name));
        }
        let outside = dir.parent().unwrap().parent().unwrap().join("explainer-12-34");
        fs::create_dir(&outside).unwrap();
        assert!(open(&outside).is_err());
    }

    #[test]
    fn a_return_is_complete_and_hashed_or_not_there() {
        let (_root, dir) = session("stage", job());
        let held = open(&dir).unwrap();
        let mut empty = finished();
        empty.transcript = " ".into();
        assert!(stage(&dir, &held.job, movie(&dir), &empty, b"PK").is_err());
        let mut order = finished();
        order.scenes[1].start = 9000;
        assert!(stage(&dir, &held.job, movie(&dir), &order, b"PK").is_err());
        assert!(stage(&dir, &held.job, movie(&dir), &finished(), &[0; 1001])
            .unwrap_err()
            .contains("Split"));
        assert!(!dir.join("result").exists());
        stage(&dir, &held.job, movie(&dir), &finished(), b"PK source").unwrap();
        let result = dir.join("result");
        let data: Value =
            serde_json::from_slice(&fs::read(result.join("result.json")).unwrap()).unwrap();
        assert_eq!(data["job"], "explainer-12-34");
        assert_eq!(data["base"], Value::Null);
        assert_eq!(data["scenes"][1], json!({"id": "two", "start": 1000, "title": "Bye"}));
        for (name, entry) in data["files"].as_object().unwrap() {
            let (bytes, sha) = digest(&result.join(name)).unwrap();
            assert_eq!(entry, &json!({"bytes": bytes, "sha256": sha}));
        }
        assert_eq!(fs::read_dir(&result).unwrap().count(), 5);
        // The part-written movie and the staging folder are gone.
        assert_eq!(fs::read_dir(&dir).unwrap().count(), 3);
    }
}
