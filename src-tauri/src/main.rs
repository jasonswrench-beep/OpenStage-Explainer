#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(target_os = "macos")]
mod aac;
mod author;
#[cfg(any(windows, target_os = "macos"))]
mod avatar_voice;
mod files;
#[cfg(target_os = "macos")]
mod menu;
mod projects;
#[cfg(feature = "qa")]
mod qa;
mod voice;
mod word;
use std::{fs, io::Write, path::Path};
use tauri::Manager;

fn exceeds_desktop(window: (u32, u32), work: (u32, u32)) -> bool {
    work.0 > 0 && work.1 > 0 && (window.0 > work.0 || window.1 > work.1)
}

#[test]
fn size_uses_available_physical_pixels() {
    assert!(exceeds_desktop((1376, 939), (1366, 728)));
    assert!(exceeds_desktop((1720, 1174), (1920, 1020)));
    assert!(!exceeds_desktop((1376, 939), (1920, 1040)));
    assert!(!exceeds_desktop((1280, 680), (1280, 680)));
    assert!(!exceeds_desktop((1376, 939), (0, 0)));
}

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
    let author = match author::Author::from_args(std::env::args_os().skip(1)) {
        Ok(author) => author,
        Err(problem) => {
            // Author sees that the program stopped and says that its slide is unchanged.
            eprintln!("{problem}");
            std::process::exit(2);
        }
    };
    let context = tauri::generate_context!();
    #[cfg(feature = "qa")]
    let context = qa::isolated(context);
    let app = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let app = app
        .manage(aac::Aac::default())
        .menu(menu::build)
        .on_menu_event(menu::chosen);
    let app = app
        .manage(author)
        .manage(files::Latest::default())
        .manage(files::stream::Transfer::default())
        .invoke_handler(tauri::generate_handler![
            files::save_video,
            files::stream::begin_video,
            files::stream::video_part,
            files::stream::video_still,
            files::stream::cancel_video,
            files::stream::finish_video,
            author::author_job,
            author::author_source,
            author::return_to_author,
            files::show_export,
            files::show_companion,
            files::narrate,
            files::voices,
            #[cfg(any(windows, target_os = "macos"))]
            files::download_kokoro_voice,
            #[cfg(any(windows, target_os = "macos"))]
            avatar_voice::kokoro_catalog,
            #[cfg(any(windows, target_os = "macos"))]
            avatar_voice::add_kokoro_voice,
            #[cfg(target_os = "macos")]
            aac::aac_begin,
            #[cfg(target_os = "macos")]
            aac::aac_part,
            #[cfg(target_os = "macos")]
            aac::aac_end,
            projects::save_project,
            projects::load_project,
            projects::recent,
            projects::get_take,
            projects::put_take,
            projects::backgrounds::get_background,
            projects::backgrounds::put_background,
            projects::portable_copy,
            projects::import_copy,
            projects::recovery::project_versions,
            projects::recovery::recover_checkpoint,
            word::word_body,
            #[cfg(feature = "qa")]
            qa::qa_log,
            #[cfg(feature = "qa")]
            qa::qa_sample,
            #[cfg(feature = "qa")]
            qa::qa_capture,
            #[cfg(feature = "qa")]
            qa::qa_close
        ])
        .setup(|app| {
            // Compare the decorated window and work area in physical pixels
            // so desktop scaling and the taskbar are included. Never show QA.
            if let Some(window) = app.get_webview_window("main") {
                if let (Ok(size), Ok(Some(screen))) = (window.outer_size(), window.current_monitor()) {
                    let work = screen.work_area().size;
                    if exceeds_desktop((size.width, size.height), (work.width, work.height)) {
                        if cfg!(feature = "qa") {
                            let _ = window.set_size(work);
                        } else {
                            let _ = window.maximize();
                        }
                    }
                }
            }
            let library = files::root(app.handle()).map_err(std::io::Error::other)?;
            #[cfg(any(windows, target_os = "macos"))]
            {
                avatar_voice::set_library(&library);
                avatar_voice::prepare();
            }
            let dir = library.join("projects").join("listen-01");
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
        });
    #[cfg(feature = "qa")]
    let app = app.on_page_load(qa::start);
    app.run(context)
        .expect("Could not start OpenStage Explainer");
}
