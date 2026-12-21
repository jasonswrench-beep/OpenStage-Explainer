# OpenStage Explainer for Windows

**Private preview 0.95.2 · Windows x64**

Turn a script or voice recording into an editable, narrated lesson. Choose a presenter and setting, adjust individual scenes, and export a captioned MP4 or an offline lesson ZIP.

## Try a lesson

1. Use a Windows x64 computer with Microsoft Edge WebView2. Choose an installed English voice for a new script or use a narrated example. The installer and portable ZIP are unsigned evaluation builds.
2. Run the per-user installer or extract the entire portable ZIP and open **OpenStage Explainer.exe**. Both packages include the examples and local video checker.
3. On the new lesson screen expand **Quick start** and choose **Open examples folder**. Use `Lesson.txt` to start from a script, or open `Olive/First-draft.osexplain` in the editor. Compare scene 10 with `Olive/Revised-lesson.osexplain`.
4. Choose **Save Project** to keep an editable copy. Choose **Export Video**, then **Check Video** to inspect the MP4, SRT, VTT and transcript together in Chrome or Edge. Listen to the result to check pronunciation and meaning.

[Quick start](docs/Quick-start.txt) · [Local data](docs/Preview-privacy.txt) · [Laptop test](docs/Laptop%20test.txt) · [Windows build and verification](docs/Windows.md)

## Build from this checkout

Use Node.js 22.13 or later, npm, Rust with the MSVC x64 toolchain, Visual Studio C++ build tools, a Windows SDK and WebView2. Run in PowerShell from the repository root.

```powershell
npm ci
npm test
npm run desktop
```

The executable is `src-tauri/target/release/openstage-explainer.exe`. For just the NSIS installer, run `npm run installer`. For the paired Windows tests, installer verification and portable ZIP use the [Windows procedure](docs/Windows.md). Packages, generated exports, local draft libraries and recordings made during testing stay outside source control.

The desktop build stages `scene/stage.html` with the native bridge and close handler from `native/`. It verifies all 52 included location photographs, the bundled actor data and four example projects. It builds the offline checker from `tools/video-check/` with the same pinned Mediabunny version. The older sample in `src/` is retained for regression tests. Start the Windows executable to use the full editor.

## Where your work goes

Preview 0.95.2 shares the Preview 95 library at `%LOCALAPPDATA%\OpenStage\Preview 95\Library` with 0.95.0 and 0.95.1. Exported files normally go under `Videos\OpenStage Explainer`. Keep separate copies of editable projects and their exports. Check earlier projects for edits applied to the wrong scene in Preview 94 or 0.95.0.

This is an internal preview. Use synthetic material. A clean-machine install, upgrade, rollback and uninstall still need testing. The Mac target is unverified for this version.

## Project references

[Product brief](docs/OpenStage_Explainer_Product_Brief_v0.3.md) · [Development plan](docs/OpenStage_Explainer_Development_Plan.md) · [Pilot](docs/Pilot.md) · [Brand assets](docs/Explainer_Brand/README.txt) · [Dependencies](docs/Dependencies.md) · [License](LICENSE)

Earlier [Build 10F notes](docs/Build-10F.md) describe the previous Windows prototype and its retired setup utility.
