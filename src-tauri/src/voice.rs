#[cfg(windows)]
pub fn read(text: String, voice_id: Option<String>, pace: Option<f64>) -> Result<Vec<u8>, String> {
    use windows::{
        core::HSTRING, Media::SpeechSynthesis::SpeechSynthesizer, Storage::Streams::DataReader,
        Win32::System::WinRT::*,
    };
    if text.trim().is_empty() || text.len() > 4096 {
        return Err("Choose a shorter line of text.".into());
    }
    fn speak(text: &str, id: &str, pace: f64) -> windows::core::Result<Vec<u8>> {
        let synth = SpeechSynthesizer::new()?;
        if !id.is_empty() {
            let installed = SpeechSynthesizer::AllVoices()?;
            let mut found = false;
            for i in 0..installed.Size()? {
                let v = installed.GetAt(i)?;
                if v.Id()?.to_string() == id {
                    synth.SetVoice(&v)?;
                    found = true;
                    break;
                }
            }
            if !found {
                return Err(windows::core::Error::new(
                    windows::Win32::Foundation::E_INVALIDARG,
                    "Select a voice installed on this computer.",
                ));
            }
        }
        if pace != 1.0 {
            synth.Options()?.SetSpeakingRate(pace.clamp(0.75, 1.25))?;
        }
        let stream = synth
            .SynthesizeTextToStreamAsync(&HSTRING::from(text))?
            .join()?;
        let size = stream.Size()?;
        if size > 32 * 1024 * 1024 {
            return Err(windows::core::Error::from(
                windows::Win32::Foundation::E_INVALIDARG,
            ));
        }
        let reader = DataReader::CreateDataReader(&stream.GetInputStreamAt(0)?)?;
        let n = reader.LoadAsync(size as u32)?.join()?;
        let mut data = vec![0; n as usize];
        reader.ReadBytes(&mut data)?;
        Ok(data)
    }
    unsafe {
        RoInitialize(RO_INIT_MULTITHREADED).map_err(|e| e.to_string())?;
    }
    let result = speak(
        &text,
        voice_id.as_deref().unwrap_or(""),
        pace.unwrap_or(1.0),
    )
    .map_err(|e| {
        format!("Windows could not read this line. Check your installed speech voice. {e}")
    });
    unsafe {
        RoUninitialize();
    }
    result
}

#[cfg(not(windows))]
pub fn read(_: String, _: Option<String>, _: Option<f64>) -> Result<Vec<u8>, String> {
    Err("Local narration has not yet been enabled on this platform.".into())
}

#[cfg(windows)]
pub fn available() -> Result<Vec<(String, String, String)>, String> {
    use windows::{Media::SpeechSynthesis::SpeechSynthesizer, Win32::System::WinRT::*};
    unsafe {
        RoInitialize(RO_INIT_MULTITHREADED).map_err(|e| e.to_string())?;
    }
    let result = (|| -> windows::core::Result<_> {
        let voices = SpeechSynthesizer::AllVoices()?;
        let mut rows = Vec::new();
        for i in 0..voices.Size()? {
            let v = voices.GetAt(i)?;
            rows.push((
                v.Id()?.to_string(),
                v.DisplayName()?.to_string(),
                v.Language()?.to_string(),
            ));
        }
        Ok(rows)
    })();
    unsafe {
        RoUninitialize();
    }
    result.map_err(|e| e.to_string())
}
#[cfg(not(windows))]
pub fn available() -> Result<Vec<(String, String, String)>, String> {
    Ok(Vec::new())
}
