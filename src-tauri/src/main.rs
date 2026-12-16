#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::{fs, io::Write, path::Path};
use tauri::Manager;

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
        .setup(|app| {
            let dir = app
                .path()
                .app_local_data_dir()?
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
