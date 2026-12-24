//! The bundled English Kokoro pack is preferred. Existing Avatar IDs remain
//! stable, including when a project is opened on a machine without the pack.
use sha2::{Digest, Sha256};
use std::{
    collections::BTreeMap,
    fs,
    io::{Read, Write},
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        mpsc::{self, Receiver, Sender},
        Mutex, OnceLock,
    },
    time::Duration,
};

#[cfg(windows)]
use std::os::windows::{io::AsRawHandle, process::CommandExt};
#[cfg(windows)]
use windows::Win32::{
    Foundation::{CloseHandle, HANDLE},
    System::JobObjects::{
        AssignProcessToJobObject, CreateJobObjectW, JobObjectExtendedLimitInformation,
        SetInformationJobObject, JOBOBJECT_EXTENDED_LIMIT_INFORMATION,
        JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE,
    },
};

const OFFLINE: &str = "Kokoro couldn't read this line. Check the offline voice pack or select another voice. Saved audio is unchanged.";
const WORKER: &str = include_str!("speech.py");
const HASHES: &str = include_str!("kokoro_voices.json");
// The worker finds the voices two folders above the engine's own program.
#[cfg(windows)]
const VOICE: &str = "Voice";
#[cfg(not(windows))]
const VOICE: &str = "Speech/Voice";
#[cfg(windows)]
const ENGINE: &str = "python.exe";
#[cfg(not(windows))]
const ENGINE: &str = "bin/python3.12";
const MODEL: &str = "huggingface/hub/models--hexgrad--Kokoro-82M/snapshots/f3ff3571791e39611d31c381e3a41a3af07b4987";
pub const PREVIEW_LINE: &str = "Welcome to campus! Let's start at the library.";
const DOWNLOADS:&str="https://huggingface.co/hexgrad/Kokoro-82M/resolve/f3ff3571791e39611d31c381e3a41a3af07b4987/voices";
static ADDITIONS: OnceLock<PathBuf> = OnceLock::new();

pub fn set_library(library: &Path) {
    let _ = ADDITIONS.set(library.join("Kokoro Voices"));
}

fn catalogue() -> &'static BTreeMap<String, String> {
    static VOICES: OnceLock<BTreeMap<String, String>> = OnceLock::new();
    VOICES.get_or_init(|| serde_json::from_str(HASHES).expect("built-in voice manifest"))
}

struct Runtime {
    root: PathBuf,
    voices: Vec<&'static str>,
}

fn matches_file(path: &Path, digests: &[&str]) -> bool {
    let Ok(info) = fs::metadata(path) else {
        return false;
    };
    if !info.is_file() || info.len() > 16 * 1024 * 1024 {
        return false;
    }
    let Ok(bytes) = fs::read(path) else {
        return false;
    };
    let digest = format!("{:x}", Sha256::digest(bytes));
    digests.contains(&digest.as_str())
}

fn inspect(root: PathBuf) -> Option<Runtime> {
    if !root.is_absolute() {
        return None;
    }
    let folder = root.join(VOICE).join(MODEL);
    // The worker verifies the full 327 MB model before loading its weights.
    if fs::metadata(folder.join("kokoro-v1_0.pth")).ok()?.len() != 327212226
        || !matches_file(
            &folder.join("config.json"),
            &["5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f"],
        )
    {
        return None;
    }
    if !engine(&root.join("Speech"))
        || !root
            .join(VOICE)
            .join("site-packages/kokoro/pipeline.py")
            .is_file()
    {
        return None;
    }
    // Never use a name from a project to construct a filesystem path.
    let mut voices: Vec<_> = catalogue()
        .iter()
        .filter(|(key, digest)| {
            matches_file(
                &folder.join("voices").join(format!("{key}.pt")),
                &[digest.as_str()],
            )
        })
        .map(|(key, _)| key.as_str())
        .collect();
    voices.sort_by_key(|id| match *id {
        "af_heart" => 0,
        "am_michael" => 1,
        _ => 2,
    });
    (!voices.is_empty()).then_some(Runtime { root, voices })
}

#[cfg(windows)]
fn engine(bin: &Path) -> bool {
    matches_file(
        &bin.join(ENGINE),
        &["4d6f5f81a4bca11191c4c7c6b43632694d0a4ce74e068619d8fdc161d469859a"],
    ) && matches_file(
        &bin.join("python312.dll"),
        &["9a0e3435aaa680d868150f87ab3e388ad2eebc22f87e036155c7b4eda8cd2120"],
    ) && matches_file(
        &bin.join("python312._pth"),
        &[
            "b0b5698f33f720a4bfed1049c19bc9d11bd5fe0e64538a9995c1fb1c6b46f36b",
            "e5d211d53612cfbc89d46181adc8e7277e6895895b49d5e051f3eb6e190ef2e6",
        ],
    ) && bin.join("python312.zip").is_file()
}

// On a Mac the engine is signed inside the app, so macOS checks it instead.
#[cfg(not(windows))]
fn engine(bin: &Path) -> bool {
    bin.join(ENGINE).is_file()
}

fn locate() -> Option<Runtime> {
    // An explicit override is also how QA exercises standalone fallback.
    if let Some(path) = std::env::var_os("OPENSTAGE_AVATAR_RUNTIME") {
        return inspect(path.into());
    }
    let program = std::env::current_exe().ok();
    #[cfg(windows)]
    let bundled = program.and_then(|exe| exe.parent().map(|p| p.join("Kokoro")));
    #[cfg(not(windows))]
    let bundled = program.and_then(|exe| Some(exe.parent()?.parent()?.join("Resources/Kokoro")));
    #[cfg(windows)]
    let installed = std::env::var_os("LOCALAPPDATA")
        .map(|p| PathBuf::from(p).join("Programs/OpenStage Avatar/Runtime"));
    #[cfg(not(windows))]
    let installed = None;
    let preview = option_env!("OPENSTAGE_REVIEW_RUNTIME").map(PathBuf::from);
    [bundled, installed, preview]
        .into_iter()
        .flatten()
        .find_map(inspect)
}

fn runtime() -> Option<&'static Runtime> {
    static ACTIVE: OnceLock<Option<Runtime>> = OnceLock::new();
    ACTIVE.get_or_init(locate).as_ref()
}

fn entry(key: &str) -> (String, String, String) {
    let (_, name) = key.split_once('_').expect("voice key");
    let mut label = name.to_owned();
    label[..1].make_ascii_uppercase();
    let english = if key.starts_with('b') {
        "en-GB"
    } else {
        "en-US"
    };
    (format!("avatar:{key}"), label, english.to_owned())
}

fn installed(pack: &Runtime, key: &str) -> bool {
    if pack.voices.contains(&key) {
        return true;
    }
    let Some(base) = ADDITIONS.get() else {
        return false;
    };
    catalogue()
        .get(key)
        .is_some_and(|digest| matches_file(&base.join(format!("{key}.pt")), &[digest]))
}

pub fn available() -> Vec<(String, String, String)> {
    let Some(pack) = runtime() else { return vec![] };
    let mut voices: Vec<_> = catalogue()
        .keys()
        .filter(|key| installed(pack, key))
        .map(|key| entry(key))
        .collect();
    voices.sort_by_key(|row| if row.0 == "avatar:af_heart" { 0 } else { 1 });
    voices
}

pub fn default_id() -> Option<String> {
    runtime()?.voices.first().map(|key| format!("avatar:{key}"))
}

fn known_key(id: &str) -> Option<&'static str> {
    let key = id.strip_prefix("avatar:")?;
    catalogue().get_key_value(key).map(|(k, _)| k.as_str())
}

/// Every download goes to the reviewed revision. The caller supplies only an ID.
pub fn download_url(id: &str) -> Option<String> {
    let key = known_key(id)?;
    Some(format!("{DOWNLOADS}/{key}.pt?download=true"))
}

#[tauri::command]
pub fn kokoro_catalog() -> Vec<(String, String, String, bool)> {
    let Some(pack) = runtime() else { return vec![] };
    catalogue()
        .keys()
        .map(|key| {
            let (id, label, lang) = entry(key);
            let sample = pack.root.join("Previews").join(format!("{key}.wav"));
            (id, label, lang, sample.is_file())
        })
        .collect()
}

fn identify(data: &[u8]) -> Result<&'static str, String> {
    let invalid = "Choose an original English Kokoro .pt file from More voices.";
    if !(500_000..=540_000).contains(&data.len()) {
        return Err(invalid.into());
    }
    let hash = format!("{:x}", Sha256::digest(data));
    catalogue()
        .iter()
        .find(|(_, digest)| **digest == hash)
        .map(|(k, _)| k.as_str())
        .ok_or_else(|| invalid.into())
}

// Do not trust file names, caller-supplied paths or extensions. Unknown data
// is never written and never reaches Python. Save outside the program folder.
#[tauri::command]
pub fn add_kokoro_voice(request: tauri::ipc::Request<'_>) -> Result<String, String> {
    let tauri::ipc::InvokeBody::Raw(data) = request.body() else {
        return Err("Choose a Kokoro .pt file.".into());
    };
    let key = identify(data)?;
    let pack = runtime().ok_or(OFFLINE)?;
    let id = format!("avatar:{key}");
    if installed(pack, key) {
        return Ok(id);
    }
    let folder = ADDITIONS.get().ok_or(OFFLINE)?;
    fs::create_dir_all(folder).map_err(|_| "Could not create your Kokoro Voices folder.")?;
    let name = folder.join(format!("{key}.pt"));
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&name)
        .map_err(|_| {
            format!("Check access to the Kokoro Voices folder and any existing {key}.pt file.")
        })?;
    if file.write_all(data).and_then(|_| file.sync_all()).is_err() {
        drop(file);
        let _ = fs::remove_file(&name);
        return Err("Could not finish saving this voice. Check free space and try again.".into());
    }
    Ok(id)
}

// Only normal-speed auditions may use the prerendered clip. User scripts and
// edited scenes always use the selected voice's actual synthesis worker.
pub fn preview(id: &str) -> Option<Vec<u8>> {
    let key = known_key(id)?;
    let pack = runtime()?;
    let path = pack.root.join("Previews").join(format!("{key}.wav"));
    if !(44..=540_000).contains(&fs::metadata(&path).ok()?.len()) {
        return None;
    }
    let bytes = fs::read(path).ok()?;
    if bytes.get(..4) != Some(b"RIFF") || bytes.get(8..12) != Some(b"WAVE") {
        return None;
    }
    Some(bytes)
}
struct Request {
    json: Vec<u8>,
    reply: Sender<Result<Vec<u8>, String>>,
}
struct Service {
    requests: Sender<Request>,
    process: Child,
}
impl Drop for Service {
    fn drop(&mut self) {
        let _ = self.process.kill();
        let _ = self.process.wait();
    }
}
static SERVICE: Mutex<Option<Service>> = Mutex::new(None);

// Import the offline model while the editor opens. This queues no user text
// and never waits for Python on the WebView thread. The normal request path
// owns retries and reports errors if the optional pack is unavailable.
pub fn prepare() {
    let _ = std::thread::Builder::new()
        .name("prepare-kokoro".into())
        .spawn(|| {
            let Some(pack) = runtime() else { return };
            if let Ok(mut guard) = SERVICE.try_lock() {
                if guard.as_mut().is_some_and(|service| {
                    matches!(service.process.try_wait(), Ok(None))
                }) {
                    return;
                }
                *guard = start(&pack.root.join("Speech")).ok();
            }
        });
}

// Windows ends the voice engine when the last handle to this job closes, which
// happens however the editor ends. Tauri exits the process from its event loop,
// so no code after it runs. An engine left loading its model keeps its files in
// use, and Setup then cannot update or remove them.
// On a Mac no file stays locked, and the engine ends when its input closes.
#[cfg(windows)]
struct Leash(HANDLE);
#[cfg(windows)]
unsafe impl Send for Leash {}
#[cfg(windows)]
unsafe impl Sync for Leash {}
#[cfg(windows)]
impl Leash {
    fn new() -> windows::core::Result<Self> {
        unsafe {
            let job = Self(CreateJobObjectW(None, windows::core::PCWSTR::null())?);
            let mut limits = JOBOBJECT_EXTENDED_LIMIT_INFORMATION::default();
            limits.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
            SetInformationJobObject(
                job.0,
                JobObjectExtendedLimitInformation,
                std::ptr::from_ref(&limits).cast(),
                size_of_val(&limits) as u32,
            )?;
            Ok(job)
        }
    }
    fn hold(&self, child: &Child) -> windows::core::Result<()> {
        unsafe { AssignProcessToJobObject(self.0, HANDLE(child.as_raw_handle())) }
    }
}
#[cfg(windows)]
impl Drop for Leash {
    fn drop(&mut self) {
        let _ = unsafe { CloseHandle(self.0) };
    }
}
#[cfg(windows)]
static LEASH: OnceLock<Option<Leash>> = OnceLock::new();

fn start(dir: &Path) -> std::io::Result<Service> {
    let mut command = Command::new(dir.join(ENGINE));
    command.args(["-I", "-B", "-u", "-c", WORKER, HASHES]);
    if let Some(extra) = ADDITIONS.get() {
        command.arg(extra);
    }
    #[cfg(windows)]
    command.creation_flags(0x08000000);
    let mut child = command
        .current_dir(dir)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    #[cfg(windows)]
    // Speech still works if this fails. The engine then ends when its input closes.
    if let Some(leash) = LEASH.get_or_init(|| Leash::new().ok()) {
        let _ = leash.hold(&child);
    }
    let mut input = child.stdin.take().unwrap();
    let mut output = child.stdout.take().unwrap();
    let (requests, queue): (Sender<Request>, Receiver<Request>) = mpsc::channel();
    std::thread::spawn(move || {
        // Closing stdin lets Python free the model and exit between lessons.
        while let Ok(message) = queue.recv_timeout(Duration::from_secs(300)) {
            let reply = (|| -> std::io::Result<Vec<u8>> {
                input.write_all(&message.json)?;
                input.write_all(b"\n")?;
                input.flush()?;
                let mut header = [0; 4];
                output.read_exact(&mut header)?;
                let length = u32::from_le_bytes(header) as usize;
                if !(44..=6_000_000).contains(&length) {
                    return Err(std::io::ErrorKind::InvalidData.into());
                }
                let mut audio = vec![0; length];
                output.read_exact(&mut audio)?;
                if &audio[..4] != b"RIFF" || &audio[8..12] != b"WAVE" {
                    return Err(std::io::ErrorKind::InvalidData.into());
                }
                Ok(audio)
            })();
            let stop = reply.is_err();
            let _ = message.reply.send(reply.map_err(|_| OFFLINE.to_string()));
            if stop {
                break;
            }
        }
    });
    Ok(Service {
        requests,
        process: child,
    })
}
pub fn read(text: &str, id: &str, pace: f64) -> Result<Vec<u8>, String> {
    let voice = known_key(id).ok_or(OFFLINE)?;
    if text.trim().is_empty() || text.len() > 4096 || !(0.75..=1.25).contains(&pace) {
        return Err("Use a short sentence and a supported speed.".into());
    }
    let pack = runtime().ok_or(OFFLINE)?;
    if !installed(pack, voice) {
        return Err(format!(
            "Add {} under More voices or choose an installed voice. Saved audio is unchanged.",
            entry(voice).1
        ));
    }
    let json = serde_json::to_vec(&(text, voice, pace)).map_err(|_| OFFLINE)?;
    let mut guard = SERVICE.lock().map_err(|_| OFFLINE)?;
    for _ in 0..2 {
        if guard.is_none() {
            *guard = Some(start(&pack.root.join("Speech")).map_err(|_| OFFLINE)?)
        }
        let (reply, rx) = mpsc::channel();
        if guard
            .as_ref()
            .unwrap()
            .requests
            .send(Request {
                json: json.clone(),
                reply,
            })
            .is_err()
        {
            *guard = None;
            continue;
        }
        match rx.recv_timeout(Duration::from_secs(90)) {
            Ok(Ok(data)) => return Ok(data),
            _ => {
                *guard = None;
                return Err(OFFLINE.into());
            }
        }
    }
    Err(OFFLINE.into())
}
#[cfg(test)]
mod tests {
    use super::*;
    #[cfg(windows)]
    #[test]
    fn the_voice_engine_ends_with_the_editor() {
        let leash = Leash::new().unwrap();
        let mut child = Command::new("ping.exe")
            .args(["-n", "60", "127.0.0.1"])
            .creation_flags(0x08000000)
            .stdout(Stdio::null())
            .spawn()
            .unwrap();
        leash.hold(&child).unwrap();
        assert!(child.try_wait().unwrap().is_none());
        drop(leash);
        let ended = (0..50).any(|_| {
            std::thread::sleep(Duration::from_millis(100));
            child.try_wait().unwrap().is_some()
        });
        let _ = child.kill();
        assert!(ended, "the engine outlived the editor");
    }
    #[test]
    fn rejects_unknown_voice_or_bad_speed_before_launch() {
        assert!(read("words", "avatar:unknown", 1.).is_err());
        assert!(read("words", "avatar:af_heart", 2.).is_err());
        assert!(read(" ", "avatar:am_michael", 1.).is_err());
        assert!(known_key("avatar:../../voice").is_none());
        assert!(known_key("bf_alice").is_none());
        assert!(preview("avatar:../invalid").is_none());
        assert!(download_url("avatar:af_heart?redirect=elsewhere").is_none());
        assert!(download_url("avatar:bf_lily")
            .unwrap()
            .ends_with("/voices/bf_lily.pt?download=true"));
        assert!(identify(&[1; 10]).is_err());
        assert!(identify(&vec![0; 523440]).is_err());
    }
    #[test]
    fn english_voice_ids_labels_and_accents_are_stable() {
        let mut count = [0, 0];
        for (key, hash) in catalogue() {
            let (id, name, lang) = entry(key);
            assert_eq!(known_key(&id), Some(key.as_str()));
            assert!(hash.len() == 64 && hash.bytes().all(|c| c.is_ascii_hexdigit()));
            assert!(key[3..].bytes().all(|b| b.is_ascii_lowercase()));
            assert_eq!(name.to_lowercase(), key[3..]);
            count[match lang.as_str() {
                "en-US" => 0,
                "en-GB" => 1,
                _ => panic!("language"),
            }] += 1;
        }
        assert_eq!(count, [20, 8]);
        assert_eq!(entry("af_heart").1, "Heart");
        assert_eq!(entry("am_michael").1, "Michael");
        assert_eq!(entry("bm_george").2, "en-GB");
    }
}
