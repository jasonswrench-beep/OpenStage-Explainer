# OpenStage Explainer 1.0.0 for Windows

The two x64 packages contain the same editor, 52 locations, 61 illustrated props, 24 classic tools, four narrated projects, practice script, offline checker and license notices. The portable ZIP adds a guide and file checksums. The per-user installer checks for the WebView2 Runtime and stops with instructions if it is missing. Setup does not download a runtime.

## Using the build

Open **Quick start** on the new lesson screen for **Open examples folder** and **Check a video**. After exporting an MP4, **Check Video** opens the same tool in the default browser. If that browser does not support the video codecs, open `Check a video.html` in current desktop Chrome or Edge. Select all four files from a single export. Keep **My lesson** selected for ordinary projects.

For narrated tests use `Examples/03-minutes.osexplain` or `Examples/10-minutes.osexplain` unchanged, then select the matching reference. Their repeated scenes test duration and caption timing. Human review is still needed for speech quality and what appears on screen.

If you installed in the default location, enter `%LOCALAPPDATA%\OpenStage Explainer` in File Explorer to find the guides. The portable ZIP starts without an installer and normally uses the same local library. The separate `--portable` flag is for developers who need an isolated test library alongside the executable.

## Choose a narrator

Expand **Voice, speed and pronunciations**. **Heart** is the default for a new script. **Michael** is the initial second speaker in dialogue. **Hear a sample** plays a local recording at normal speed. The first custom reading loads the model and can take up to a minute. Slower and faster samples also use the model.

| Accent | Female voices included | Male voices included |
| --- | --- | --- |
| American English | Heart, Bella, Nicole, Sarah | Michael, Fenrir, Onyx, Puck |
| British English | Emma | George |

**More voices** lets you compare all 28 [English Kokoro voices](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) using the same short sentence. Select **Optional** to narrow the list. Choose **Download** to open the selected file on Hugging Face in your browser. The 18 optional files are about 0.52 MB each. Use **Add voice files** to import one or more original `.pt` files, then choose **Use**. You can transfer the files to an offline computer before adding them.

Added voices live in `Kokoro Voices` under your local library. Each must match a known English preset byte for byte. Adding a voice preserves the current selections. A saved lesson travels with its existing narration. To read changed words on a different computer, add the same voice there or choose another one in the scene editor.

If the editor shows only system voices, check that the entire `Kokoro` directory is beside the executable and start the editor again. A compatible local OpenStage Avatar installation also supplies Kokoro voices. It may offer a different selection.

### Pronunciations and playback

Kokoro loads locally while the editor opens. **Preview lesson** makes the first scene playable as the others finish. Cancel returns to your script. On this Windows build, the worker stays available for five minutes after its last request to speed up small retakes. The first request after an idle period can take longer.

Use **Pronunciations** in the new lesson form or in the editor. Under **In the script**, type a name, abbreviation or phrase. Under **Say it like**, enter the words or sounds you want to hear. With Heart, use `Q D A` to read the initials in `QDA` separately, or `qualitative data analysis` to expand the term. Choose **Listen** to check your voice, then **Save pronunciations** or press Ctrl + Enter. The project holds up to 128 entries. Matching ignores case, keeps words intact, prefers a longer phrase and runs once. The two fields allow 80 and 160 characters respectively.

A change regenerates only the affected synthesized lines. Captions, transcript and storyboard keep the written words. Imported audio and microphone takes keep their sound. If a voice is missing, install it or change the affected scene’s voice first. An edit that would move locked timing requires you to unlock that scene. Cancel leaves the previous readings and recordings in place. The editor supports Undo and Redo. Save an editable copy for use on another computer.

## Sharing a lesson

| Audience | What to choose in Export Video | How to open the result |
| --- | --- | --- |
| Learners | Share as one lesson ZIP, with the editable project unchecked | Extract the entire ZIP, then open `lesson.html`. Keep the media beside it. |
| Another author | Share as one lesson ZIP and Include editable project and its recordings | Extract the ZIP and open `source.osexplain` in this version of Explainer. |
| Someone making slides | Poster, scene images and credits, then Save these files only | Use `Poster.png`, numbered files such as `Scene-0003.png`, or `Credits.txt` from the new folder. |

For a poster, select the scene to use as a cover. For images enter `all` or a selection such as `1, 3-5`. Pictures use the video preset dimensions, the middle of each scene’s spoken interval and no subtitle overlay. You can also include them in a movie folder or ZIP. Credits group assets by scene and flag items needing attribution review. You can add a source, name or link for this export. Check the wording and permission to share each asset yourself.

## Longer lessons

With eight or more scenes, type the desired number in **Go to scene** and press Enter. Check timing, then use **Save Project** before a long export. The editor displays progress and, once there is enough information, an estimated time remaining. To stop while rendering, choose **Cancel**. A new attempt starts a fresh export.

The Windows editor supports projects beyond ten minutes and 90 scenes. The full mono 44.1 kHz floating-point mix, including pauses, must fit in 768 MiB (about 76 minutes). The other bounds include 4,096 scenes, 128,000 script characters, 16 MiB of project metadata, 512 MiB for a portable project and 8 GiB for a streamed movie. Memory, individual recording and media budgets, codecs and disk space can limit a project sooner. Allow extra disk space for a ZIP alongside the temporary movie and images. Split larger courses at natural topic boundaries. Keep an original backup when moving from an earlier version. Older previews can reject larger projects or omit pronunciation settings.

## Working with props

Select **Props** beside **Backgrounds**. The gallery puts items for the current included location first. Search for a name, an alternative term such as “hard hat”, a room or a number such as “OS-44”. Choose a category, save favorites or revisit recent choices. Use **Artwork** to inspect a cutout and **In scene** to preview its position and size. Use Down from the search field and the arrow keys in the grid. **Ctrl + Enter** adds the selection. Closing the gallery leaves the scene unchanged.

Choose **Add to scene** for the first item and **More props** for the next. Each scene holds up to six props. If a layout needs a presenter to display a prop, the preview shows that change before you accept it. You can still import a transparent PNG in **My media** and choose **Use as prop**.

- **Across** and **Depth** move the base on the floor. Larger depth values are closer to the viewer. **Lift** raises the object while preserving its depth.
- **Layer** can keep scenery behind everyone, keep an object in front, or let the floor positions determine which object is visible. Add a counter or desk first, then a small item. For example, **Book stack** (18) starts on **Service counter** (01). Each object remains independent. If you move the counter later, adjust the books with **Across**, **Depth** and **Lift**.
- **Size** uses the visible part of the image. Two states of the same object may need different sizes to line up. Compare the base and the lower corners before switching images.
- Choose **Entrance** and **Exit** independently. **From left** and **To right** bring in a cart and take it away. **Time per move** controls each trip. With reduced motion the prop stays in position while visible.

The project can hold 24 media entries with a combined 3 MB preview limit. Each imported PNG can use up to 12 MB. Full images, including props and backgrounds, share a budget of 32 images and 96 MB per project. Repeated instances of the same illustration use one media entry. **Save Project** includes the selected WebP artwork or your imported original. A reusable scene saved to the local shelf can use smaller previews. Keep the editable project for full resolution.

The gallery is available from 0.95.5 onward. Keep an earlier copy before adding image props or motion controls if you intend to return to a version before 0.95.4.

## Working with OpenStage Author

Author starts `openstage-explainer.exe --author <session folder>` and waits for it to close. In this mode the window takes the shape of the slide, leaves captions off the picture (Author keeps them as a separate track), hides choices that only apply to files on disk and changes **Export Video** to **Save to Author**. Opening Explainer from the Start menu is unchanged.

- The folder must be a fresh one that Author made under `%TEMP%\OpenStage-Explainer-Sessions`. Anything else is refused with exit code 2.
- An edited lesson keeps its scene ids, so Author can move questions and chapters with their scenes.
- The lesson is also saved in this library. If the same project has changed here since, the copy from Author opens as a separate project and neither is overwritten.
- The installer records its folder under `HKCU\Software\OpenStage\Explainer` (`Explainer Trial` for a build with another product name) and the uninstaller removes it. A portable copy is not registered, so Author does not find it.
- Author starts a signed release only. An unsigned build under another product name works with an Author trial built for that exact file: `python tools/build_installer.py --trial --explainer-exe <file>` in the Author repository.
- `src-tauri/author-bridge.json` is stamped into the program and carries the protocol number. The exchange itself is described in Author's `docs/explainer-integration.md`. Change both programs together.

## Recovery and rollback

1. Under **Recent projects** choose **Recovery**. Save times, scene counts and the changes between adjacent complete versions help identify the right one. The editor keeps up to five verified saves per lesson. **Latest complete** marks the newest version that passes the media checks.
2. Choose **Open as a copy** to create an independent project. Check the voice, setting and captions before exporting again. **Recover script only** creates a separate draft without recordings or scene edits. If all saves are unreadable, use **Open a project** with a backed-up `.osexplain` file.
3. Before a version change, close the app. Back up both `%LOCALAPPDATA%\OpenStage\Preview 95\Library` and the export folder. Also save an editable copy of each important lesson. During removal leave **Delete the application data** unchecked.
4. For an interactive downgrade choose **Uninstall before installing**. For an unattended rollback, run the installed version's registered uninstaller with `/S` first. Wait for its program directory, uninstall registration and shortcuts to disappear. If any remain, stop and inspect them. Then install the older package in the same account. Verify that both the library and exported files are unchanged.

The 0.95.3 setup blocks in-place unattended downgrades when it detects a newer registered release. Older installers keep their own behavior. In particular, running 0.95.1 with `/S` over 0.95.2 can report success but leave the four narrated examples, laptop test and video checker behind. Reinstall the matching newer version, uninstall it with data retained, then install 0.95.1. Do not delete an entire installation folder to fix this.

Version 1.0.0 installs beside **OpenStage Explainer Preview** instead of replacing it. Both use the same library and preferences. See [moving from the Preview](release-notes/1.0.0.md#moving-from-openstage-explainer-preview).

## 0.95.3 Windows test results

On December 21, 2026, the unsigned x64 build ran under a standard account on an offline Windows 11 Enterprise LTSC evaluation VM (24H2, build 26100.1742, WebView2 122.0.2365.106). Both test runs started from the same clean snapshot. All lessons and recordings were test data.

| Test | Observed result |
| --- | --- |
| Install and first launch | The installer added a per-user entry, a Start shortcut and a desktop shortcut. The installed program and 12 resources matched the release. The three-step guide, sample and preview controls were visible at 1280 × 800. The sample played with local narration. |
| Upgrade, remove and reinstall | Upgrading 0.95.2 to 0.95.3, removing it in Windows Settings with data retained and reinstalling preserved all 42 library files and 14 exported files. |
| Recovery | Restoring saves 5 and 3 produced independent projects. The recovered 15-scene export matched the revised lesson's decoded narration, caption files and transcript. Its re-encoded video differed slightly across 1,402 frames. |
| Interrupted save and missing audio | The editor flagged an unreadable save and identified missing narration in scene 1 of another save. After another uninstall and reinstall, the recovered draft reopened and produced a three-scene narrated video. |
| Rollback | The 0.95.2 wizard's uninstall-first option and a separate uninstall followed by 0.95.1 preserved all 77 library files and 21 exported files. No extra program files remained. Windows could still play the videos after removal. |
| Downgrade protection | With only the installed version entry temporarily set to 0.95.4, 0.95.3 setup returned code 2 in silent mode. The wizard disabled the in-place option. Cancelling it left the installed files unchanged. This test used simulated version metadata. |

An initial history check lost its connection during WebView startup. The repeat passed. Uninstall with data retained also kept the WebView profile and remembered install path. Separate hardware, accessibility and user trials remain open.

## Build and verify

Work in a fresh checkout on Windows x64 using PowerShell 7. Install the [build prerequisites](../README.md#build-from-this-checkout). Use a normal, writable workspace. A local English Windows voice is needed for the narration checks. Allow several GB for disposable trial data, the Rust target and the media outputs.

1. Run `npm ci` then `.\scripts\build-windows.ps1`. The script runs the editor tests, native tests and two release-mode compiles. It copies the QA executable before compiling the release without the QA feature. It verifies the embedded desktop page, modules, styles and photographs and checks the release for QA hooks. Use `-Offline` when the npm modules are installed and the locked Cargo dependencies are already cached.
2. For the integration suite, use Python 3.11 or later with NumPy, Pillow and python-docx, plus FFmpeg and ffprobe on PATH. Run `.\scripts\test-windows.ps1 -Offset 340`. The script uses disposable WebView2 profiles and the sample projects in this checkout. It starts the QA executable hidden, validates the result and keeps evidence in `review/`. Pick a fresh offset at least 100 higher for another run, or use `-VerifyOnly` to recheck existing output.
3. To exercise the player and browser checker as well, add `-WithBrowser`. Provide Playwright for Node and Chrome. Set `CHROME_PATH` if Chrome is outside its default Program Files location. Set `WINDOWS_KIT` to an extracted Windows folder to check its packaged HTML. Otherwise the suite uses the freshly generated checker.
4. Prepare the speech files below. Install 7-Zip and run `.\scripts\build-windows.ps1 -Package` without editing the tested code. Tauri may fetch its NSIS tools on first use. This bundles the compiled release, extracts the installer for comparison, checks the installation scope and resource filenames, creates the portable ZIP and reads every member back. Find the two packages and SHA-256 list under `release/`, with `unsigned` in their names. This step leaves your installed software alone.
5. For a signed release, commit everything, tag that commit `v` and the version, and repeat steps 1 and 4 from it with `.\scripts\build-windows.ps1 -Package -Sign <OpenStage Author>\tools\sign_windows.py`. That file says which account settings it needs. The step refuses an untagged or changed checkout. It signs the editor, a copy of the voice programs that nobody has signed, the uninstaller and Setup, and checks the results. Set `OPENSTAGE_SIGN_DRY_RUN=1` to rehearse it without signing. Those packages have `rehearsal` in their names.

## Prepare the Windows voice pack

Use Python 3.12 or newer and the reviewed Windows x64 OpenStage Avatar v70 runtime with its original sibling `Notices.json`. The build checks the whole speech tree and license file before staging. The runtime, weights and samples stay out of Git. Start with a fresh `ready` folder. The first two commands use all 28 voices to make local samples. The third stages just ten synthesis presets, the recordings and the CPU runtime under `ready/English96`.

```powershell
python scripts/kokoro_pack.py "X:\path\to\Frozen\Runtime"
python scripts/kokoro_samples.py
python scripts/kokoro_kit.py
python scripts/kokoro_guide.py
```

The staging step checks the original sources, swaps two ALBERT imports for a single-sequence English inference module, removes unused package trees and creates checked-hash bytecode using the bundled Python interpreter. It writes a new starter directory. Keep the original Avatar files and older starter directories separate.

To test a local build, set `OPENSTAGE_AVATAR_RUNTIME` to the absolute path of `ready/English96` for the process. For a packaged build leave the variable unset. A local copy of `Kokoro` alongside the executable takes precedence over a separate Avatar installation. A relative override disables discovery for fallback tests.

Run these checks on the paired QA build using a fresh trial number. The first step checks the ten voices and the 28 auditions, adds an optional British voice from the reviewed source, exercises the browser link without opening it, renders new lines and saves a project. The next two steps check persistence and playback with the speech runtime disabled.

```powershell
.\scripts\qa-run.ps1 -Step kokoro -Trial run-5101
.\scripts\qa-run.ps1 -Step kokororeturn -Trial run-5101
.\scripts\qa-run.ps1 -Step kokorosaved -Trial run-5101
```

Run `.\scripts\test-lesson-tools.ps1 -Offset 6110 -WithBrowser` for the Windows 0.96 tests. Use a fresh offset each time. This uses the speech kit and the dependencies from the integration suite. It checks the first playable scene, a retake after 45 seconds, cancellation, changed readings, editable reopens, selected PNGs, credit notes, offline ZIP playback and a 194-scene, 13-minute import and export. The longer test reuses recorded example material. It decodes the MP4 with FFmpeg and compares cue text, speech and timestamps. Set `AXE_PATH` to an installed axe-core package for the accessibility scans in `test-windows.ps1 -WithBrowser`. A separate opt-in native test writes a 194 MiB file and exercises seeking above the previous transport limit.

To compare the full CPU pack and the starter on one machine, run `python scripts/check-kokoro-speech.py`. It checks the WAV bytes for all 28 English voices plus six short and long lines at three speeds, including one optional British voice. It records the results in `review/kokoro-comparison.json`. Comparisons to prebuilt samples are reported separately because another processor may round differently.

Use `python scripts/kokoro_kit.py --verify` to recheck a staged set. Rebuild the samples and stage a fresh kit if the Python speech worker changes. The [dependency notes](Dependencies.md) include the model revision and attribution.

`npm test` is sufficient to stage the desktop assets and run the JavaScript suite. The production application and the offline checker do not require Python, FFmpeg or a development server. To review the deliberately fixed test projects and reference digests see [the example manifest](../tools/video-check/manifest.json) and [timing specifications](../examples/fixtures.json).

## What to verify before distribution

- Install on a disposable Windows 11 x64 profile. Confirm Start menu launch, voice selection, the two Quick start links, playback, close and recovery. Reopen the project and play the exported file outside the editor.
- Back up the test library. Check upgrade, rollback, removal and reinstall with actual installers. Confirm the library and previously exported copies stay intact. Isolated project interchange and installer extraction cover only part of this test.
- On the reference laptop run the [timing and memory checks](Laptop%20test.txt). Use the [pilot plan](Pilot.md) with new users. Record first-use findings separately from automated checks.
- Complete accessibility, privacy, asset rights, signing and distribution review. Keep internal packages and personal projects out of this repository.
