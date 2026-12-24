# OpenStage Explainer 1.0.0 for Mac

For Apple silicon Macs with macOS 13.3 or later. Open the `.dmg`, drag **OpenStage Explainer** into Applications and open it. The [quick start](Quick-start-mac.txt) and [local data](Local-data-mac.txt) guides are also inside the app: **Quick start > Open examples folder** copies them, with the examples, to `Movies/OpenStage Explainer/Examples`.

## What differs from Windows

- Lessons and narration work the same way, with the ten included Kokoro voices, the other 18 as downloads, and your own recordings. The voices that come with macOS are not used.
- Explainer and OpenStage Author do not open each other on a Mac. Export the video and add it to a slide.
- The library is at `~/Library/Application Support/OpenStage/Explainer/Library`.
- The keyboard shortcuts use Command. The list inside the editor still says Ctrl.
- Before macOS 26, WebKit can compress video but not sound. There Apple's own encoder does it (`src-tauri/src/aac.rs`, `native/macSound.js`).
- WebKit labels the colors of its video as full range although it writes video range. `native/macVideo.js` corrects the label from the video itself, so the movie is not dim.

## How it is built

GitHub's Mac builds it: [.github/workflows/mac.yml](../.github/workflows/mac.yml), which says when it runs, what it signs and which secrets it uses. `scripts/mac_app.py` makes the voice kit from fixed files with known SHA-256 values, signs it, and checks the finished app. `scripts/qa_mac.py` runs the editor's own tests in its real window. The captures and an exported lesson stay on the run's page for three days.

The voice kit holds the same model, voices and offline changes as the Windows kit. Its Python packages are in `scripts/voice-requirements-mac.txt`. eSpeak and its helper are left out because they are under the GNU GPL. `voices/kokoro_pipeline.py` is Kokoro 0.9.4's pipeline with the offline spelling change, under the Apache License 2.0. `voices/previews` holds the recorded samples of all 28 voices.

A signed test build comes from pushing a branch named `mac-test/` and a name, or from **Actions > Mac app > Run workflow** once the workflow is on `main`. With a release tag typed in, that run attaches the `.dmg` to the tag's draft release. It never publishes one.

## Not checked yet

Nobody has used it by hand on a Mac: microphone recording, VoiceOver, Intel Macs (not supported) and macOS versions other than the one on GitHub's Mac.
