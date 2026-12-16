# Windows review record · Build 10

**16 December 2026.** This internal build integrates prototype work for Builds 02–10. The numbers describe the work included. They do not certify that every acceptance test passed. No signing, public release, user study or Mac validation has occurred.

## What was exercised

| Area | Evidence and limitations |
|---|---|
| 02 · Rendering | Both [encoder trials](Build-02.md) produced 450 frames at 1080p30 with AAC. The installed preview retest had 30 distinct positions over one second, maximum decoded pen error 0.271 px and zero measured offset at three voice onsets. Cancellation followed by a new save passed. |
| 03 · Local narration | Windows SpeechSynthesizer returned a WAV from a local voice. A standalone cold test took 0.93 s. No model files or GPU packages are distributed. No microphone or external service was needed for narration. The default voice and its use rights depend on the host. A clean-machine and redistribution review is pending. |
| 04 · Projects | Script saved before generation. Editor metadata includes stable scene and word IDs, relative WAV paths, SHA-256, selected take, captions and optional embedded pictures. Idle text saves use a 15-second delay. Rust tests retained five valid checkpoints and recovered after a corrupt newest file. Current takes survived portable copying. Tampering was rejected. |
| 05 · Drafting | The 120-word sample produced 15 scenes in order. Two-column tests kept directions and an unmatched visual out of spoken text. Title and picture selection is rule-based. The sample includes tailored heading rules. Review unfamiliar subjects manually. |
| 06 · First video | The extracted Windows app opened the sample, showed scene one after 1.16 s, and finished the draft in 3.56 s. Saving took 11.98 s. The 46.67 s result contained 1,400 H.264 video frames and mono AAC. All 15 audio windows contained sound. All caption words and the transcript matched the script. Frame sampling found no clipped sample headings after corrections. |
| 07 · Edits | Replaced words and art, auditioned the change, moved a scene, used undo and reopened from Recent. A later recording change preserved 14 of 15 take hashes. |
| 08 · Audio | Simulated microphone denial displayed import guidance. WAV import, independent caption correction, a 0.5 s hold and undo passed. Word starts are estimates from text and nearby pauses. No live microphone was used. MP3 and M4A depend on the system decoder and require separate verification. |
| 09 · Appearance | Tested an imported PNG and its credit, a dark theme, a portrait preview, reduced motion and an independent square MP4 with captions in a separate file. Templates use line drawings and simple compositions. The character and camera tools are limited to presets. |
| 10 · Advanced | Checked view switching, timeline selection, project copying and reopening in a second project. A longer take on a locked scene was rejected without cutting audio. Advanced controls cover word anchors, offsets, volume, holds, picture or text order and frame shape. Freeform multi-layer compositing is pending. |

## Performance and retest

A separate run repeated the script four times. It produced 480 words, 60 scenes, a 9.02 s draft and a 41.02 s save. Video duration was 186.667 s with 5,600 frames. AAC duration was 186.688 s. The largest single WebView process peak was 780 MiB. Individual process peaks are not a simultaneous measurement. These are one-machine observations. The 2 GB goal requires a separate controlled memory test. The five-minute application limit precludes the ten-minute stress test.

The reviewed machine ran Windows 10.0.26300 x64 with WebView2 159.0.4402.55. Tests used the folder installer’s verification path and a writable portable data directory. Eleven Node tests and two Rust tests passed. Page request observation showed no external requests during the recorded lesson runs. Physical network disconnection and a full operating-system network audit were not tested.

The initial sandbox denied a save under a system-managed path. The isolated portable path passed. Recheck the ordinary Videos destination, setup picker and clean account on a standard Windows laptop. Installed desktop icons and installer resources each contained all ten approved ICO images. The preview installer does not create shortcuts.

## Remaining decisions

Before enabling provider features, run the [first-use pilot](Pilot.md) and baseline device checks. Review audio intelligibility and lesson quality with teachers and trainers. Mac narration, cross-system reopening, clean install, signing, privacy review for retained takes and redistribution clearance remain open. The review build keeps local checkpoint and media files. Use synthetic material for testing.

Setup SHA-256 `01ba0addd1112df95f80cdf5812d4a27e7c4efbf0a39ed1a9becfe18714cafa2`

Application SHA-256 `08ca5e7077b8c34bdf883d90d9cb999e68de7a711b1f8933f412cd1d6c02962b`
