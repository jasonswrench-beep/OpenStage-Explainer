#[cfg(windows)]
pub fn read(text: String) -> Result<Vec<u8>, String> {
    use windows::{
        core::HSTRING, Media::SpeechSynthesis::SpeechSynthesizer, Storage::Streams::DataReader,
        Win32::System::WinRT::*,
    };
    if text.trim().is_empty() || text.len() > 4096 {
        return Err("Choose a shorter line of text.".into());
    }
    fn speak(text: &str) -> windows::core::Result<Vec<u8>> {
        let synth = SpeechSynthesizer::new()?;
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
    let result = speak(&text).map_err(|e| {
        format!("Windows could not read this line. Check your installed speech voice. {e}")
    });
    unsafe {
        RoUninitialize();
    }
    result
}

#[cfg(not(windows))]
pub fn read(_: String) -> Result<Vec<u8>, String> {
    Err("Local narration has not yet been enabled on this platform.".into())
}
