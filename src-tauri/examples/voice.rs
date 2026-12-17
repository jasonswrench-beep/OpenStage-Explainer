#[path = "../src/voice.rs"]
mod voice;
fn main() {
    let start = std::time::Instant::now();
    let data = voice::read("Listen first. Then repeat the concern.".into(), None, None).unwrap();
    assert_eq!(&data[..4], b"RIFF");
    println!("{} bytes in {:?}", data.len(), start.elapsed());
}
