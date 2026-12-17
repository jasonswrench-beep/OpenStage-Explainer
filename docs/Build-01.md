# Build 01 · Active listening

**16 December 2026 · Internal Windows x64 preview · 0.1.0**

The Windows implementation and sample work on the development computer. The two baseline laptop runs remain open. This build makes no performance or release claim.

## Repeat the test

1. Start the app, choose **Reset sample**, then **Play**. At 1.00 s the first caption reads “Listen first.”
2. At 3.35 s the second caption reads “Then repeat the concern.” At 4.00 s the word “repeat” starts the arrow. It finishes at 5.10 s. Pause, use the 0:04 cue and replay that passage.
3. Hide captions with **CC**. The example at 7 s and the reflection at 10 s remain visible because they are teaching material. Let the lesson finish at 15 s and replay it.
4. Change the title and mute sound. Reopen the same app. Check the title, caption and mute preferences. Reset the sample.
5. Repeat without a connection on a four-core Windows 11 laptop with 8 GB RAM and integrated graphics, and an 8 GB Apple silicon Mac. Record OS version, display, available storage, power mode and time to first picture and sound. Keep a browser and a document open. Record audio and visual offsets independently.

## What ran

| Check | Result |
|---|---|
| Locked dependencies | npm installed the three Windows development packages from cache. Cargo compiled offline with four jobs. |
| Timeline tests | All three Node tests passed. They check selected frames on a 450-frame timeline, caption boundaries, audio length and the word onset. |
| Browser controls | Passed play, pause, jump, caption visibility, mute, edited title persistence, reset, end and replay in Chromium. Reviewed 1140 × 755 and 850 × 600 layouts. |
| Native app | Passed playback, pause, cue selection, caption text and completed SVG path in the actual Tauri WebView2 window. Repeated on the copy created by setup. Timing was checked programmatically. Perceived lip or speaker latency was not measured. |
| Windows branding | All ten icon images in the application and the review setup resources match the approved ICO bytes. |
| Review installer | Verified in a fresh temporary folder using the same extraction routine as the dialog. The installed program matches the build hash. Repeating the test against the same folder returned the overwrite guard code 2. |
| Standard NSIS setup | Blocked here by Windows error 623 during makensis startup after retrying with a local tool cache. Test on a clean Windows build machine. |
| Open checks | Interactive folder picker, Start menu, shortcuts, Hub, upgrade, removal, clean-account install, Mac, both baseline machines and independent listening checks. No signing, notarization or release. |

## Files and timing

The app uses the identifier `com.openstageauthor.explainer`. It seeds `projects/listen-01` in its own local application data directory at startup, without replacing existing files. The editable title and toggles use the app's WebView storage. The player always starts from the bundled content. Editing the seeded copy does not reload a new project.

Build 10F replaced the short sample recording with Heart, preserving the three timing marks. The following notes describe the original Build 01 recording.

The prototype `.osexplain` file is a JSON manifest next to a PCM WAV. The future portable ZIP format remains a separate milestone. The 22,050 Hz mono track uses short samples synthesized locally with Microsoft Zira Desktop and placed at 1.00, 3.35 and 4.00 seconds. The rest includes deliberate reading time. No voice model is included. The sample is for private testing pending the redistribution review. The expected checks use frame number, active step, caption index and path fraction. Index −1 means none.

For each render, the shared timing function reads audio time. It never advances by counting screen redraws. At 30 fps the zero-based marker is frame 120, sample 88,200. The fixture pins the recording with SHA-256. The host writes no keys or microphone recordings.

## Build record

Windows 10.0.26300 x64, WebView2 159.0.4402.55, Node 24.23.0, npm 11.21.3, TypeScript 5.9.3, Rust 1.99.0 and Tauri 2.13.0. See both lockfiles in this commit. The packaged executable came from the release compilation of the NSIS attempt. The branded review installer embeds it directly and verifies its digest on extraction. It does not register a system uninstaller or create shortcuts.

| Private artifact | SHA-256 |
|---|---|
| Application | `4af28daf93e6bc88c56b21182d24632441c2e50b85d619cf7936a5487b898356` |
| Review setup | `fb7a8320d960b50a0a7b2b0cd3984ecd99f5a8742991c0628ceb1aaca1cf6ef4` |

For an unattended packaging check, run the review setup with `--verify` and an absolute, unused temporary folder path. Compare the extracted executable’s hash to the build. Repeat using the same path and expect exit code 2.

**Build 02** compares native and WebView export paths against this fixture. Preserve the preview clock, compare the marker and captions in the encoded file, and report peak memory and encode time. The current app has no MP4 export.
