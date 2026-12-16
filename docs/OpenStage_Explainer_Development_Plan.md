# OpenStage Explainer

> A teacher pastes a lesson, selects Make my video, corrects a sentence and saves a captioned MP4. That entire experience must work offline on an ordinary laptop.

**Development plan v1.0**   /   December 16, 2026   /   Based on product specification v0.2

## What to build and when to move on

Use the five phases in the product specification. Each row names a working build someone can try. Release the standalone application at the end of Stage 3. Suite integration follows independently.

| Stage | Working build | Decision to advance |
|---|---|---|
| **0   Prototype** | Draw a spoken cue in sync on Windows and Mac. Export one scene. | Choose the renderer and offline voice after measuring both machines. |
| **1A   First video** | Paste 120 words and get a narrated, captioned lesson without setup. | Play the exported file offline. The words and visual sequence are correct. |
| **1B   Editor** | Correct a sentence or picture. Switch views, reopen and undo. | Preserve work across views and devices. Pass the novice and laptop tests. |
| **2   Optional AI** | Connect a provider, preview a proposed change and approve its cost. | Show that a failed or declined job leaves the local project usable. |
| **3   Release 1.0** | Install, create, revise and share on clean machines. | Pass accessibility, performance, privacy, signing and first-use tests. |
| **4   Suite update** | Reopen a video from Author and return a revised copy. | Keep course interactions intact and learner playback independent. |

## How to run the builds

Number working builds 01–18. Each one inherits all earlier tests. Archive a runnable build, the sample project, exported media, test results and unresolved issues. Mark a build passed only after its demonstration works. Estimate delivery dates after measuring the prototype.

> **First review.** Show the 15-second prototype from Build 03 and the complete beginner lesson from Build 06. The first checks motion and sound. The second answers whether a teacher can use the product.

## 02. Prove the video pipeline

> Start with a spoken phrase, a moving pen and a caption. A smooth preview counts only if the exported video shows the same action at the same time.

### 01   Establish a repeatable test

Create a standalone Tauri project with a TypeScript editor and Rust host. Use the approved spring green icon for the application, window and test installer. Give the app its own settings, working folder and project extension. Keep the prototype independent of an installed copy of Author.

Record “Listen first. Then repeat the concern.” Put a word marker on “repeat.” Create a 15-second scene with a curved SVG arrow, a title, narration and one caption track. Save expected event times alongside the fixture. Run the same fixture on both baseline machines.

### 02   Compare two export paths

| Candidate | Experiment | Reason to stop |
|---|---|---|
| Native Capture | Feed a bounded stream of frames to a test adapter. Measure memory, audio sync and encode time on both systems. | The existing interface forces 100 ms image steps and cannot accept a continuous stream without excessive overhead. |
| Web view encoder | Test the same frame clock through available web codecs. Use [Inkplainer Desktop](https://github.com/otabekoff/inkplainer-desktop) as a reference for camera and path behavior. | A target platform loses sound, requires a network service or cannot write a compatible MP4. |

Keep one scene renderer for preview and export. Prefer the simplest passing implementation. If the platforms need different encoders, hide both behind the same frame and audio interface. Check licenses, bundled assets and dependencies before reusing external code.

### 03   Deliver an offline proof

Test a CPU-capable, redistribution-cleared voice from a fresh install. Verify that no GPU pack, separate runtime or account is needed. Record time to first sound and peak memory. If the voice fails the laptop budget, compare a smaller voice before building the library.

> **Exit test.** Inspect 30 distinct positions in a one-second stroke at 1080p30. Keep the pen tip within three pixels of the path. Verify caption timing, intelligible audio and cancellation. Save both platform results and the encoder decision.

## 03. Make the first lesson effortless

> The first useful build should finish a real teaching task. Open directly to the lesson box and put Make my video beside it.

### 04   Save the lesson before processing it

Create a versioned project with ordered scenes, stable object and word IDs, original media, approved takes, relative paths, captions and an asset manifest. Keep editable words separate from recorded speech. Save after 15 seconds of inactivity, retain five checkpoints and recover the previous complete revision after interruption.

### 05   Produce a coherent draft locally

| Incoming material | What the application does automatically |
|---|---|
| Pasted script | Preserve wording and order. Split at paragraphs, sentences and natural pauses. Use a heading or short source phrase as the title. |
| Two-column script | Accept visual cue and voiceover columns. Keep each row together. Speak only the voiceover. Show unmatched directions as notes. |
| Lesson structure | Map steps, comparisons and definitions to purpose-built layouts. Pair familiar terms with local artwork. Use meaningful short text when an illustration would mislead. |
| Long or unfamiliar text | Split crowded cards before reducing type size. Keep names and numbers intact. Reserve caption space and check overflow. |

### 06   Complete the first video

Generate local narration one scene at a time. Let measured audio duration set scene length. Animate labels in order and hold the finished board long enough to read. Leave music off. Play the first ready scene while later scenes render. Show progress and allow cancellation.

Offer **Save video** with a 1080p MP4, matching WebVTT captions and a transcript. Include an option to put captions directly on the video. Show Play video and Show in folder after saving. Keep the editable source available under Recent projects.

> **Exit test.** Disconnect the network. Paste the test lesson in section 9 into a new installation and export it. Play it outside Explainer. Confirm all three steps appear in order, every sentence is audible and captions remain readable without opening Advanced.

## 04. Make the second draft just as easy

> A change to one sentence should cost the teacher one edit. Keep everything else that the teacher already approved.

| Build | What to implement | Demonstration |
|---|---|---|
| **07   Beginner corrections** | Scene cards with Change words, Change picture, Listen, Move, Undo and Restore. Offer local alternatives and automatic fitting. | Replace a picture and one sentence. Play the new take before accepting it. Restore both with undo. |
| **08   Record and align** | Record, import and retake. Accept WAV, MP3 and M4A where decoded. Add local word timing, pause estimates, pronunciation and manual correction. | Deny microphone access and import audio. Correct a caption spelling without re-recording or changing the sound. |
| **09   Visual styles** | Mix stroke drawing, raster masks, arrows, animated text, camera stops, still character poses and dialogue. Keep graphic credits. | Draw a diagram, continue it into a second scene and switch to a two-speaker example without changing projects. |
| **10   Advanced controls** | Add timeline, layers, precise anchors, audio levels, themes and aspect-ratio overrides. Keep the same project and undo history in both views. | Lock a cue, switch to Beginner, edit a different sentence, save and reopen. Return to Advanced and inspect the cue. |

### Regression test for a longer retake

In the 60-second speech lesson from specification section 11, replace “my classmates” with “first-year students.” Use a take 1.2 seconds longer. Ask the user to confirm a replacement highlight. With flexible timing, the next scene starts at 34.2 seconds and the total becomes 61.2 seconds. With locked timing, offer a choice before making any cut.

### Before adding AI

Run the laptop checks in section 8 and the first-time user study in section 9. If two participants seek Advanced for the same everyday task, change the default or move that task into Beginner. Retest the failed task with new users.

> **Exit test.** Save a portable copy. On the other platform, open it without keys or optional models. Edit a title, export again and verify unchanged speech and artwork. Retain the previous version if saving fails.

## 05. Add AI without creating a dependency

> Keep Local only as the default. A trainer can use a cloud service for the storyboard while keeping recordings, narration and final rendering on the laptop.

### 11   Connect providers by task

Add an optional AI services screen with masked keys, capability lists, Test, Replace and Forget. Keep credentials in the operating system vault. Offer session-only access. Bind each approval to a service, model, task and selection. Never send content on open, preview, save or export.

| Task | First implementation | Local path |
|---|---|---|
| Script and scene plan | OpenAI and Gemini adapters for structured drafts. | Built-in layouts, plus an optional local Ollama endpoint. |
| Speech and pictures | Optional OpenAI voice and image generation, approved separately. | Included narration, microphone, image import and local packs. |
| Timing and export | No paid provider required. | Audio analysis, manual cues and the Stage 0 renderer. |

### 12   Control cost and consent

Show the outgoing text or image, destination, expected charge, upper estimate and remaining budget. Reserve spending before concurrent jobs. Hold uncertain charges as pending. In strict mode, pause when pricing is unknown. Do not switch providers or repeat a paid call without permission.

Test a $0.70 budget with $0.621 already spent. Two $0.05 images would bring the project to $0.721. Offer one image or a local alternative and verify that no unauthorized request is sent.

### 13   Make every suggestion reversible

Let Help me write take a topic, audience and optional source notes. Show the script first. Produce editable scene data with source references, local asset choices and timing cues. Check schema, target IDs, locks and the revision number. Show the proposed change and let the author accept, reject or undo it.

> **Exit test.** Simulate failure after four of six scenes. Keep the four successes and finish locally. Test revoked credentials, invalid responses, denied consent, interrupted jobs and stale edits. Verify zero outgoing requests in Local only mode and no keys in portable files or logs.

## 06. Ship the standalone application

> Release only when a new user can install, create, correct and share a lesson without support. OpenStage Author and a dedicated GPU remain optional.

### 14   Finish the teaching materials

Deliver eight editable templates covering a definition, comparison, process, cause and effect, timeline, annotated screenshot, workplace dialogue and recap. Target six figures with four poses each, six backgrounds, 40 icons and two pen tips. Track rights and credits for every bundled item, including fonts, sounds and voices.

### 15   Check access, resilience and privacy

| Review | Required evidence |
|---|---|
| Accessible editing | Complete the core tasks by keyboard and with NVDA on Windows and VoiceOver on Mac. Check focus, labels, zoom, announcements and alternatives to dragging. |
| Learner outputs | Test MP4, VTT, SRT, visible captions, accessible HTML and plain transcripts, poster, board still and reduced-motion copy. Check speaker labels, descriptions and reading order. |
| Error recovery | Interrupt rendering and saving. Simulate a full drive, missing picture, moved project and unavailable voice. Preserve the prior export and show a useful recovery action. |
| Privacy and rights | Review data sent to each provider, secret storage, logs, temporary media and deletion controls. Complete notices, license inventory and security review before signing. |

### 16   Validate the release candidate

Apply the approved spring green play-bubble icon to the app, executable, shortcuts, installer and uninstall entry. Verify the installed icon at small sizes. Sign the Windows installer. Sign and notarize the Apple silicon application. Test installation, update, rollback and removal on clean machines. Preserve user projects.

Run the laptop and user tests again on the packaged candidate. Keep installers, checksums, a sample lesson, release notes, privacy notice and a one-page quick start together. Prepare the Hub tile and banner for publication.

> **Exit test.** A fresh installation passes offline creation and revision on both platforms. There are no unresolved defects involving data loss, unauthorized spend, missing speech or inaccessible essential controls. Mark 1.0 ready for release.

## 07. Connect to OpenStage Author

> The learner needs only a playable video and captions. The instructor can return to the editable project months later, even after moving the course.

### 17   Insert and reopen a video

Author launches the verified Explainer app with a job ID, source revision, stage size, optional theme and a private working folder. Return a manifest containing relative paths, file hashes, MP4, VTT, transcript, poster, duration and scene start times. Keep project source and unused recordings out of the learner package.

### 18   Replace media while preserving teaching decisions

| Situation | Behavior to verify |
|---|---|
| Teacher changes the explanation | Preview the duration change. Preserve the video object ID, position, size, descriptions, layers and triggers. Replace media and captions in one undoable action. |
| A longer take moves a quiz | Match the quiz to the original scene ID. Suggest the adjusted time. Ask before moving it and flag deleted scenes. |
| Source or app unavailable | Keep the existing video playable. Offer Locate source or Replace video. Never require a learner to install Explainer. |
| User cancels or a result is stale | Reject incomplete or mismatched results. Leave the course unchanged and remove temporary files safely. |

### Release proof

Open a course, edit a sentence, return, undo and repeat. Move it to a second computer. Play the published lesson with Explainer absent. Inspect the course archive for raw media, credentials and project source. Leave branching, quizzes and LMS tracking in Author.

### After the round trip works

Prioritize imported Capture and Avatar clips, animated data charts and Word storyboard review. Consider translation, Excalidraw import, additional providers and 4K only after the ordinary laptop tests still pass. Revisit priorities using pilot feedback.

> **Scope rule.** A delay in Author integration must not hold up a working standalone release. Preserve direct MP4 and caption import as the fallback.

## 08. Verify the ordinary laptop target

> These are proposed acceptance criteria. Record measurements from actual computers before making performance claims.

### Test machines and method

Use a four-core Windows 11 x64 laptop with 8 GB RAM, integrated graphics, SSD and a 1366 × 768 display. Repeat on an 8 GB Apple silicon Mac. Document hardware, OS, build, power mode and available disk space. Keep a browser and word processor open. Disconnect after setup.

Run each test three times on each machine with normal settings and repeat with hardware video encoding disabled. Retain the slowest result and the largest combined memory reading. Log the actual encoder so that silent fallback is visible.

| Measure | Proposed pass threshold | If it fails |
|---|---|---|
| Startup and editing | Ready to paste in 8 seconds. At least 95% of edits respond within 200 ms. | Defer optional models, reduce startup work and load only the current scene. |
| First draft | First scene playable within 15 seconds. Full 120-word draft ready in 90 seconds. | Generate speech per scene and cache approved results. Profile the slowest step. |
| Live preview | At least 15 fps, with no audio gaps or skipped teaching cues. | Lower preview detail to 540p, cache static layers and prioritize sound. |
| Final video | Three minutes at 1080p30 in nine minutes or less. Peak app and helper memory at or below 2 GB. | Bound frame queues and worker count. Keep final resolution and frame rate intact. |
| Extended project | Ten minutes and 60 scenes. No missing frames or crash. End drift below one frame. | Inspect time conversion, audio sample counts and retained buffers. Repeat after fixes. |

### Evidence to keep

Record each run with build ID, machine, input, acceleration setting, elapsed time, peak memory, sync error and outcome. Keep representative frames and the problem project for any failure. Use the same assets and narration across runs.

> **Stop condition.** A faster workstation cannot stand in for a failing baseline machine. If measurements miss the target, resolve the cause or explicitly revise the supported configuration before publishing it.

## 09. Can a beginner finish alone?

> Run this exercise after Build 10 and again on the packaged release candidate with fresh participants. Score the quality of the result as well as the time.

### Test lesson   /   120 words

A coworker says, “Nobody told me the deadline had changed.” Before you defend yourself, try three steps. First, listen. Let the other person finish, even if you think you know what happened. Second, paraphrase. You might say, “You planned around the original deadline and learned about the change this morning. Did I get that right?” Pause and give your coworker a chance to correct you. Third, agree on the next step. Ask, “Would a calendar update help us both keep track of changes?” Wait for an answer before making a promise. Now imagine you’re the coworker. Which response would make you more willing to speak up next time? Listen, paraphrase and agree on a next step. Try it with someone.

### Facilitator instructions

Recruit five teachers and five workplace trainers with no video-editing experience. Assign three in each group to Windows and two to Mac. Use fresh profiles and no network. Provide the text above and ask for a captioned video they could show tomorrow. Give no walkthrough. Log any hint as assistance.

| Task | Proposed release threshold |
|---|---|
| Create and play | At least 9 of 10 finish in ten minutes, including at least 4 of 5 per group. No setup, coaching or Advanced controls. |
| Make a correction | Ask for “calendar update” to become “calendar reminder” and a different picture. At least 9 of 10 save a revised copy in three more minutes. Preserve other scenes. |
| Return the next day | At least 8 of 10 reopen the lesson, change its title and save a new video unaided. Confirm the previous copy is recoverable. |
| Review output | Two reviewers independently score legibility, speech, caption accuracy, visual relevance and pacing. For at least 9 of 10 drafts, both must pass the same four or more criteria. |

### What to record

Use participant codes. Log elapsed time, help, missed controls, failed exports and where participants looked for an answer. Test imported audio and two-column scripts separately. A lost project, clipped sentence, hidden content or unauthorized request blocks release regardless of the score.

> **Decision.** Report how many completed each task and which design changes are required. Recheck failures with fresh participants. A help page alone does not resolve an interaction that repeatedly confuses users.
