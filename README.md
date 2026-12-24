# OpenStage Explainer

**Version 1.0.0 · Windows x64 and Apple silicon Mac · [Release notes](docs/release-notes/1.0.0.md)**

Turn a script or voice recording into an editable, narrated lesson. Choose a presenter and setting, adjust individual scenes, and export a captioned MP4 or an offline lesson ZIP.

## Try a lesson

1. Use a Windows x64 computer with Microsoft Edge WebView2. For a Mac, see [OpenStage Explainer for Mac](docs/Mac.md).
2. Run the per-user installer or extract the entire portable ZIP and open **OpenStage Explainer.exe**. Both packages include the examples and local video checker.
3. Choose **Try a sample** and **Preview lesson**. For the longer examples, expand **Quick start** at the top and choose **Open examples folder**. Use `Lesson.txt` to start from a script, or open `Olive/First-draft.osexplain` in the editor. Compare scene 10 with `Olive/Revised-lesson.osexplain`.
4. Choose **Save Project** to keep an editable copy. Choose **Export Video**, then **Check Video** to inspect the MP4, SRT, VTT and transcript together in Chrome or Edge. Listen to the result to check pronunciation and meaning.

[Quick start](docs/Quick-start.txt) · [Local data](docs/Preview-privacy.txt) · [Laptop test](docs/Laptop%20test.txt) · [Windows build and verification](docs/Windows.md)

## Put a prop in the scene

1. Select a scene and choose **Props** beside **Backgrounds**. Browse 61 illustrations and 24 classic tools, or search by name, setting or number.
2. Add **Service counter** (01), then **More props** and **Book stack** (18). The books start on the counter. Show **Artwork** to inspect an item alone or **In scene** to check the placement. Adjust **Size** and choose **Add to scene**.
3. In **Stage**, move the counter and books independently. Try bringing the books in from the left. To use your own transparent PNG, open **My media** and choose **Use as prop**. [Prop controls and compatibility](docs/Windows.md#working-with-props)

## Narration

The Windows package starts new scripts with **Heart**. Expand **Voice, speed and pronunciations** to change the narrator. **Hear a sample** plays a short line. **More voices** lets you compare 28 English Kokoro voices offline. Ten voices are included, with Michael as the initial second speaker in dialogue.

For an optional voice, choose **Download** to open the [official Kokoro files](https://huggingface.co/hexgrad/Kokoro-82M/tree/f3ff3571791e39611d31c381e3a41a3af07b4987/voices) in your browser. Select the downloaded `.pt` file with **Add voice files**, then choose **Use**. The local editor verifies each file. You can also select a system voice or bring your own recording. Saved audio continues to play on computers without the voice.

Open **Pronunciations**, type a word as it appears and enter how it should sound. For example, use **SQL** and **sequel**. Listen before saving. The list belongs to this project. It changes the affected generated speech and preserves your written text, imported sound and recordings.

## Prepare a lesson for students

- **Export Video** offers a poster, numbered scene images and asset credits. Enter a range such as `1, 3–5` and choose **Save these files only** to skip the movie.
- For learners, choose **Share as one lesson ZIP**. Extract all files together and open `lesson.html` offline. Include the editable project only for people who need the original assets and recordings.
- **Go to scene** appears with eight or more scenes. Keep editable backups for longer lessons. The [Windows guide](docs/Windows.md#longer-lessons) describes capacity, saving and export.

## Use it with OpenStage Author

Explainer works on its own. With OpenStage Author 1.3.0 or later, **Insert > Add explainer video** opens Explainer with the words from a slide, and **Save to Author** puts the captioned video on that slide. **Edit explainer video** reopens the same lesson later. See [Working with OpenStage Author](docs/Windows.md#working-with-openstage-author).

## Build from this checkout

Use Node.js 22.13 or later, npm, Rust with the MSVC x64 toolchain, Visual Studio C++ build tools, a Windows SDK and WebView2. Run in PowerShell from the repository root.

```powershell
npm ci
npm test
npm run desktop
```

The executable is `src-tauri/target/release/openstage-explainer.exe`. The speech runtime stays outside source control. A bare development build can use a separately installed OpenStage Avatar runtime or Windows speech. Follow the [Windows procedure](docs/Windows.md#prepare-the-windows-voice-pack) to stage the starter voices and verify both packages. Packages, exports, draft libraries and test recordings stay outside source control.

The desktop build stages `scene/stage.html` with the native bridge and close handler from `native/`. It verifies 52 included locations, 61 illustrations and their thumbnails, the bundled actor data and four example projects. It builds the offline checker from `tools/video-check/` with the same pinned Mediabunny version. The older sample in `src/` is retained for regression tests. Start the Windows executable to use the full editor.

## Where your work goes

Version 1.0.0 and previews from 0.95.0 on share the library at `%LOCALAPPDATA%\OpenStage\Preview 95\Library`. Exported files normally go under `Videos\OpenStage Explainer`. Keep separate copies of editable projects and their exports. Check earlier projects for edits applied to the wrong scene in Preview 94 or 0.95.0.

Choose **Recovery** beside a recent project to see which version changed a scene. **Open as a copy** creates an independent project with its media. If a file is damaged, use an earlier complete version or recover just the saved script. That draft can predate scene edits. See [recovering a lesson and changing versions](docs/Windows.md#recovery-and-rollback) before a rollback.

On a Mac the library is at `~/Library/Application Support/OpenStage/Explainer/Library` and exports go under `Movies/OpenStage Explainer`. See [OpenStage Explainer for Mac](docs/Mac.md).

## Project references

[Product brief](docs/OpenStage_Explainer_Product_Brief_v0.3.md) · [Development plan](docs/OpenStage_Explainer_Development_Plan.md) · [Pilot](docs/Pilot.md) · [Brand assets](docs/Explainer_Brand/README.txt) · [Dependencies](docs/Dependencies.md) · [License](LICENSE)

Earlier [Build 10F notes](docs/Build-10F.md) describe the previous Windows prototype and its retired setup utility.
