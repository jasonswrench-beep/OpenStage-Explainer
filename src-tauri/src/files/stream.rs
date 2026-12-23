//! A single in-progress export per editor. The WebView sends byte offsets
//! and scene numbers only. All destinations are private, native choices.
use super::{exports, file, lesson, number, Info, Latest, Source};
use crate::{author::Author, projects::MAX_SCENES};
use std::{
    collections::BTreeSet,
    fs::{self, File, OpenOptions},
    io::{Read, Seek, SeekFrom, Write},
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU32, Ordering},
        Mutex,
    },
};
use tauri::{
    ipc::{InvokeBody, Request},
    AppHandle, State,
};

static NEXT: AtomicU32 = AtomicU32::new(1);
const MAX_PART: usize = 2 * 1024 * 1024;
const MAX_MOVIE: u64 = 8 * 1024 * 1024 * 1024;
const MAX_PNG: usize = 12 * 1024 * 1024;
const MAX_HEADER: usize = 24 * 1024 * 1024;
const STALE: &str = "This export has ended. Start a new export.";

#[derive(Default)]
pub struct Transfer(Mutex<Option<Pending>>);

pub(crate) struct Pending {
    id: u32,
    root: PathBuf,
    base: PathBuf,
    movie: Option<File>,
    length: u64,
    pictures: BTreeSet<u32>,
}

fn io(error: std::io::Error) -> String {
    format!("Could not write the export. Check free space and folder access. {error}")
}

impl Drop for Pending {
    fn drop(&mut self) {
        drop(self.movie.take());
        // This directory was created exclusively by new(). The published
        // directory is its sibling and is never under this deletion root.
        let _ = fs::remove_dir_all(&self.root);
    }
}

impl Pending {
    pub(crate) fn new(base: &Path) -> Result<Self, String> {
        fs::create_dir_all(base).map_err(io)?;
        let id = NEXT.fetch_add(1, Ordering::Relaxed);
        let root = base.join(format!(".writing-{}-{id}", number()));
        fs::create_dir(&root).map_err(io)?;
        let mut job = Self {
            id,
            base: base.to_owned(),
            root,
            movie: None,
            length: 0,
            pictures: BTreeSet::new(),
        };
        job.movie = Some(
            OpenOptions::new()
                .read(true)
                .write(true)
                .create_new(true)
                .open(job.root.join("video.part"))
                .map_err(io)?,
        );
        Ok(job)
    }

    pub(crate) fn append_legacy(&mut self, data: &[u8]) -> Result<(), String> {
        for part in data.chunks(MAX_PART) {
            self.write(self.length, part)?;
        }
        Ok(())
    }

    fn write(&mut self, offset: u64, part: &[u8]) -> Result<(), String> {
        // A fast-start MP4 reserves space for its index, then seeks back
        // after encoding. Permit this small gap and reject huge sparse files.
        if part.is_empty()
            || part.len() > MAX_PART
            || offset > self.length + 64 * 1024 * 1024
            || offset > MAX_MOVIE - part.len() as u64
        {
            return Err(
                "Invalid video block or movie over 8 GiB. Try the Classroom preset.".into(),
            );
        }
        let movie = self.movie.as_mut().ok_or(STALE)?;
        movie.seek(SeekFrom::Start(offset)).map_err(io)?;
        movie.write_all(part).map_err(io)?;
        self.length = self.length.max(offset + part.len() as u64);
        Ok(())
    }

    fn still(&mut self, index: u32, bytes: &[u8]) -> Result<(), String> {
        // 0 is reserved for the poster. Other numbers are one-based.
        if index as usize > MAX_SCENES
            || self.pictures.contains(&index)
            || !(45..=MAX_PNG).contains(&bytes.len())
            || &bytes[..8] != b"\x89PNG\r\n\x1a\n"
            || &bytes[8..16] != b"\0\0\0\rIHDR"
            || !bytes.ends_with(b"\0\0\0\0IEND\xaeB\x60\x82")
        {
            return Err("Could not verify a scene image. Export again or omit the images.".into());
        }
        let width = u32::from_be_bytes(bytes[16..20].try_into().unwrap());
        let height = u32::from_be_bytes(bytes[20..24].try_into().unwrap());
        if !matches!(
            (width, height),
            (1920, 1080) | (1080, 1920) | (1080, 1080) | (1280, 720) | (720, 1280) | (720, 720)
        ) {
            return Err("Invalid size for an exported scene image.".into());
        }
        file(&self.root.join(image_name(index)), bytes)?;
        self.pictures.insert(index);
        Ok(())
    }

    fn check_images(&self, info: &Info) -> Result<(), String> {
        let mut expected = BTreeSet::new();
        if let Some(n) = info.poster_scene {
            if !(1..=MAX_SCENES).contains(&(n as usize)) {
                return Err("Choose a scene for the poster.".into());
            }
            expected.insert(0);
        }
        for &n in &info.scene_images {
            if !(1..=MAX_SCENES).contains(&(n as usize)) || !expected.insert(n) {
                return Err("Invalid scene image selection.".into());
            }
        }
        if self.pictures != expected {
            return Err("Some scene images are missing. Export the lesson again.".into());
        }
        if info.bundle {
            let manifest: serde_json::Value =
                serde_json::from_str(info.manifest.as_deref().unwrap_or(""))
                    .map_err(|_| "Missing or invalid lesson manifest.")?;
            let names: Vec<_> = info.scene_images.iter().map(|&n| image_name(n)).collect();
            let actual = manifest
                .get("sceneImages")
                .cloned()
                .unwrap_or_else(|| serde_json::json!([]));
            if actual != serde_json::json!(names)
                || manifest["poster"].as_str() != info.poster_scene.map(|_| "Poster.png")
                || manifest["posterScene"].as_u64() != info.poster_scene.map(u64::from)
                || manifest["credits"].as_str() != info.credits.as_ref().map(|_| "Credits.txt")
            {
                return Err("The lesson manifest does not match the selected materials.".into());
            }
        }
        Ok(())
    }

    /// Check the finished movie and move it to a new file on the same drive.
    pub(crate) fn hand_over(mut self, target: &Path) -> Result<(), String> {
        let mut movie = self.movie.take().ok_or(STALE)?;
        movie.sync_all().map_err(io)?;
        movie.rewind().map_err(io)?;
        let mut header = [0; 8];
        if self.length < 12
            || movie.metadata().map_err(io)?.len() != self.length
            || movie.read_exact(&mut header).is_err()
            || &header[4..8] != b"ftyp"
        {
            return Err("Invalid movie. Your saved project is unchanged.".into());
        }
        drop(movie);
        fs::rename(self.root.join("video.part"), target).map_err(io)
    }

    pub(super) fn publish(
        mut self,
        info: Info,
        editable: impl FnOnce(&Source) -> Result<Vec<u8>, String>,
    ) -> Result<PathBuf, String> {
        self.check_images(&info)?;
        let mut movie = self.movie.take().ok_or(STALE)?;
        if info.materials_only {
            if self.length != 0
                || info.bundle
                || info.source_project.is_some()
                || (self.pictures.is_empty() && info.credits.is_none())
            {
                return Err("Choose a poster, scene images or credits.".into());
            }
        } else {
            movie.sync_all().map_err(io)?;
            movie.rewind().map_err(io)?;
            let mut header = [0; 8];
            if self.length < 12
                || movie.metadata().map_err(io)?.len() != self.length
                || movie.read_exact(&mut header).is_err()
                || &header[4..8] != b"ftyp"
                || !info.vtt.starts_with("WEBVTT")
            {
                return Err("Invalid movie or captions. Your saved project is unchanged.".into());
            }
            movie.rewind().map_err(io)?;
        }
        let output = self.root.join("ready");
        fs::create_dir(&output).map_err(io)?;
        let images: Vec<_> = self
            .pictures
            .iter()
            .map(|&n| {
                let name = image_name(n);
                let path = self.root.join(&name);
                (name, path)
            })
            .collect();
        if info.bundle {
            let source = info.source_project.as_ref().map(editable).transpose()?;
            lesson::package(&output, &info, &mut movie, &images, source.as_deref())?;
            drop(movie);
        } else {
            if info.source_project.is_some() {
                return Err("Choose a ZIP to include an editable project.".into());
            }
            drop(movie);
            if !info.materials_only {
                fs::rename(self.root.join("video.part"), output.join("Lesson.mp4")).map_err(io)?;
            }
            for (name, path) in images {
                fs::rename(path, output.join(name)).map_err(io)?;
            }
            if info.materials_only {
                if let Some(credits) = &info.credits {
                    file(&output.join("Credits.txt"), credits.as_bytes())?;
                }
            } else {
                lesson::movie(&output, &info)?;
            }
        }
        let title: String = info
            .title
            .chars()
            .filter(|c| c.is_alphanumeric() || " -_".contains(*c))
            .take(48)
            .collect();
        let kind = if info.materials_only {
            "Materials"
        } else {
            "Lesson"
        };
        let dir = self
            .base
            .join(format!("{kind} {} {}", title.trim(), number()));
        if dir.exists() {
            return Err("That export already exists. Export again.".into());
        }
        fs::rename(&output, &dir).map_err(io)?;
        Ok(dir)
    }
}

fn image_name(index: u32) -> String {
    if index == 0 {
        "Poster.png".into()
    } else {
        format!("Scene-{index:04}.png")
    }
}

impl Transfer {
    fn with<T>(
        &self,
        id: u32,
        f: impl FnOnce(&mut Pending) -> Result<T, String>,
    ) -> Result<T, String> {
        let mut guard = self.0.lock().map_err(|_| STALE)?;
        let job = guard.as_mut().filter(|job| job.id == id).ok_or(STALE)?;
        f(job)
    }
    pub(crate) fn take(&self, id: u32) -> Result<Pending, String> {
        let mut guard = self.0.lock().map_err(|_| STALE)?;
        if guard.as_ref().is_some_and(|job| job.id == id) {
            guard.take().ok_or(STALE.into())
        } else {
            Err(STALE.into())
        }
    }
}

#[tauri::command]
pub fn begin_video(
    app: AppHandle,
    transfer: State<'_, Transfer>,
    author: State<'_, Author>,
) -> Result<u32, String> {
    let mut guard = transfer.0.lock().map_err(|_| STALE)?;
    if guard.is_some() {
        return Err("Another movie is being exported.".into());
    }
    let base = match author.workspace()? {
        Some(session) => session,
        None => exports(&app)?,
    };
    let job = Pending::new(&base)?;
    let id = job.id;
    *guard = Some(job);
    Ok(id)
}

pub(crate) fn packet<'a>(request: &'a Request<'_>, min: usize, max: usize) -> Result<(u32, &'a [u8]), String> {
    let InvokeBody::Raw(data) = request.body() else {
        return Err(STALE.into());
    };
    if !(min + 4..=max + 4).contains(&data.len()) {
        return Err("Invalid export block.".into());
    }
    Ok((
        u32::from_le_bytes(data[..4].try_into().unwrap()),
        &data[4..],
    ))
}

#[tauri::command]
pub fn video_part(request: Request<'_>, transfer: State<'_, Transfer>) -> Result<(), String> {
    let (id, data) = packet(&request, 9, 8 + MAX_PART)?;
    let position = u64::from_le_bytes(data[..8].try_into().unwrap());
    transfer.with(id, |job| job.write(position, &data[8..]))
}

#[tauri::command]
pub fn video_still(request: Request<'_>, transfer: State<'_, Transfer>) -> Result<(), String> {
    let (id, data) = packet(&request, 5, 4 + MAX_PNG)?;
    let index = u32::from_le_bytes(data[..4].try_into().unwrap());
    transfer.with(id, |job| job.still(index, &data[4..]))
}

#[tauri::command]
pub fn cancel_video(id: u32, transfer: State<'_, Transfer>) -> Result<(), String> {
    drop(transfer.take(id)?);
    Ok(())
}

#[tauri::command]
pub async fn finish_video(
    app: AppHandle,
    request: Request<'_>,
    transfer: State<'_, Transfer>,
    last: State<'_, Latest>,
    author: State<'_, Author>,
) -> Result<String, String> {
    let (id, data) = packet(&request, 2, MAX_HEADER)?;
    let job = transfer.take(id)?;
    if author.workspace()?.is_some() {
        return Err("Choose Save to Author to finish this lesson.".into());
    }
    let info: Info = serde_json::from_slice(data).map_err(|_| "Could not read export settings.")?;
    let dir = tauri::async_runtime::spawn_blocking(move || {
        job.publish(info, |s| crate::projects::editable(&app, &s.id, s.revision))
    })
    .await
    .map_err(|_| "Could not finish the export. Your lesson is still saved.")??;
    *last.0.lock().map_err(|_| "Saved video unavailable")? = Some(dir.clone());
    Ok(dir.to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn sample() -> Info {
        serde_json::from_value(json!({
            "title": "An export", "vtt": "WEBVTT\n\n", "transcript": "Test"
        }))
        .unwrap()
    }

    struct Scratch(PathBuf);
    impl Scratch {
        fn new(test: &str) -> Self {
            let dir = std::env::temp_dir().join(format!(
                "openstage-{}-{}-{}",
                test,
                std::process::id(),
                number()
            ));
            fs::create_dir(&dir).unwrap();
            Self(dir)
        }
    }
    impl Drop for Scratch {
        fn drop(&mut self) {
            fs::remove_dir_all(&self.0).unwrap()
        }
    }

    #[test]
    fn interrupted_blocks_and_stale_handles_leave_no_files() {
        let base = Scratch::new("cancel");
        let job = Pending::new(&base.0).unwrap();
        let id = job.id;
        let transfer = Transfer(Mutex::new(Some(job)));
        assert!(transfer.take(id + 1).is_err());
        assert!(transfer.with(id + 1, |p| p.write(0, b"wrong")).is_err());
        transfer
            .with(id, |p| {
                p.write(0, b"first bytes")?;
                assert!(p.write(0, &[]).is_err());
                assert!(p.write(0, &vec![1; MAX_PART + 1]).is_err());
                assert!(p.write(u64::MAX, b"end").is_err());
                assert!(p.write(70 * 1024 * 1024, b"bad seek").is_err());
                Ok(())
            })
            .unwrap();
        drop(transfer.take(id).unwrap());
        assert!(transfer.take(id).is_err());
        assert_eq!(fs::read_dir(&base.0).unwrap().count(), 0);
    }

    #[test]
    fn validates_images_before_publishing_materials() {
        let base = Scratch::new("images");
        let mut job = Pending::new(&base.0).unwrap();
        let mut info = sample();
        info.materials_only = true;
        info.credits = Some("Attribution".into());
        info.poster_scene = Some(2);
        info.scene_images = vec![2, 194];
        assert!(job.check_images(&info).is_err());
        assert!(job.still(0, b"not a png").is_err());
        // The envelope is validated here. The WebView test checks actual PNG decoding.
        let mut bytes = b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR".to_vec();
        bytes.extend_from_slice(&1280u32.to_be_bytes());
        bytes.extend_from_slice(&720u32.to_be_bytes());
        bytes.extend_from_slice(&[0; 16]);
        bytes.extend_from_slice(b"\0\0\0\0IEND\xaeB\x60\x82");
        assert!(job.still(MAX_SCENES as u32 + 1, &bytes).is_err());
        for index in [0, 2, 194] {
            job.still(index, &bytes).unwrap();
        }
        assert!(job.still(194, &bytes).is_err());
        info.scene_images.push(2);
        assert!(job.check_images(&info).is_err());
        info.scene_images.pop();
        info.bundle = true;
        info.manifest = Some("{}".into());
        assert!(job.check_images(&info).is_err());
        info.bundle = false;
        info.manifest = None;
        let path = job.publish(info, |_| unreachable!()).unwrap();
        assert_eq!(fs::read_dir(&path).unwrap().count(), 4);
        for name in ["Poster.png", "Scene-0002.png", "Scene-0194.png"] {
            assert_eq!(fs::read(path.join(name)).unwrap(), bytes);
        }
        assert_eq!(
            fs::read_to_string(path.join("Credits.txt")).unwrap(),
            "Attribution"
        );
        assert!(!path.join("Lesson.mp4").exists());
        assert_eq!(fs::read_dir(&base.0).unwrap().count(), 1);
    }

    #[test]
    fn rejects_incomplete_exports() {
        let base = Scratch::new("incomplete");
        let mut job = Pending::new(&base.0).unwrap();
        job.write(0, b"incomplete movie").unwrap();
        assert!(job.publish(sample(), |_| unreachable!()).is_err());
        let mut info = sample();
        info.materials_only = true;
        assert!(Pending::new(&base.0)
            .unwrap()
            .publish(info, |_| unreachable!())
            .is_err());
        assert_eq!(fs::read_dir(&base.0).unwrap().count(), 0);
    }

    #[test]
    #[ignore = "writes 194 MiB to verify streaming above the old transport limit"]
    fn large_movie_can_seek_back_to_header() {
        let base = Scratch::new("large");
        let mut job = Pending::new(&base.0).unwrap();
        let part = vec![0x58; MAX_PART];
        let target = 97 * MAX_PART;
        for i in 0..97 {
            job.write((i * MAX_PART) as u64, &part).unwrap();
        }
        let header = b"\0\0\0\x20ftypisom";
        job.write(0, header).unwrap();
        let path = job.publish(sample(), |_| unreachable!()).unwrap();
        let mut movie = File::open(path.join("Lesson.mp4")).unwrap();
        assert_eq!(movie.metadata().unwrap().len(), target as u64);
        let mut read = [0; 12];
        movie.read_exact(&mut read).unwrap();
        assert_eq!(&read, header);
        movie.seek(SeekFrom::End(-12)).unwrap();
        movie.read_exact(&mut read).unwrap();
        assert_eq!(read, [0x58; 12]);
    }
}
