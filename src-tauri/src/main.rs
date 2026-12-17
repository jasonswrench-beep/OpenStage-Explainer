#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(windows)]
mod avatar_voice;
mod files;
mod projects;
mod voice;
use std::{fs, io::Write, path::Path};

// The sample is copied once for inspection. Never overwrite a user's edits.
fn seed(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    match fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(path)
    {
        Ok(mut f) => f.write_all(bytes),
        Err(e) if e.kind() == std::io::ErrorKind::AlreadyExists => Ok(()),
        Err(e) => Err(e),
    }
}

fn main() {
    tauri::Builder::default()
        .manage(files::Latest::default())
        .invoke_handler(tauri::generate_handler![
            files::save_video,
            files::show_export,
            files::narrate,
            files::voices,
            projects::save_project,
            projects::load_project,
            projects::recent,
            projects::get_take,
            projects::put_take,
            projects::portable_copy,
            projects::import_copy
        ])
        .setup(|app| {
            let dir = files::root(app.handle())
                .map_err(std::io::Error::other)?
                .join("projects")
                .join("listen-01");
            fs::create_dir_all(&dir)?;
            seed(
                &dir.join("listen.wav"),
                include_bytes!("../../fixtures/listen.wav"),
            )?;
            seed(
                &dir.join("listen.osexplain"),
                include_bytes!("../../fixtures/listen.osexplain"),
            )?;
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Could not start OpenStage Explainer");
}
