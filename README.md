![OpenStage Explainer. Turn a script or voiceover into an animated video.](docs/Explainer_Brand/OpenStage_Explainer_Banner.svg)

# OpenStage Explainer

**Build 10F · Windows x64 internal preview · 0.10.6**

Paste a script or choose **Try a sample**, then select **Make my video**. The first scene becomes playable while the remaining scenes are narrated. Select a scene to change its words, picture, recording or caption. Choose **Save video** for an MP4, WebVTT captions and a transcript. Use **Save project copy** for an editable .osexplain file containing the current takes.

Beginner includes three short starter lessons and a searchable gallery of 46 drawings. Use **Choose a voice and speed** to sample local voices. When a compatible OpenStage Avatar runtime is configured, Heart is preselected and Michael is available. Otherwise choose an installed Windows voice. Zira has been removed from new voice choices. Each scene can have its own reader or a recorded take. The on-screen heading, captions and spoken script are independently editable.

The default Beginner view includes drafting, corrections and export. Switch to Advanced to adjust picture timing, scene holds, volume, aspect ratio and motion. Both views share a project. The sample renderer uses the installed Windows voice and local layouts. No account, Author installation, API key or provider service is required.

## Build on Windows

Use Node 22.13 or later, Rust stable with the Windows MSVC target, the Visual Studio C++ build tools, Windows SDK, WebView2 and an installed Windows speech voice. The preview was exercised with Node 24.23.0 and Rust 1.99.0.

```sh
npm ci
npm test
cargo test --manifest-path src-tauri/Cargo.toml --release --features custom-protocol --locked --bin openstage-explainer
cargo build --manifest-path src-tauri/Cargo.toml --release --features custom-protocol --locked
node scripts/review-setup.mjs
```

Open src-tauri/target/release/openstage-explainer.exe. The final command uses Windows .NET Framework 4.x to produce an unsigned folder installer. It verifies the embedded application and never overwrites a previous installation. The standard NSIS target remains experimental on the development machine. Signing and update integration are pending.

Normally projects are in local app data under com.openstageauthor.explainer/projects. Exports go to Videos/OpenStage Explainer, or local app data if a Videos directory cannot be resolved. For isolated QA use `--portable` in a writable directory. Project and export data will be saved in Explainer Data beside the executable. Browser preferences use WebView storage. No personal recordings should be committed.

## Project guide

- [Build 10F narration](docs/Build-10F.md)
- [Build 10E changes and verification](docs/Build-10E.md)
- [Build 10 test notes and open checks](docs/Build-10.md)
- [Windows walkthrough](docs/Start-here.txt) and [first-use test](docs/Pilot.md)
- [Export comparison](docs/Build-02.md) and [dependencies](docs/Dependencies.md)
- [Original fixture](docs/Build-01.md) and [expected events](fixtures/expected.json)
- [Product brief](docs/OpenStage_Explainer_Product_Brief_v0.3.md) · [PDF](docs/OpenStage_Explainer_Product_Brief_v0.3.pdf) · [One-page spec](docs/OpenStage_Explainer_Spec_Sheet.pdf)
- [Development plan](docs/OpenStage_Explainer_Development_Plan.md) · [Brand kit](docs/Explainer_Brand/README.txt)

The prototype is for internal review. The 15-second sample is separate from the versioned lesson editor. Its Build 01 JSON fixture is not a portable ZIP. The standard portable copy contains project.json and approved WAV takes only. See the [Apache 2.0 license](LICENSE) and dependency notes before distribution.
