# Windows preview 0.95.2

The two x64 packages contain the same editor, 52 locations, four narrated projects, practice script, offline checker and license notices. The portable ZIP adds a guide and file checksums. The per-user installer checks for the WebView2 Runtime and stops with instructions if it is missing. Setup does not download a runtime.

## Using the build

Open **Quick start** on the new lesson screen for **Open examples folder** and **Check a video**. After exporting an MP4, **Check Video** opens the same tool in the default browser. If that browser does not support the video codecs, open `Check a video.html` in current desktop Chrome or Edge. Select all four files from a single export. Keep **My lesson** selected for ordinary projects.

For narrated tests use `Examples/03-minutes.osexplain` or `Examples/10-minutes.osexplain` unchanged, then select the matching reference. Their repeated scenes test duration and caption timing. Human review is still needed for speech quality and what appears on screen.

If you installed in the default location, enter `%LOCALAPPDATA%\OpenStage Explainer Preview` in File Explorer to find the guides. The portable ZIP starts without an installer and normally uses the same local library. The separate `--portable` flag is for developers who need an isolated test library alongside the executable.

## Build and verify

Work in a fresh checkout on Windows x64 using PowerShell 7. Install the [build prerequisites](../README.md#build-from-this-checkout). Use a normal, writable workspace. A local English Windows voice is needed for the narration checks. Allow several GB for disposable trial data, the Rust target and the media outputs.

1. Run `npm ci` then `.\scripts\build-windows.ps1`. The script runs the editor tests, native tests and two release-mode compiles. It copies the QA executable before compiling the release without the QA feature. It verifies the embedded desktop page, modules, styles and photographs and checks the release for QA hooks. Use `-Offline` when the npm modules are installed and the locked Cargo dependencies are already cached.
2. For the integration suite, use Python 3.11 or later with NumPy, Pillow and python-docx, plus FFmpeg and ffprobe on PATH. Run `.\scripts\test-windows.ps1 -Offset 340`. The script uses disposable WebView2 profiles and the sample projects in this checkout. It starts the QA executable hidden, validates the result and keeps evidence in `review/`. Pick a fresh offset at least 100 higher for another run, or use `-VerifyOnly` to recheck existing output.
3. To exercise the player and browser checker as well, add `-WithBrowser`. Provide Playwright for Node and Chrome. Set `CHROME_PATH` if Chrome is outside its default Program Files location. Set `WINDOWS_KIT` to an extracted Windows folder to check its packaged HTML. Otherwise the suite uses the freshly generated checker.
4. For packaging, install 7-Zip and run `.\scripts\build-windows.ps1 -Package` without editing the checkout between steps. Tauri may fetch its NSIS tools on first use. This bundles the already compiled release, extracts the installer for comparison, checks the installation scope and resource filenames, creates the portable ZIP and reads every member back. Find the two unsigned packages and SHA-256 list under `release/`. No installer is run.

`npm test` is sufficient to stage the desktop assets and run the JavaScript suite. The production application and the offline checker do not require Python, FFmpeg or a development server. To review the deliberately fixed test projects and reference digests see [the example manifest](../tools/video-check/manifest.json) and [timing specifications](../examples/fixtures.json).

## What to verify before distribution

- Install on a disposable Windows 11 x64 profile. Confirm Start menu launch, voice selection, the two Quick start links, playback, close and recovery. Reopen the project and play the exported file outside the editor.
- Back up the test library. Check upgrade, rollback, removal and reinstall with actual installers. Confirm the library and previously exported copies stay intact. Isolated project interchange and installer extraction cover only part of this test.
- On the reference laptop run the [timing and memory checks](Laptop%20test.txt). Use the [pilot plan](Pilot.md) with new users. Record first-use findings separately from automated checks.
- Complete accessibility, privacy, asset rights, signing and distribution review. Keep internal packages and personal projects out of this repository.
