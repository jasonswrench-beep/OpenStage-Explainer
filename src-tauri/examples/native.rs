//! Windows benchmark only. Supply a directory from tests/frames.mjs.
//! Uses Capture's Media Foundation contract without requiring an Author installation.
#[cfg(not(windows))]
fn main() {
    eprintln!("The native comparison requires Windows.");
}

#[cfg(windows)]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    use std::{
        fs,
        io::{BufReader, Cursor},
        path::PathBuf,
        time::Instant,
    };
    use windows::{
        core::HSTRING,
        Win32::{Media::MediaFoundation::*, System::Com::*},
    };
    let dir = PathBuf::from(std::env::args_os().nth(1).ok_or("missing frame folder")?);
    let dest = dir.join("native.mp4");
    if dest.exists() {
        return Err("refusing to replace benchmark output".into());
    }
    let start = Instant::now();
    let wav = include_bytes!("../../fixtures/listen.wav");
    let mut pcm = Vec::with_capacity(wav.len() * 2);
    for value in wav[44..].chunks_exact(2) {
        pcm.extend_from_slice(value);
        pcm.extend_from_slice(value);
    }
    let manifest: Vec<usize> = serde_json::from_slice(&fs::read(dir.join("frames.json"))?)?;
    assert_eq!(manifest.len(), 450);
    unsafe fn sample(
        writer: &IMFSinkWriter,
        index: u32,
        data: &[u8],
        frame: i64,
    ) -> windows::core::Result<()> {
        let buf = MFCreateMemoryBuffer(data.len() as u32)?;
        let mut dest = std::ptr::null_mut();
        buf.Lock(&mut dest, None, None)?;
        // The locked buffer is allocated for this exact number of bytes.
        std::ptr::copy_nonoverlapping(data.as_ptr(), dest, data.len());
        buf.Unlock()?;
        buf.SetCurrentLength(data.len() as u32)?;
        let s = MFCreateSample()?;
        s.AddBuffer(&buf)?;
        let tick = |f: i64| f * 10_000_000 / 30;
        s.SetSampleTime(tick(frame))?;
        s.SetSampleDuration(tick(frame + 1) - tick(frame))?;
        writer.WriteSample(index, &s)
    }
    unsafe {
        CoInitializeEx(None, COINIT_MULTITHREADED).ok()?;
        MFStartup(MF_VERSION, MFSTARTUP_FULL)?;
        let writer = MFCreateSinkWriterFromURL(&HSTRING::from(dest.as_os_str()), None, None)?;
        let video = |out: bool| -> windows::core::Result<IMFMediaType> {
            let mt = MFCreateMediaType()?;
            mt.SetGUID(&MF_MT_MAJOR_TYPE, &MFMediaType_Video)?;
            mt.SetGUID(
                &MF_MT_SUBTYPE,
                if out {
                    &MFVideoFormat_H264
                } else {
                    &MFVideoFormat_RGB32
                },
            )?;
            mt.SetUINT64(&MF_MT_FRAME_SIZE, (1920u64 << 32) | 1080)?;
            mt.SetUINT64(&MF_MT_FRAME_RATE, (30u64 << 32) | 1)?;
            mt.SetUINT64(&MF_MT_PIXEL_ASPECT_RATIO, (1u64 << 32) | 1)?;
            mt.SetUINT32(&MF_MT_INTERLACE_MODE, MFVideoInterlace_Progressive.0 as u32)?;
            if out {
                mt.SetUINT32(&MF_MT_AVG_BITRATE, 4_000_000)?;
            } else {
                mt.SetUINT32(&MF_MT_DEFAULT_STRIDE, 7680)?;
            }
            Ok(mt)
        };
        let audio = |out: bool| -> windows::core::Result<IMFMediaType> {
            let mt = MFCreateMediaType()?;
            mt.SetGUID(&MF_MT_MAJOR_TYPE, &MFMediaType_Audio)?;
            mt.SetGUID(
                &MF_MT_SUBTYPE,
                if out {
                    &MFAudioFormat_AAC
                } else {
                    &MFAudioFormat_PCM
                },
            )?;
            mt.SetUINT32(&MF_MT_AUDIO_BITS_PER_SAMPLE, 16)?;
            mt.SetUINT32(&MF_MT_AUDIO_NUM_CHANNELS, 1)?;
            mt.SetUINT32(&MF_MT_AUDIO_SAMPLES_PER_SECOND, 44100)?;
            mt.SetUINT32(
                &MF_MT_AUDIO_AVG_BYTES_PER_SECOND,
                if out { 16000 } else { 88200 },
            )?;
            mt.SetUINT32(&MF_MT_AUDIO_BLOCK_ALIGNMENT, if out { 1 } else { 2 })?;
            if out {
                mt.SetUINT32(&MF_MT_AAC_AUDIO_PROFILE_LEVEL_INDICATION, 0x29)?;
            }
            Ok(mt)
        };
        let v = writer.AddStream(&video(true)?)?;
        writer.SetInputMediaType(v, &video(false)?, None)?;
        let a = writer.AddStream(&audio(true)?)?;
        writer.SetInputMediaType(a, &audio(false)?, None)?;
        writer.BeginWriting()?;
        let mut prev = usize::MAX;
        let mut rgba = vec![0; 1920 * 1080 * 4];
        for (i, id) in manifest.into_iter().enumerate() {
            if id != prev {
                let bytes = fs::read(dir.join(format!("{id}.png")))?;
                let mut reader =
                    png::Decoder::new(BufReader::new(Cursor::new(bytes))).read_info()?;
                let info = reader.next_frame(&mut rgba)?;
                assert_eq!(
                    (info.width, info.height, info.color_type, info.bit_depth),
                    (1920, 1080, png::ColorType::Rgba, png::BitDepth::Eight)
                );
                for pix in rgba.chunks_exact_mut(4) {
                    pix.swap(0, 2)
                }
                prev = id;
            }
            sample(&writer, v, &rgba, i as i64)?;
            sample(&writer, a, &pcm[i * 2940..(i + 1) * 2940], i as i64)?;
        }
        writer.Finalize()?;
        drop(writer);
        MFShutdown()?;
        CoUninitialize();
    }
    println!("450 frames in {:.3}s", start.elapsed().as_secs_f64());
    Ok(())
}
