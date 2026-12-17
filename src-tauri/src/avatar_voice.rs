//! Optional trusted local OpenStage speech installation. No path or program
//! supplied by a lesson ever participates in locating or starting the worker.
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::{Read, Write},
    os::windows::process::CommandExt,
    path::{Path, PathBuf},
    process::{Child, Command, Stdio},
    sync::{
        mpsc::{self, Receiver, Sender},
        Mutex,
    },
    time::Duration,
};
pub const HEART: &str = "avatar:af_heart";
pub const MICHAEL: &str = "avatar:am_michael";
const OFFLINE:&str="Avatar narration is unavailable. Choose another voice installed here. Saved audio is unchanged.";
const WORKER: &str = include_str!("speech.py");
fn runtime() -> Option<PathBuf> {
    // Internal builds may be configured for a particular local Avatar preview.
    // An empty override explicitly disables sharing for a standalone run.
    let base = std::env::var_os("OPENSTAGE_AVATAR_RUNTIME")
        .or_else(|| option_env!("OPENSTAGE_REVIEW_RUNTIME").map(Into::into))
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("LOCALAPPDATA")
                .map(|p| PathBuf::from(p).join("Programs/OpenStage Avatar/Runtime"))
        })?;
    if !base.is_absolute() {
        return None;
    }
    let model=base.join("Voice/huggingface/hub/models--hexgrad--Kokoro-82M/snapshots/f3ff3571791e39611d31c381e3a41a3af07b4987");
    if ![
        "config.json",
        "kokoro-v1_0.pth",
        "voices/af_heart.pt",
        "voices/am_michael.pt",
    ]
    .iter()
    .all(|s| model.join(s).is_file())
    {
        return None;
    }
    let python = base.join("Speech");
    for (name, digest) in [
        (
            "python.exe",
            "4d6f5f81a4bca11191c4c7c6b43632694d0a4ce74e068619d8fdc161d469859a",
        ),
        (
            "python312._pth",
            "b0b5698f33f720a4bfed1049c19bc9d11bd5fe0e64538a9995c1fb1c6b46f36b",
        ),
        (
            "python312.dll",
            "9a0e3435aaa680d868150f87ab3e388ad2eebc22f87e036155c7b4eda8cd2120",
        ),
    ] {
        let path = python.join(name);
        if fs::metadata(&path).ok()?.len() > 16 * 1024 * 1024
            || format!("{:x}", Sha256::digest(fs::read(path).ok()?)) != digest
        {
            return None;
        }
    }
    Some(python)
}
pub fn available() -> bool {
    runtime().is_some()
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

fn start(dir: &Path) -> std::io::Result<Service> {
    let mut child = Command::new(dir.join("python.exe"))
        .args(["-I", "-B", "-u", "-c", WORKER])
        .current_dir(dir)
        .creation_flags(0x08000000)
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        .spawn()?;
    let mut input = child.stdin.take().unwrap();
    let mut output = child.stdout.take().unwrap();
    let (requests, queue): (Sender<Request>, Receiver<Request>) = mpsc::channel();
    std::thread::spawn(move || {
        // Closing stdin lets Python free the model and exit between lessons.
        while let Ok(message) = queue.recv_timeout(Duration::from_secs(45)) {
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
    let voice = match id {
        HEART => "af_heart",
        MICHAEL => "am_michael",
        _ => return Err(OFFLINE.into()),
    };
    if text.trim().is_empty() || text.len() > 4096 || !(0.75..=1.25).contains(&pace) {
        return Err("Use a short sentence and a supported speed.".into());
    }
    let json = serde_json::to_vec(&(text, voice, pace)).map_err(|_| OFFLINE)?;
    let mut guard = SERVICE.lock().map_err(|_| OFFLINE)?;
    for _ in 0..2 {
        if guard.is_none() {
            *guard = Some(start(&runtime().ok_or(OFFLINE)?).map_err(|_| OFFLINE)?)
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
    #[test]
    fn rejects_unknown_voice_or_bad_speed_before_launch() {
        assert!(read("words", "avatar:unknown", 1.).is_err());
        assert!(read("words", HEART, 2.).is_err());
        assert!(read(" ", MICHAEL, 1.).is_err());
    }
}
