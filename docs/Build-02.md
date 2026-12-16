# Build 02 · Windows export comparison

**16 December 2026. Internal development test on Windows x64.** Both candidates encoded 15 seconds at 1920 × 1080, 30 fps with H.264 video and mono AAC at 44.1 kHz. The frame clock drives a shared canvas drawing from the SVG path. The pencil follows arc length. The sample, two caption cues and title match Build 01.

| Measurement | Windows native test | WebView2 in app |
|---|---|---|
| Scope | Media Foundation, prepared PNG frames and WAV | Render, software-preferred WebCodecs, Mediabunny and disk save |
| Elapsed | 2.389 s excluding initial rasterization | 1.8 s including render and save |
| MP4 bytes | 1,581,864 | 934,872 |
| Frames / distinct positions at 4–5 s | 450 / 30 | 450 / 30 |
| Worst decoded pen error | 0.271 px | 0.241 px |
| Audio lag at 1.00, 3.35 and 4.00 s | 0 ms at all three cues | 0 ms at all three cues |
| Memory observation | 593 MiB process peak working set | Largest individual WebView process peak 305 MiB. Six separate process peaks add to 731 MiB, excluding the host. This is not a simultaneous or private-memory reading. |

The timing scopes differ. This is a functional comparison, not a general speed ranking. The initial save under the sandbox's app data path failed with access denied. Portable mode in a writable test directory passed. Normal mode targets Videos / OpenStage Explainer. The standard desktop path needs a clean-account check.

**Decision.** Use the WebView route on this Windows configuration. It shares the preview drawing function, avoids a separate native frame bridge and produced the smaller file. Build a native fallback if another target lacks AAC, produces bad timestamps or exceeds the hardware budget. No silent fallback or external encoder is bundled. The export loop awaits each submitted frame, but the completed MP4 remains in memory. Limit previews to five minutes and benchmark longer lessons before raising this limit.

The cancellation test stopped the first job and then completed a new export in the same session. No external page requests were seen during the export interval. This check does not measure all operating-system traffic. The output included two WebVTT cues and the transcript. The native benchmark uses its own adapter to the same Windows API and input contract as Capture. It does not run the slideshow scheduler or link to Author.

## Retest

1. Run npm ci and npm test. Build with npm run desktop. In the sample, choose Save video with visible captions. Inspect Lesson.mp4, Lesson.vtt and Lesson.txt together.
2. For the comparison run, serve the repository on loopback. From a local browser page import tests/frames.mjs and call frames(sink). Save each emitted base64 PNG under its integer ID with the .png extension. Save the returned number array as frames.json in the same empty directory.
3. On Windows run `cargo run --release --manifest-path src-tauri/Cargo.toml --example native -- FRAME_DIRECTORY`. The benchmark refuses to overwrite native.mp4. It holds one decoded bitmap and processes 1,470 mono samples per frame.
4. Run `python tests/measure.py native.mp4 Lesson.mp4` with actual paths. The script decodes 30 positions, compares the pen to the Bézier arc and cross-correlates the three speech onsets against the fixture. The tolerances are three pixels and one frame. Also inspect the caption track and listen on independent players.

Mac, representative 8 GB laptops, clean installation, independent listening and OS-level network isolation remain unverified. See [dependency notes](Dependencies.md).
