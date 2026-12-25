// Compiled only with --features qa. Production has no test IPC or test automation.
use crate::files;
use serde_json::Value;
use std::{fs, io::Write};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    webview::{PageLoadEvent, PageLoadPayload},
    AppHandle, Context, Manager, Webview, Wry,
};

pub fn isolated(mut context: Context<Wry>) -> Context<Wry> {
    assert!(
        std::env::args_os().any(|a| a == "--portable"),
        "Use the QA runner."
    );
    let cfg = context.config_mut();
    cfg.identifier = "com.openstageauthor.explainer.preview95.internaltest".into();
    // WebKit slows a page that is not on screen, so the Mac test shows its window.
    cfg.app.windows[0].visible = cfg!(target_os = "macos");
    cfg.app.windows[0].focus = false;
    cfg.app.windows[0].additional_browser_args=Some("--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --mute-audio".into());
    context
}

pub fn start(view: &Webview<Wry>, payload: &PageLoadPayload<'_>) {
    if payload.event() == PageLoadEvent::Finished && payload.url().path().ends_with("/stage.html") {
        if cfg!(windows) && view.window().is_visible().unwrap_or(true) {
            view.app_handle().exit(4);
            return;
        }
        let stage = std::env::args()
            .skip(1)
            .find_map(|s| s.strip_prefix("--check=").map(str::to_owned))
            .unwrap_or("main".into());
        let js = format!(
            "window.__CHECK={};\n{}",
            serde_json::to_string(&stage).unwrap(),
            include_str!("../../native/verify.js")
        );
        if view.eval(js).is_err() {
            view.app_handle().exit(3)
        }
    }
}
#[tauri::command]
pub fn qa_close(app: AppHandle) -> Result<(), String> {
    app.get_webview_window("main")
        .ok_or("Window missing")?
        .close()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn qa_log(app: AppHandle, record: Value) -> Result<(), String> {
    let dir = files::root(&app)?;
    // Another program, such as a virus scanner, may hold the log for a moment after each line (os error 32).
    let mut tries = 0;
    let mut file = loop {
        let open = fs::OpenOptions::new()
            .append(true)
            .create(true)
            .open(dir.join("qa.jsonl"));
        match open {
            Err(e) if e.raw_os_error() == Some(32) && tries < 40 => {
                tries += 1;
                std::thread::sleep(std::time::Duration::from_millis(50));
            }
            other => break other.map_err(|e| e.to_string())?,
        }
    };
    if tries > 0 {
        writeln!(file, "{}", serde_json::json!({ "logBusy": tries })).map_err(|e| e.to_string())?;
    }
    writeln!(file, "{record}").map_err(|e| e.to_string())?;
    if let Some(done) = record["done"].as_bool() {
        file.sync_all().map_err(|e| e.to_string())?;
        app.exit(if done { 0 } else { 1 });
    }
    Ok(())
}
#[tauri::command]
pub fn qa_sample(app: AppHandle, sample: String) -> Result<Response, String> {
    let name = match sample.as_str() {
        "olive" => "Olive-cover.osexplain",
        "pair" => "Active-listening.osexplain",
        "turns" => "Face-the-speaker.osexplain",
        "locations" => "Locations-2.osexplain",
        "tour" => "Location-tour.osexplain",
        "shortfilm" => "03-minutes.osexplain",
        "endurance" => "10-minutes.osexplain",
        "extended" => "Extended.wav",
        "extendedtext" => "Extended.vtt",
        "practice" => "Lesson.txt",
        "continuous" => "Narration.wav",
        "retained" => "Continuous.osexplain",
        "performance" => "Performance.osexplain",
        "kokorovoice" => "bf_lily.pt",
        "eyes" => "Look-at-the-speaker.osexplain",
        "script" => "script.docx",
        _ => return Err("Unknown QA fixture".into()),
    };
    let dir = files::root(&app)?;
    fs::read(dir.join("inputs").join(name))
        .map(Response::new)
        .map_err(|e| e.to_string())
}
#[tauri::command]
pub fn qa_capture(app: AppHandle, request: Request<'_>) -> Result<(), String> {
    let InvokeBody::Raw(bytes) = request.body() else {
        return Err("Expected PNG".into());
    };
    if bytes.len() > 8_000_000 || !bytes.starts_with(b"\x89PNG\r\n\x1a\n") {
        return Err("Bad PNG".into());
    }
    let dir = files::root(&app)?;
    files::file(&dir.join(format!("capture-{}.png", files::number())), bytes)
}
