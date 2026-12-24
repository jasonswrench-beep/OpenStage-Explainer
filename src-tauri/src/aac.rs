//! AAC sound for exported movies on a Mac. WebKit has no AudioEncoder before macOS 26,
//! so the editor sends the mixed sound here and Apple's own encoder compresses it.
//! One encoder at a time, like the export it belongs to.
use std::{ffi::c_void, ptr, sync::Mutex};
use tauri::{
    ipc::{InvokeBody, Request, Response},
    State,
};

#[repr(C)]
#[derive(Default)]
struct Format {
    rate: f64,
    id: u32,
    flags: u32,
    bytes_per_packet: u32,
    frames_per_packet: u32,
    bytes_per_frame: u32,
    channels: u32,
    bits: u32,
    reserved: u32,
}
#[repr(C)]
struct Buffer {
    channels: u32,
    bytes: u32,
    data: *mut c_void,
}
#[repr(C)]
struct Buffers {
    count: u32,
    first: Buffer,
}
// As Apple lays them out: a list's first buffer starts on an 8-byte boundary.
const _: () = assert!(std::mem::offset_of!(Buffers, first) == 8 && size_of::<Buffers>() == 24);
const _: () = assert!(size_of::<Format>() == 40 && size_of::<Packet>() == 16);
#[repr(C)]
#[derive(Default)]
struct Packet {
    start: i64,
    frames: u32,
    bytes: u32,
}
type Converter = *mut c_void;
type Supply = extern "C" fn(Converter, *mut u32, *mut Buffers, *mut *mut Packet, *mut c_void) -> i32;

#[link(name = "AudioToolbox", kind = "framework")]
extern "C" {
    fn AudioConverterNew(from: *const Format, to: *const Format, made: *mut Converter) -> i32;
    fn AudioConverterDispose(converter: Converter) -> i32;
    fn AudioConverterSetProperty(c: Converter, id: u32, size: u32, value: *const c_void) -> i32;
    fn AudioConverterGetProperty(c: Converter, id: u32, size: *mut u32, value: *mut c_void) -> i32;
    fn AudioConverterFillComplexBuffer(
        c: Converter,
        supply: Supply,
        user: *mut c_void,
        packets: *mut u32,
        out: *mut Buffers,
        described: *mut Packet,
    ) -> i32;
}

const fn code(text: &[u8; 4]) -> u32 {
    u32::from_be_bytes(*text)
}
const LINEAR: u32 = code(b"lpcm");
const AAC: u32 = code(b"aac ");
const FLOAT_PACKED: u32 = 1 | 8;
const BITRATE: u32 = code(b"brat");
const LARGEST: u32 = code(b"xops");
const PRIMING: u32 = code(b"prim");
const WAITING: i32 = code(b"wait") as i32; // Our own code: no more sound yet.
const MAX_PART: usize = 4 * 192_000;
const FAILED: &str = "This Mac could not compress the sound. Use Save Project to keep the editable lesson.";

/// The sound still to be read, and the piece the encoder is reading now.
#[derive(Default)]
struct Sound {
    waiting: Vec<f32>,
    read: usize,
    lent: Vec<f32>,
    ended: bool,
}

struct Encoder {
    id: u32,
    converter: Converter,
    largest: usize,
    sound: Box<Sound>,
}
// The converter is only used under the lock below, by one thread at a time.
unsafe impl Send for Encoder {}

#[derive(Default)]
pub struct Aac(Mutex<Slot>);
#[derive(Default)]
struct Slot {
    last: u32,
    encoder: Option<Encoder>,
}

extern "C" fn supply(_: Converter, count: *mut u32, out: *mut Buffers, _: *mut *mut Packet, user: *mut c_void) -> i32 {
    // The pointers are valid for this call. What is lent stays in place until the next one.
    let (sound, count, out) = unsafe { (&mut *user.cast::<Sound>(), &mut *count, &mut *out) };
    let take = (*count as usize).min(sound.waiting.len() - sound.read);
    sound.lent.clear();
    sound.lent.extend_from_slice(&sound.waiting[sound.read..sound.read + take]);
    sound.read += take;
    *count = take as u32;
    out.first.channels = 1;
    out.first.bytes = (take * 4) as u32;
    out.first.data = sound.lent.as_mut_ptr().cast();
    if take == 0 && !sound.ended {
        WAITING
    } else {
        0
    }
}

impl Encoder {
    fn new(id: u32, rate: u32, bitrate: u32) -> Result<(Self, u32), String> {
        if !(8_000..=48_000).contains(&rate) || !(16_000..=320_000).contains(&bitrate) {
            return Err(FAILED.into());
        }
        let from = Format {
            rate: rate.into(),
            id: LINEAR,
            flags: FLOAT_PACKED,
            bytes_per_packet: 4,
            frames_per_packet: 1,
            bytes_per_frame: 4,
            channels: 1,
            bits: 32,
            reserved: 0,
        };
        let to = Format { rate: rate.into(), id: AAC, frames_per_packet: 1024, channels: 1, ..Default::default() };
        let mut converter = ptr::null_mut();
        if unsafe { AudioConverterNew(&from, &to, &mut converter) } != 0 || converter.is_null() {
            return Err(FAILED.into());
        }
        let mut made = Self { id, converter, largest: 0, sound: Box::default() };
        if unsafe { AudioConverterSetProperty(converter, BITRATE, 4, ptr::from_ref(&bitrate).cast()) } != 0 {
            return Err(FAILED.into());
        }
        let mut largest = [0u32];
        let mut priming = [0u32; 2]; // Frames before the sound, then after it.
        if !made.get(LARGEST, &mut largest) || !(1..=65_536).contains(&largest[0]) || !made.get(PRIMING, &mut priming) {
            return Err(FAILED.into());
        }
        made.largest = largest[0] as usize;
        Ok((made, priming[0]))
    }

    fn get(&self, id: u32, value: &mut [u32]) -> bool {
        let mut size = size_of_val(value) as u32;
        let wanted = size;
        (unsafe { AudioConverterGetProperty(self.converter, id, &mut size, value.as_mut_ptr().cast()) }) == 0 && size == wanted
    }

    /// Every packet that is ready, each with its length before it.
    fn drain(&mut self) -> Result<Vec<u8>, String> {
        let mut all = Vec::new();
        let mut packet = vec![0u8; self.largest];
        loop {
            let mut count = 1;
            let mut described = Packet::default();
            let mut out = Buffers {
                count: 1,
                first: Buffer { channels: 1, bytes: self.largest as u32, data: packet.as_mut_ptr().cast() },
            };
            let user = ptr::from_mut(&mut *self.sound).cast();
            let said = unsafe {
                AudioConverterFillComplexBuffer(self.converter, supply, user, &mut count, &mut out, &mut described)
            };
            if said != 0 && said != WAITING {
                return Err(FAILED.into());
            }
            if count > 0 && described.bytes > 0 {
                let start = usize::try_from(described.start).map_err(|_| FAILED)?;
                let data = packet.get(start..start + described.bytes as usize).ok_or(FAILED)?;
                all.extend_from_slice(&described.bytes.to_le_bytes());
                all.extend_from_slice(data);
            }
            if said == WAITING || count == 0 {
                break;
            }
        }
        self.sound.waiting.drain(..self.sound.read);
        self.sound.read = 0;
        Ok(all)
    }

    fn encode(&mut self, sound: impl Iterator<Item = f32>) -> Result<Vec<u8>, String> {
        self.sound.waiting.extend(sound);
        self.drain()
    }

    fn finish(mut self) -> Result<Vec<u8>, String> {
        self.sound.ended = true;
        self.drain()
    }
}
impl Drop for Encoder {
    fn drop(&mut self) {
        unsafe { AudioConverterDispose(self.converter) };
    }
}

/// Starts an encoder. Returns its number and how many frames come out before the sound itself.
#[tauri::command]
pub fn aac_begin(rate: u32, bitrate: u32, slot: State<'_, Aac>) -> Result<(u32, u32), String> {
    let mut slot = slot.0.lock().map_err(|_| FAILED)?;
    let id = slot.last.wrapping_add(1);
    let (encoder, priming) = Encoder::new(id, rate, bitrate)?;
    slot.last = id;
    slot.encoder = Some(encoder); // An encoder left from a canceled export ends here.
    Ok((id, priming))
}

/// The encoder's number, then the sound as 32-bit floats.
#[tauri::command]
pub fn aac_part(request: Request<'_>, slot: State<'_, Aac>) -> Result<Response, String> {
    let InvokeBody::Raw(body) = request.body() else {
        return Err(FAILED.into());
    };
    let (id, sound) = body.split_first_chunk::<4>().ok_or(FAILED)?;
    if sound.len() % 4 != 0 || sound.len() > MAX_PART {
        return Err(FAILED.into());
    }
    let mut slot = slot.0.lock().map_err(|_| FAILED)?;
    let encoder = slot.encoder.as_mut().filter(|e| e.id == u32::from_le_bytes(*id)).ok_or(FAILED)?;
    encoder
        .encode(sound.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])))
        .map(Response::new)
}

/// The packets still held back. Nothing is returned for an encoder that already ended.
#[tauri::command]
pub fn aac_end(id: u32, slot: State<'_, Aac>) -> Result<Response, String> {
    let mut slot = slot.0.lock().map_err(|_| FAILED)?;
    let encoder = slot.encoder.take_if(|e| e.id == id);
    drop(slot);
    encoder.map_or(Ok(Vec::new()), Encoder::finish).map(Response::new)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn packets(mut data: &[u8]) -> Vec<usize> {
        let mut sizes = Vec::new();
        while let Some((n, rest)) = data.split_first_chunk::<4>() {
            let n = u32::from_le_bytes(*n) as usize;
            assert!(n > 0 && n <= rest.len());
            sizes.push(n);
            data = &rest[n..];
        }
        assert!(data.is_empty());
        sizes
    }
    #[test]
    fn every_second_of_sound_is_encoded() {
        for bitrate in [96_000, 128_000] {
            let (mut encoder, priming) = Encoder::new(1, 44_100, bitrate).unwrap();
            assert!((1..=4096).contains(&priming), "{priming}");
            let mut found = Vec::new();
            for second in 0..10 {
                let tone = (0..44_100).map(|i| ((second * 44_100 + i) as f32 * 0.0627).sin() * 0.4);
                found.extend(packets(&encoder.encode(tone).unwrap()));
            }
            found.extend(packets(&encoder.finish().unwrap()));
            let frames = found.len() * 1024;
            let wanted = 441_000 + priming as usize;
            assert!((wanted..wanted + 3 * 1024).contains(&frames), "{frames} for {wanted}");
            let rate = found.iter().sum::<usize>() * 8 / 10;
            assert!(rate > 8_000 && rate < bitrate as usize * 3 / 2, "{rate}");
        }
        assert!(Encoder::new(1, 44_100, 0).is_err());
    }
}
