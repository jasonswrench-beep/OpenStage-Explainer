# OpenStage Explainer 10E

Windows x64 internal preview, 0.10.5. December 16, 2026.

## What changed

| Stage | What to try |
| --- | --- |
| 10A | Choose Edit scene and Browse pictures. Select one of 46 original vector illustrations or search by name or subject. The 11 earlier names remain valid. Use the exact name in the visual column to override the automatic choice. |
| 10B | Play a lesson. A pencil traces individual outlines and color fills appear in sequence. In Advanced, select Reduced motion for finished pictures without tracing or character motion. The paused scene start shows the completed composition. |
| 10C | Use Presenter, Conversation, Feedback, Team, Listen or Speech. The two illustrated people use simple preset gestures. Conversation alternates on a timer. The mouth movements do not track speech sounds. |
| 10D | Try a short lesson on an unfamiliar subject. The editor suggests headings and pictures from English words and phrases and balances lines for the selected frame. Change the heading and picture independently. Review both before sharing. |
| 10E | Choose a starter lesson or paste a script. Make my video uses the default voice unless you choose a reader or speed. Listen to a sample before creating the lesson. To change a single scene, open Voice, speed and captions, preview the take and apply. |

## Verification

All 15 Node tests and both native tests passed. The tests exercise 46 explicit picture choices and 12 new subject examples, word order, caption rounding, title wrapping, project recovery and portable copies. A Windows WebView2 check also exercised a five-scene science lesson, a search for research, changing the first scene to another voice and speed, retaining the second scene's pace, undo, and square and portrait previews. This machine exposed three English voices through Windows. Other computers can have different choices. The application distributes no voices or external AI services.

The review setup verification extracted an application identical to the build output. Both binaries contain all ten sizes of the approved icon. The extracted application was tested with a separate writable portable data directory. The public speaking example was pasted as plain text with a custom lesson title and the installed Zira voice. Its nine pictures and headings were chosen automatically. Drafting took 5.03 seconds and saving took 8.62 seconds on this machine. The 22.67-second MP4 contains 680 frames at 1920 × 1080, 30 fps, and AAC audio. All 66 words matched the WebVTT and transcript. The editable copy reopened, and each stored voice recording matched its SHA-256 digest.

The original 120-word lesson produced 15 scenes in 3.97 seconds. The save took 12.08 seconds and produced 1,400 frames at 1080p30. The editable copy reopened. All 120 words matched the caption and transcript files and every recording matched its digest. The original lesson still produces generic headings in places, including two uses of “What do you think?”

## Boundaries

This is an unsigned Windows review build. Keep the earlier preview and back up projects before testing. New art names require 10E. Opening saved audio does not require the original voice. Choose an installed replacement to regenerate a line when the original voice is unavailable. Titles and pictures use local English rules. They can be generic or wrong. Word timing is estimated. Check captions, wording, credit and visual choices before distribution. The limits remain five minutes and 90 scenes.

No macOS validation, clean computer setup test, managed-school-device test or formal user study has been completed. The [pilot](Pilot.md) and reference hardware trials remain open before optional provider work. Do not infer low-end performance from the timings above. Keep using synthetic examples during the review. Distribution, media retention and signing checks remain open.

Setup SHA-256 `67F82E3D515ED8B519F6404761A8464F87433BF3A22DD04C79B84C64D534F6CE`

Application SHA-256 `50771561B4E4727A2D7C26CF71C62DE4960536031D2D853A6B0FAFCFA46FC03D`
