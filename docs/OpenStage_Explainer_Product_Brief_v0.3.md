# OpenStage Explainer

![OpenStage Explainer. Turn a script or voiceover into an animated video.](Explainer_Brand/OpenStage_Explainer_Banner.png)

**Product brief v0.3**   /   December 16, 2026   /   Standalone application / Target release 1.0

Teachers and trainers paste a lesson, select **Make my video**, correct a sentence and select **Save video**. A first-time user can finish without a tutorial.

| Decision | Proposed specification for the standalone release |
|---|---|
| Default experience | Beginner covers the whole workflow. Advanced exposes detailed controls over the same project. Both have the same output quality. |
| Material in | Pasted words, a two-column visual and voiceover script, a recording, a template or a blank board. Optional Help me write starts from a topic. |
| What it makes | Editable whiteboard drawings, illustrated scenes, animated labels and diagrams. Mix scenes freely. Preserve approved work when a sentence changes. |
| Files out | 1080p MP4 at 30 fps, WebVTT captions and a transcript. Also offer SRT, visible captions, a reduced-motion copy and teaching stills. |
| Cost and privacy | Free desktop app under the proposed Apache 2.0 license. No account, watermark, quota or required AI charge. Optional services use the author’s own keys and direct billing. |
| Hardware target | Four-core Windows 11 laptop with 8 GB RAM and integrated graphics. Also test an 8 GB Apple silicon Mac. Include an offline voice. |
| Release sequence | Builds 01–10 prove the local workflow. Builds 11–13 add optional AI. Builds 14–16 prepare version 1.0. Builds 17–18 connect Author. |

> **Release standard.** At least nine of ten first-time users must create and play a captioned lesson in ten minutes without coaching or Advanced controls. This and all performance figures are targets awaiting prototype and pilot evidence.

## 02. Product identity and artwork

> Use the same name, spring green play bubble and navy tile on the download page, installer, desktop, Hub and application window.

![Spring green play bubble on the OpenStage navy tile](Explainer_Brand/PNG/256x256.png)

### Production artwork

| Element | Production guidance |
|---|---|
| Product name | OpenStage Explainer. Use the category ANIMATION and the tagline “Turn a script or voiceover into an animated video.” Keep OpenStage Capture distinct from this animation tool. |
| Color | Spring green #48E999. Use #65F6AD to #21DC87 for the symbol gradient and #102037 to #0B172A for the rounded navy tile. |
| Icon | Use the 1024 × 1024 SVG master. Small PNGs have heavier strokes through 32 px. Use the ICO for Windows and ICNS for Mac. |
| Banner | Use the 1280 × 640 outlined SVG for predictable lettering. Edit the separate text version with Nimbus Sans or Arial. PNGs include a 2560 × 1280 option. |

Use #FFF9ED for the banner title and #CCD6E5 for supporting text. Keep the theater mark in full color and preserve the rainbow rule. Use the green accent for the title underline, category label and marker.

Image description. A spring green speech bubble frames a play button on a rounded navy tile. The banner uses the Suite theater mark and rainbow rule.

## 03. How to use this brief

> This document brings together the product specification, the 18-build development plan, the approved artwork and the competing proposals for the first release.

| Sections | Use them to answer |
|---|---|
| 01–03   Product | What are we making, who needs it and which labels appear in the application? |
| 04–08   Experience | What can a first-time user do? What changes in Advanced? How does a revised lesson behave? |
| 09–17   Requirements | How do narration, drawing, optional AI, costs, saving, rendering and accessible delivery work? |
| 18–24   Delivery | What does each build add? What must work before moving to the next stage? |
| 25–26   Test protocols | What evidence would establish that the app works on modest hardware and that first-time users succeed? |
| 27–29   Scope decisions | Where did the 33 original requirements land? Which features remain candidates for later releases? |
| 30–34   Research | What did the market, repository survey and OpenStage code review contribute? |
| 35–36   Build notes | How do we apply the brand assets, verify packages and hand off a reproducible build? |

### Labels that should stay consistent

Use **Beginner** and **Advanced** for the two editor views. Use **Local only** for the privacy setting. Switching views never changes privacy, visual style, account access or output quality. A style describes how a scene looks. A stage is a delivery milestone. A build is a numbered demonstration.

### Which decisions take precedence

This brief consolidates specification v0.2, the alternative functional requirements and development plan v1.0. The comparison in sections 27–29 preserves earlier ideas, flags deferred work and explains the proposed resolution of conflicts. Those sections distinguish planned capabilities from verified behavior.

> **Reading a build number.** Stage 1 has two checkpoints, 1A and 1B. Build 06 proves that an instructor can finish a first video. Build 10 proves they can change it. Build 16 is the standalone release candidate. Build 18 completes the Author handoff.

## 04. Paste a lesson and make a video

> The home screen asks for one thing, the material to explain. It opens ready to type. A new user can try an example without preparing anything.

**Beginner layout.** The view switch sits above the lesson box. Try a sample, Record my voice and Open a file are secondary actions. Make my video is the primary button.

### E01   Make a first draft

**Start.** Paste a script or lesson notes. An optional two-column table accepts visual cues and voiceover. Provide Record my voice and Open a file for existing material. Use an installed local voice by default. The author can switch voices after listening.

**Make my video.** Build a playable first cut with no setup questions. Show the first ready scene as soon as possible. Continue preparing the rest in the background. Show progress by scene, offer Cancel and keep the source material.

**Review.** Show a player and a row of numbered scene cards. Each card has a short label, a thumbnail and its spoken sentence. Offer Change words, Change picture, Listen and Undo. Make the whole video playable without visiting individual cards.

**Save video.** Default to a named 1080p MP4 with captions and transcript beside it. Offer a single-file copy with visible captions. Remember the folder, show progress and finish with Play video and Show in folder. Keep the editable project saved automatically.

> **Zero-setup requirement.** Include a redistribution-cleared offline voice with the base installation or provision one in the school deployment. Verify playback on a clean machine. The optional GPU pack, speech recognition and local language models cannot block the pasted-script path.

## 05. Good results without design decisions

> A useful first draft needs careful defaults. The application takes responsibility for layout, pacing and legibility even when the teacher accepts every suggestion.

### E02   How the offline draft works

| Input or problem | Default behavior without a cloud service |
|---|---|
| Pasted prose or notes | Keep the original wording. Split at paragraphs, sentences and list items. Use the first heading or a short source phrase as the title. Offer rewriting separately. |
| Steps, contrasts or definitions | Map numbered steps to a sequence, paired items to a comparison and terms to labeled cards. Use a consistent theme and vary layouts with purpose. |
| No suitable illustration | Search curated local icons by topic and synonyms. If the match is weak, animate a short phrase or a diagram made from the supplied labels. Never insert an unrelated stock image. |
| Long text or a narrow screen | Break at a sensible phrase boundary. Split a crowded card before shrinking type. Keep caption space clear, preserve names and numbers, and avoid cutting text at the frame edge. |
| Voice and timing | Use measured speech length. Reveal one idea at a time, leave time to read the final state and default to restrained motion. Start with music off. |

### E03   One change at a time

**Change picture** offers three ready-to-use alternatives and Use my picture. Fit the chosen asset automatically. **Change words** plays a revised sentence before applying it. If a cue loses its anchor, propose a sensible replacement with Play and Keep buttons. Preserve the prior take and allow one-click undo.

**Fix for me** previews a specific repair, such as splitting an overflowing sentence. Show plain-language messages with an action. For example, “This picture is missing. Choose another picture or use a title card.” Never substitute facts or mark unreviewed captions as checked.

> **Example.** A trainer pastes “Listen. Repeat the concern. Agree on the next step.” The draft speaks the three lines, reveals three labeled steps and holds the complete sequence at the end. No illustration service or animation choices are required.

## 06. Switch views without losing work

> A visible Beginner / Advanced switch changes the controls around the video. It never converts a file, rewrites a scene, starts a paid job or changes the finished picture.

**Advanced layout.** Place scene cards on the left, a live canvas in the center and the selected cue on the right. Put the transcript and timing controls along the bottom.

### E04   Advanced view

**What appears.** Add the editable timeline, waveform, layers, exact word cues, camera controls, detailed styling and audio mixer. Show format, language and theme overrides here. Keep familiar actions such as Change words, Change picture, Play and Save video available in both views.

**What stays.** Carry the playhead, selected scene, draft changes, undo history, captions and locked objects across the switch. Remember the preferred view for this person on this computer. A colleague opening the same file starts in their own preferred view, with Beginner as the default.

**When an edit affects custom work.** If a simpler action would overwrite manual timing, show a preview and offer Keep my timing, Use suggested timing or Cancel. Preserve the earlier version. A beginner can fix the problem without opening the timeline.

**What belongs in both.** Allow review of captions and visual descriptions, changing the voice, choosing a different look, replacing a picture, reordering scenes and making a reduced-motion video. Put optional paid services under Settings and keep them off by default.

> **Switching test.** In Advanced, pin a cue to a spoken phrase. Switch to Beginner, correct an unrelated sentence, save and reopen. Switch back. The cue, layers and output settings must survive. Every drag action must have a keyboard alternative.

## 07. Four ways to explain an idea

> Choose a look for one scene or let the application choose throughout. The same script, timing, captions and undo history work across all four approaches.

| Scene style | Beginner can create | Advanced can adjust |
|---|---|---|
| **Whiteboard** | A hand draws the parts of a diagram as the speaker names them. | Path order, duration, masks, pen position, pauses, camera stops and board continuity. |
| **Animated Scenes** | Two coworkers take turns speaking in a familiar setting. The active speaker changes pose. | Position, baseline, framing, speaker assignment, pose, expression and the timing of each change. |
| **Motion Graphics** | A numbered process, moving labels, highlighted terms or a side-by-side comparison. | Grouping, alignment, entrances, exits, timing, easing, path direction and theme overrides. |
| **Mixed Media** | A screenshot with callouts, followed by a drawing, an illustrated example and a summary. | Crop, grouping, overlays, narration cues and transitions. Timed video layers follow a separate composition test. |

### Automatic selection

Choose a sequence for a list, two labeled groups for a contrast and a definition card for a key term. Use a visual supplied by the teacher before requesting paid artwork. Where no image fits, emphasize the author’s words. Do not invent a statistic or add a decorative picture that changes the meaning.

### A trainer’s example

For “Listen, paraphrase, agree on the next step,” start with a three-step diagram. Continue with two people practicing a response, reveal the important phrase over the conversation, then hold a final board for review. Export that board as a handout.

> **First-release scope.** Provide complete whiteboard, pose-based scene and basic motion workflows. Mixed Media initially combines stills, drawings, text and audio. Keep imported presenter footage, complex charts, full-body motion and lip-sync in the later-work list.

## 08. A lesson that survives a revision

> A public speaking instructor records a 60-second lesson on the difference between a general purpose, a specific purpose and a thesis. The times below are editing targets.

| Time | Narration excerpt | Editable visual and cue |
|---|---|---|
| 0–8 s | “You know your topic is sleep. What do you want your audience to do with it?” | Center the word “Sleep.” Draw a question mark on “do.” Hold the completed graphic. |
| 8–17 s | “My general purpose is to inform. That tells you what kind of speech I’m giving.” | Reveal a heading on “general purpose.” Underline “to inform” on the spoken phrase. |
| 17–33 s | “My specific purpose is to inform my classmates about two ways evening routines can affect sleep.” | Keep the previous heading. Draw an arrow to the new sentence. Highlight “my classmates” and “two ways” as separate cues. |
| 33–49 s | “Here’s my thesis. Evening light and an inconsistent bedtime can both affect how easily we fall asleep.” | Switch to an illustrated desk. Reveal a lamp and a clock in sequence. Keep the thesis as editable text. |
| 49–60 s | “Which sentence would you actually say to the audience? Read the thesis aloud and see if it makes a claim.” | Return to the three labeled lines. Pause, then emphasize the thesis. Save the completed board as a handout. |

### What changes on the second take

The instructor replaces “my classmates” with “first-year students” in scene 3. The new audio is 1.2 seconds longer. The editor keeps the original take, marks the changed caption for review and asks the instructor to bind the old highlight to the new phrase. It never guesses silently.

With automatic duration, scene 4 now starts at 34.2 seconds. Its lamp, clock and local cues are unchanged. With a locked 16-second scene, the editor instead presents the overflow and offers Extend, Trim silence or Record again.

> **Pass condition.** Approve the new phrase and export a 61.2-second video. Only scene 3 needs new speech. No illustration is regenerated. Undo restores the 60-second original and its caption review state.

## 09. Narration is the timing source

> A correction to the transcript, a rewrite of the script and a replacement recording are three different operations. The editor must make the difference visible.

| ID | Required behavior in version 1 | Acceptance check |
|---|---|---|
| N01 | Record from a selected microphone with input meter, countdown, pause and retake. Import WAV, MP3 and M4A through supported decoders. Keep originals and trim non-destructively. | Deny microphone access and complete a project through import. Cancel a retake and hear the earlier take. |
| N02 | Assign each line to a speaker with voice, rate, pause and pronunciation overrides. Provide an offline voice on first launch. Keep spoken substitutions separate from displayed spelling. | “QDA” can be spoken as three letters while the caption still shows “QDA.” |
| N03 | Store source script, approved recording, recognized words and displayed captions separately. Offer Correct transcript, Rewrite and Replace audio. | A spelling correction changes no sound and costs nothing. A rewrite flags the old take as stale. |
| N04 | Use persistent word IDs and an offset for cues. Align unchanged phrases after a retake. Ask when the anchor disappears or has multiple equally plausible matches. | In “first, then first again,” a cue attached to the second “first” stays there or is flagged. |
| N05 | Let authors extend a scene automatically or lock duration. Show spillover and trailing silence. Preserve scene-local timings on reorder. Never silently cut a spoken word. | Shorter narration can leave a deliberate hold. Longer speech triggers a choice in a locked scene. |
| N06 | Mix narration, background music and effects. Include mute, solo, fades, clip gain, loop range, optional music ducking and clipping warnings. | A music bed falls during speech, returns in gaps and remains continuous across a scene cut. |

### When recognition is unavailable

Allow manual cue placement against the waveform and import of timed VTT or SRT. Offer pause-based estimates with a visible Unchecked state. With no audio, the author can time objects in seconds and later choose which cues to attach to words.

## 10. Whiteboard drawing that can be fixed

> Give authors control over what appears first, how long it takes and where the pen lands. A diagram that reveals the answer too early can spoil an entire explanation.

### W01   Three ways to reveal an object

| Input | Default treatment | What the author can change |
|---|---|---|
| SVG or freehand stroke | Preserve path groups. Reveal by distance along each curve. Draw outlines before fills unless the author chooses otherwise. | Reorder or reverse strokes, group them, set speed, show a fill immediately or after the outline. |
| PNG or JPEG | Offer a wipe, fade or brush mask. A region editor lets the author outline or paint the reveal order over the image. | Number regions, undo a brush pass, adjust brush width, preview each region and save the mask with the asset. |
| Text label | Keep text editable. Reveal by word or line. Only use pen writing with a font or path set that supplies a usable stroke order. | Correct a label without repainting it. Switch to instant appearance or a fade if a script cannot be drawn accurately. |

### W02   Pen, hand and camera

Offer marker tip, optional left or right drawing hand, and no hand. Define the nib position once per asset. Transform the nib and stroke together as the camera pans or zooms. Lift the pen between disconnected paths. Never draw a line across the gap. Use original or rights-cleared hand images.

### W03   Timing and continuity

Separate draw, pause, move and erase durations. Set whether the next scene clears the board, continues it or moves to a new camera frame. Duplicate the final state when continuing so editing the next scene leaves the previous one intact.

### W04   Quality test

Render a curved arrow, a two-column diagram and a scanned worksheet. At 1080p, the nib is within three pixels of the exposed path endpoint on sampled drawing frames. After zooming, no connectors leak through masks. A final-frame PNG contains all intended labels without the hand.

> **Scope boundary.** Automatic tracing of arbitrary photos is experimental. Manual masks, wipes and fades must work without a tracing service or network request.

## 11. Illustrated scenes and reusable assets

> A trainer should be able to stage a two-person conversation, change the speaker and continue into the next shot without rebuilding the room.

| ID | Editor behavior | Minimum proof |
|---|---|---|
| S01 | Search a local library by tag, character, pose and setting. Insert a background, transparent figure, label, callout, connector or image. Support drop, paste and file selection. | Find a listening pose with the keyboard. Reopen the project after uninstalling its original pack. |
| S02 | Assign a cast ID, display name, voice and default pose. Replace a pose around a preserved baseline. Offer Continue scene and Swap speaker. | Keep the same character sizes and positions through three cuts. Change the active speaker without moving the background. |
| S03 | Provide align, distribute, crop, snap, rotate, flip, group, lock, layer order and exact position. Use presets for fade, slide, scale, pan, underline and highlight. | Align three objects, group them and time one entrance. Undo once to restore the previous timing. |
| S04 | Use a camera start and end frame with duration and easing. Show safe areas for captions and title. Offer 16:9, 9:16 and 1:1 layouts. | Duplicate as vertical, review the crop and reposition a label. The landscape original stays intact. |
| S05 | Save themes with colors, fonts, logos and default transitions. Store template slots for content and retain explicit overrides when changing themes. | Replace an institutional logo once throughout the project. A locked diagram retains its original colors. |

### Starter content target

Ship eight editable templates covering a definition, comparison, process, cause and effect, timeline, annotated screenshot, workplace dialogue and recap. Target six consistent figures with four poses each, six backgrounds, 40 icons and two drawing tips. Clear rights and record credits before bundling.

> **Character scope.** Version 1 uses pose changes, framing and speaker emphasis. Importing finished Avatar or Capture video clips comes after native video composition passes testing. Defer full-body rigs, lip-sync and 3D. Consider optional shared media components with Studio.

## 12. Bring your own keys, task by task

> Let an instructor use a cloud model for a storyboard while keeping the recording and voice generation on the computer. Make each destination visible before anything leaves the device.

| Task | Local or manual path | Proposed provider choices |
|---|---|---|
| Script and scene plan | Write, split by paragraph, or use a template. Optionally use a locally installed [Ollama](https://docs.ollama.com/capabilities/structured-outputs) model. | Launch with OpenAI and Gemini adapters. Add [Claude](https://platform.claude.com/docs/en/build-with-claude/structured-outputs) next. Send only selected text and permitted template IDs. |
| Speech | Record, import or synthesize with a local voice. | Optional OpenAI voice. Send only approved lines and voice settings. Identify synthetic narration in credits. |
| Word timing | Local recognition, manual markers or timed captions. | Keep cloud transcription out of v1. A storyboard provider never receives raw audio by default. |
| Illustration | Search packs, draw shapes or import artwork. | Optional OpenAI image request per approved prompt. Require separate approval for each reference image. |
| Scene repair | Adjust objects directly, without a model. | Let the chosen planning model propose a small change, such as enlarging one label. Display before and after. |

### A01   Provider settings

Offer Local only and Custom at launch. Later presets such as Most economical and Highest quality could suggest a provider for review. Consider ElevenLabs for additional voices after the initial adapters.
Under Settings → AI services, give each provider a masked key, model list, supported tasks, Test, Replace and Forget. Testing identifies any charge and uses a fixed sample. Keep permissions per app. Keep saved secrets in Windows Credential Manager or macOS Keychain. Offer session-only use. Never embed secrets in projects, logs, crash reports or exported courses.

### A02   Consent and review

Default to Local only. Show the provider, model, destination, outgoing fields, estimated price and selected scenes in the approval dialog. Permit one job or a bounded batch. Changing provider or expanding the selection requires fresh consent. No background upload, automatic provider switch or unapproved retry.

> **Safety boundary.** Accept only validated scene data and a small set of edit operations. Reject scripts, arbitrary file paths, remote URLs, hidden instructions and edits to locked objects. Preserve the current scene on any validation failure.

## 13. From a brief to an editable first cut

> “Make a one-minute explanation of general purpose, specific purpose and thesis for beginning public speakers. Use my sleep example and draw the distinctions as I say them.”

### A03   Optional guided creation

Offer a separate “Help me write” option. Ask for the topic. Make audience, length, objective, tone and source notes optional. Supply defaults and ask before any charge. When starting with a recording, treat the approved transcript as fixed. When starting with a topic, require script approval before creating any assets.

| Step | What the assistant returns | What the instructor can do |
|---|---|---|
| 1. Draft | A short script divided into ideas, with links to supplied source passages where available. Flag unsourced factual claims. | Edit the text, keep selected wording verbatim, add pronunciation notes or reject the draft. |
| 2. Plan | Scene cards with a sentence range, template, speaker, visible text, proposed objects and a cue phrase for each entrance. | Preview rough frames, lock a card, swap layouts or request a different visual for just one sentence. |
| 3. Populate | Match local art first. List missing assets as placeholders and show the cost of optional generation separately. | Import an image, draw the object, approve selected requests or keep the placeholder while editing. |
| 4. Synchronize | Align the approved recording or synthesized takes. Use measured speech duration to update camera stops and object cues. | Preview each scene with the surrounding audio. Correct low-confidence matches manually. |
| 5. Revise | For “Move the lamp left and keep the clock,” show changed properties and any resulting overlap. | Accept, reject or adjust directly. Keep the same source image, narration, captions and unrelated objects. |

### A04   Adapter contract

Every adapter declares supported tasks, input limits, model ID, price source and output format. Return a job ID, result, usage, warnings and status. Validate the result against the project schema and the selected scope. Cache accepted outputs by input hash, model, settings and prompt version.

> **Fallback test.** Simulate an unavailable model after four of six scenes finish. Retain the four successes. Let the author complete two cards manually or explicitly approve a retry quote for the unfinished scenes only.

## 14. What an instructor would pay

> The application should remain usable with zero provider spend. Before a request goes out, the cost screen should answer “How much will this change cost me?”

### Example budget for a three-minute lesson

| Workflow | Calculation and assumptions | Provider cost |
|---|---|---|
| Local production | Own recording or installed voice, local timing, 12 template scenes and local rendering. | **$0.00** |
| Cloud storyboard only | Example standard [OpenAI API rates](https://developers.openai.com/api/docs/pricing) for gpt-6.1-terra. 6,000 input tokens at $1 per million plus 3,000 output tokens at $5 per million. | **$0.021** |
| Storyboard plus art | Same plan and 12 illustrations at an assumed $0.05 each. Local narration. The art price is a budgeting assumption. | **$0.621** |
| Two replacement images | Retain the approved plan and ten images. Request two new images at the same assumed unit price. | **+$0.10** |
| Revoyse comparison | Its advertised $0.15–$0.60 per minute multiplied by three. Different workflow and models. Excludes the lifetime price. | **$0.45–$1.80** |

These scenarios illustrate potential costs. Device, electricity, existing subscriptions, tax and labor are excluded. Model rates and actual token use can change. The editor must disclose whether a figure is a published price, a user estimate or unknown.

### B01   Control spending before the request

Store the rate source, currency, model, effective date and pricing unit. Compute each task separately. Show the estimate and a conservative maximum using the output limit or requested image count. In strict budget mode, block an unknown or expired rate until the author supplies a ceiling. Reserve funds before parallel work.

### B02   Keep a project ledger

Track estimated, pending and reported usage separately. Never present an app limit as a guarantee of provider billing. Reuse identical approved results. A timeout with unknown billing stays pending until reconciled or explicitly cleared.

> **Worked limit.** With a $0.70 limit and $0.621 already charged, two $0.05 images would exceed the budget. Offer one image, a local replacement or a revised limit. Do not dispatch both.

## 15. Project format and reversible edits

> The editable project is the source of truth. A colleague with no API key must be able to open it, change a label and render it again.

### F01   Portable project

Use a working directory and a proposed .osexplain portable archive. Save project.json, an assets manifest, original media, approved generated files, captions, credits and a thumbnail. Use relative paths and content hashes. Exclude provider credentials, temporary renders and model weights. Offer a copy with unused takes removed.

| Record | Required data | Invariant |
|---|---|---|
| Project | Schema version, stable ID, revision, aspect ratio, frame rate, language, theme, ordered scenes. | Migrate a copy. Open unknown newer formats read-only where safe. |
| Scene | ID, title, duration mode, start and end camera, background, tracks, objects, locks and notes. | Scene-local clocks survive reordering. Global start times derive from sequence. |
| Take and caption | Asset ID, trim, speaker, word IDs and times, source text, caption text, review state and language. | Keep word times in integer microseconds. A caption spelling change leaves the take intact. |
| Object and cue | Stable target, geometry, z-order, style, effect, anchor, offset, duration and fallback time. | Resolve word or scene anchors before rendering. Flag missing targets and unresolved words. |
| Asset | Hash, type, dimensions, source, creator, license, attribution, generator and approved revision. | Copy only permitted materials. Preserve an explicit missing-media placeholder. |

### F02   Example of one proposed edit

```json
{"scene":"s03","baseRevision":8,"op":"setCue",
 "target":"arrow1","anchor":{"wordId":"w42","offsetUs":0},
 "effect":"draw","durationUs":800000}
```

Check the base revision, ownership, locks, bounds and allowable effect. Preview the change. Commit it as one undo step only after acceptance. Reject a response for revision 8 if the scene has since advanced to revision 9.

> **Recovery.** Journal edits locally, autosave within 15 seconds of inactivity and keep five checkpoints. Write to a temporary sibling and validate before replacement. Restore the last good save after an interrupted write.

## 16. Rendering and the Author handoff

> A learner receives a standard video and captions. The author keeps an editable source that can travel with the course or stay in a separate folder.

### R01   One rendering clock

Compile approved scenes into a frame plan. At frame n, evaluate motion at n divided by the frame rate, using the same positioning and easing code in preview and export. Mix sound at 48 kHz. Use lower-resolution preview buffers when needed. Never derive final timing from live playback speed.

Test a bounded stream of frames into the native Capture encoder. Start at 1080p, 30 fps, H.264 video and AAC audio in MP4. Offer 720p drafts by choice. If the encoder cannot accept frames directly, prototype a native adapter on each platform. Keep [FFmpeg](https://ffmpeg.org/legal.html) outside the default distribution pending a separate build and license decision.

### R02   Optional round trip

| Step | Proposed contract between applications |
|---|---|
| 1. Open | Author’s Insert explainer or Edit source launches the installed, verified app with a versioned job and a private working folder. Include a job ID, source revision, stage size and chosen theme. |
| 2. Return | Save a new source revision and stage a result manifest with status, job ID, MP4, VTT, transcript, poster, duration and hashes. Provide scene IDs with start times for mapping. |
| 3. Validate | Author verifies the job, expected revision, allowed relative paths, file hashes, playable duration and caption range. Reject stale or incomplete returns. Keep prior media on cancel. |
| 4. Replace | Show the changed duration and list any affected interactions. Preserve object ID, size, layers, triggers and approved descriptions. Apply media and captions together as one undo step. |
| 5. Reopen | If Explainer or the source is unavailable, keep playback working. Offer Locate source or Replace video. Exclude the editable source and raw recordings from learner packages. |

> **Timing conflict.** A quiz at 34 seconds may now precede its explanation. Suggest a new time from the scene map. Flag removed scenes and require a decision before moving an interaction. Author retains branching, quizzes, SCORM and xAPI.

## 17. Accessibility, privacy and delivery

> A finished lesson needs understandable audio, captions that have been checked and a way to follow what the pictures communicate. These are authoring tasks throughout the workflow.

### D01   Export set

| Output | Default behavior |
|---|---|
| Video and captions | Write matching Lesson.mp4 and Lesson.vtt. Offer SRT and a separately named burned-in copy. Keep editable captions even after burn-in. |
| Transcript | Export accessible HTML with headings, speakers, meaningful sound cues and author-reviewed visual descriptions. Offer plain text and a link back to the video filename. |
| Teaching materials | Offer a poster PNG, final board per selected scene, credits file and reduced-motion MP4. Reduced motion uses cuts and complete diagrams with original narration timing. |

### D02   Review before export

Use the [W3C accessible media guidance](https://www.w3.org/WAI/media/av/) to structure the review. Provide keyboard-only editing, predictable focus, labeled controls, screen-reader announcements and an ordered object list as an alternative to the canvas. Test with NVDA and VoiceOver at normal and increased text sizes.

Flag overlapping, very short or out-of-range captions, missing speaker changes, unreviewed machine output, clipped labels and important visuals that narration never explains. Offer space for spoken description and a descriptive transcript. Check contrast and the caption-safe area. Provide a no-motion preview. A successful export alone does not establish accessibility.

### D03   Failure and privacy rules

Block final export for missing required assets, broken timing references or unreadable media. Allow a labeled draft while editorial warnings remain. Show the reason and location of each warning. Require review or a documented override for unchecked captions in a final package.

Keep temporary recordings in per-user storage. Remove staging files on success or cancel. On restart, offer recovery before clearing abandoned jobs. Provide Clear cache and show what it removes. Protect saved media and originals. Follow [OWASP secret management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html) when reviewing logs and deletion behavior.

> **Clean-machine test.** Disconnect the network and open a portable copy on a second supported machine with no keys or optional voices. Edit a label, export, play the MP4 with captions and inspect the transcript. No service request should occur.

## 18. The 18-build development plan

> A teacher pastes a lesson, selects Make my video, corrects a sentence and saves a captioned MP4. That entire experience must work offline on an ordinary laptop.

**Build sequence**   /   Five stages   /   Standalone release followed by Suite integration

### What to build and when to move on

Stage 1 has two checkpoints. Each row names a working build someone can try. Release the standalone application at the end of Stage 3. Suite integration follows independently.

| Stage | Working build | Decision to advance |
|---|---|---|
| **0   Prototype** | Draw a spoken cue in sync on Windows and Mac. Export one scene. | Choose the renderer and offline voice after measuring both machines. |
| **1A   First video** | Paste 120 words and get a narrated, captioned lesson without setup. | Play the exported file offline. The words and visual sequence are correct. |
| **1B   Editor** | Correct a sentence or picture. Switch views, reopen and undo. | Preserve work across views and devices. Pass the novice and laptop tests. |
| **2   Optional AI** | Connect a provider, preview a proposed change and approve its cost. | Show that a failed or declined job leaves the local project usable. |
| **3   Release 1.0** | Install, create, revise and share on clean machines. | Pass accessibility, performance, privacy, signing and first-use tests. |
| **4   Suite update** | Reopen a video from Author and return a revised copy. | Keep course interactions intact and learner playback independent. |

### How to run the builds

Number working builds 01–18. Each one inherits all earlier tests. Archive a runnable build, the sample project, exported media, test results and unresolved issues. Mark a build passed only after its demonstration works. Estimate delivery dates after measuring the prototype.

> **First review.** Show the 15-second prototype from Build 03 and the complete beginner lesson from Build 06. The first checks motion and sound. The second answers whether a teacher can use the product.

## 19. Prove the video pipeline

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

## 20. Make the first lesson effortless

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

> **Exit test.** Disconnect the network. Paste the test lesson in section 26 into a new installation and export it. Play it outside Explainer. Confirm all three steps appear in order, every sentence is audible and captions remain readable without opening Advanced.

## 21. Make the second draft just as easy

> A change to one sentence should cost the teacher one edit. Keep everything else that the teacher already approved.

| Build | What to implement | Demonstration |
|---|---|---|
| **07   Beginner corrections** | Scene cards with Change words, Change picture, Listen, Move, Undo and Restore. Offer local alternatives and automatic fitting. | Replace a picture and one sentence. Play the new take before accepting it. Restore both with undo. |
| **08   Record and align** | Record, import and retake. Accept WAV, MP3 and M4A where decoded. Add local word timing, pause estimates, pronunciation and manual correction. | Deny microphone access and import audio. Correct a caption spelling without re-recording or changing the sound. |
| **09   Visual styles** | Mix stroke drawing, raster masks, arrows, animated text, camera stops, still character poses and dialogue. Keep graphic credits. | Draw a diagram, continue it into a second scene and switch to a two-speaker example without changing projects. |
| **10   Advanced controls** | Add timeline, layers, precise anchors, audio levels, themes and aspect-ratio overrides. Keep the same project and undo history in both views. | Lock a cue, switch to Beginner, edit a different sentence, save and reopen. Return to Advanced and inspect the cue. |

### Regression test for a longer retake

In the 60-second speech lesson from section 08, replace “my classmates” with “first-year students.” Use a take 1.2 seconds longer. Ask the user to confirm a replacement highlight. With flexible timing, the next scene starts at 34.2 seconds and the total becomes 61.2 seconds. With locked timing, offer a choice before making any cut.

### Before adding AI

Run the laptop checks in section 25 and the first-time user study in section 26. If two participants seek Advanced for the same everyday task, change the default or move that task into Beginner. Retest the failed task with new users.

> **Exit test.** Save a portable copy. On the other platform, open it without keys or optional models. Edit a title, export again and verify unchanged speech and artwork. Retain the previous version if saving fails.

## 22. Add AI without creating a dependency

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

## 23. Ship the standalone application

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

## 24. Connect to OpenStage Author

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

## 25. Verify the ordinary laptop target

> These are proposed acceptance criteria. Record measurements from actual computers before making performance claims.

### H01   Test machines and method

Use a four-core Windows 11 x64 laptop with 8 GB RAM, integrated graphics, SSD and a 1366 × 768 display. Repeat on an 8 GB Apple silicon Mac. Document hardware, OS, build, power mode and available disk space. Keep a browser and word processor open. Disconnect after setup.

Run each test three times on each machine with normal settings and repeat with hardware video encoding disabled. Retain the slowest result and the largest combined memory reading. Log the actual encoder so that silent fallback is visible.

| Measure | Proposed pass threshold | If it fails |
|---|---|---|
| Startup and editing | Ready to paste in 8 seconds. At least 95% of edits respond within 200 ms. | Defer optional models, reduce startup work and load only the current scene. |
| First draft | First scene playable within 15 seconds. Full 120-word draft ready in 90 seconds. | Generate speech per scene and cache approved results. Profile the slowest step. |
| Live preview | At least 15 fps, with no audio gaps or skipped teaching cues. | Lower preview detail to 540p, cache static layers and prioritize sound. |
| Final video | Three minutes at 1080p30 in nine minutes or less. Peak app and helper memory at or below 2 GB. | Bound frame queues and worker count. Keep final resolution and frame rate intact. |
| Extended project | Ten minutes and 60 scenes. No missing frames or crash. End drift below one frame. | Inspect time conversion, audio sample counts and retained buffers. Repeat after fixes. |

### H02   Slowdowns and interruptions

Reduce concurrency and preview detail first. Estimate available disk space. Keep Save and Cancel responsive and preserve the previous file when space runs out.

### Evidence to keep

Record each run with build ID, machine, input, acceleration setting, elapsed time, peak memory, sync error and outcome. Keep representative frames and the problem project for any failure. Use the same assets and narration across runs.

> **Stop condition.** A faster workstation cannot stand in for a failing baseline machine. If measurements miss the target, resolve the cause or explicitly revise the supported configuration before publishing it.

## 26. Can a beginner finish alone?

> Run this exercise after Build 10 and again on the packaged release candidate with fresh participants. Score the quality of the result as well as the time.

### Test lesson   /   120 words

A coworker says, “Nobody told me the deadline had changed.” Before you defend yourself, try three steps. First, listen. Let the other person finish, even if you think you know what happened. Second, paraphrase. You might say, “You planned around the original deadline and learned about the change this morning. Did I get that right?” Pause and give your coworker a chance to correct you. Third, agree on the next step. Ask, “Would a calendar update help us both keep track of changes?” Wait for an answer before making a promise. Now imagine you’re the coworker. Which response would make you more willing to speak up next time? Listen, paraphrase and agree on a next step. Try it with someone.

### U01   Facilitator instructions

Recruit five teachers and five workplace trainers with no video-editing experience. Assign three in each group to Windows and two to Mac. Use fresh profiles and no network. Provide the text above and ask for a captioned video they could show tomorrow. Give no walkthrough. Log any hint as assistance.

| Task | Proposed release threshold |
|---|---|
| Create and play | At least 9 of 10 finish in ten minutes, including at least 4 of 5 per group. No setup, coaching or Advanced controls. |
| Make a correction | Ask for “calendar update” to become “calendar reminder” and a different picture. At least 9 of 10 save a revised copy in three more minutes. Preserve other scenes. |
| Return the next day | At least 8 of 10 reopen the lesson, change its title and save a new video unaided. Confirm the previous copy is recoverable. |
| Review output | Two reviewers independently score legibility, speech, caption accuracy, visual relevance and pacing. For at least 9 of 10 drafts, both must pass the same four or more criteria. |

### U02   What to record

Use participant codes. Log elapsed time, help, missed controls, failed exports and where participants looked for an answer. Test imported audio and two-column scripts separately. A lost project, clipped sentence, hidden content or unauthorized request blocks release regardless of the score.

> **U03   Decision.** Report how many completed each task and which design changes are required. Recheck failures with fresh participants. A help page alone does not resolve an interaction that repeatedly confuses users.

## 27. Projects, drafting and whiteboards

> The original proposal used FR numbers. Use this index to find the build responsible for each feature. “Later” means the idea is retained outside the 1.0 release commitment.

| Original ID | Build | Consolidated decision |
|---|---|---|
| FR-1 | 04 | Store the editable scene list, takes, layers, transitions and referenced media locally. Keep the disposable cache outside the portable archive. |
| FR-2 | 04–06, 08 | Start from pasted material, a template, a blank board, audio or a visual cue and voiceover table. Native Word, PDF, Markdown and URL ingestion follow later. |
| FR-3 | 04, 07 | Save revisions automatically. Undo a scene edit, redo it, restore a checkpoint and recover from interruption. |
| FR-4 | Later | Import SVG artwork first. Preserve Excalidraw element order when native scene import is added. |
| FR-5 | 05, 13 | Split locally or request structured suggestions. Aim for 5–20 seconds per idea when the material permits. Validate each reply. A paid retry needs approval. |
| FR-6 | 08 | Transcribe recordings locally when recognition is present. Suggest movable sentence breaks and mark uncertain timing. |
| FR-7 | 07, 13 | Replace a picture locally or request a new visual for one scene. Show the change before replacing approved work. |
| FR-8 | 13 | Offer scoped prompt edits with a proposed change, revision check, approval and undo. |
| FR-9 | 12 | Show unit rates, expected cost, pending work and the project ceiling before sending. |
| FR-10 | 04, 13 | Keep a source field on every scene from the first release. Distinguish a suggested source from one checked by the author. |
| FR-11 | 09 | Animate vector strokes and brush masks. Include pen and hand choices. Treat automatic photo tracing and custom hand uploads as later work. |

> **Priority.** The pasted script must still work if no AI provider, recognition model or additional content pack is installed. That is the first path to test after every change.

## 28. Artwork, movement and sound

> An author can get a complete visual sequence automatically, then change only what needs attention. Detailed controls remain available when desired.

| Original ID | Build | Consolidated decision |
|---|---|---|
| FR-12 | 05, 09, 13 | Prefer instructor material, local icons and native geometry. Validate any generated vector data before import. Ask before generating a paid image. |
| FR-13 | 09, 14 | Ship eight teaching templates and six backgrounds as the initial target. Keep the broader 12-style and 15-background proposal as a library expansion. |
| FR-14 | 09, 10 | Use bundled fonts cleared for redistribution. Preview missing-font substitutions and check text wrapping before export. |
| FR-15 | Later | Paste a data table and animate bar, line or pie charts. Keep underlying values editable and include a text alternative. |
| FR-16 | 10, later | Save themes, personal artwork and template overrides. Defer generating a new style from sample pictures. |
| FR-17 | 09, 14 | Include original or cleared character poses in 1.0. Use speaker emphasis and pose changes. Defer mouth animation and rigged characters. |
| FR-18 | 10 | Offer a bar per layer, overlapping events, time handles and numeric keyboard alternatives. |
| FR-19 | 08–10 | Anchor a cue to a word and offset. Rebind after a retake, with user confirmation when the phrase changes or is ambiguous. |
| FR-20 | 09, 10 | Offer wide and close views, pan and zoom, plus optional following of a long pen stroke. Reduced motion uses static framing. |
| FR-21 | 09, 10 | Prioritize cuts, crossfades and wipes. Keep dip, push, zoom and circular reveals as optional refinements after motion testing. |
| FR-22 | 03, 08, 13 | Include one offline voice. Allow recordings, imported takes, voice per speaker and optional paid voices. Degrade gracefully when extra voices are absent. |

> **Quality check.** A style change must preserve the instructor’s text, numbers, reviewed speech and speaker assignments. Require a preview whenever a layout change would affect a locked element.

## 29. Audio, accessibility and publishing

> The standalone release must produce files that teachers can use outside the Suite. Delivery through a course is a separate workflow.

| Original ID | Build | Consolidated decision |
|---|---|---|
| FR-23 | 08 | Save pronunciation overrides per project. Keep displayed terms and captions independent from spoken substitutions. |
| FR-24 | 10, 14 | Provide music and effect tracks with automatic ducking. Use cleared material, preserve attribution and default to no background music. |
| FR-25 | 10, 15 | Test a proposed integrated loudness target of −16 LUFS with a true-peak ceiling of −1 dBTP on the final mix. Listen for clipping and distracting volume changes. |
| FR-26 | 06, 15 | Deliver VTT and a transcript with the video. Offer SRT and a separately named version with captions on the picture. |
| FR-27 | 09, 15 | Record a description or decorative status per visual. Assemble meaningful descriptions in reading order and ask the author to review them. |
| FR-28 | 09, 15 | Keep reduced-motion timing aligned with narration. Avoid flashes and reject effects exceeding three flashes per second. Check the finished sequence too. |
| FR-29 | 02, 06, 16 | Prioritize MP4 at 720p and 1080p30 across wide, vertical and square layouts. No artificial duration cap or watermark. Defer WebM delivery, 2K, 4K and additional frame rates. |
| FR-30 | 02, 03 | Render by timestamp. Compare positioning, word cues, audio and frame counts across machines and allow for codec differences. |
| FR-31 | 06, 15 | Give plain-language choices for a full-size video, smaller course upload and vertical video. Show estimated file size. |
| FR-32 | 17, 18 | Return a video block to Author, which retains SCORM and xAPI. Evaluate Scroll insertion and Track testing separately. Avoid duplicating LMS publishing. |
| FR-33 | Later | Export visual cues and voiceover as a two-column Word document for colleague review. Keep IDs so revisions can be matched. |

Later candidates also include dubbing, translated captions with new timing, additional voices and optional presenter clips. Shared hosting and a stock marketplace require separate product decisions.

## 30. What a one-time payment buys

> The most useful combination is Revoyse’s narration timing and VidToon’s direct manipulation. Authors should be able to move an arrow with the mouse even if a model drew the first draft.

| Offer and status | Advertised workflow | Implication for OpenStage |
|---|---|---|
| [Revoyse](https://appsumo.com/products/revoyse/) **$20 lifetime** | Voice or video in, word-level transcription, model-planned illustrations, captions and local MP4 up to 4K. Prompt edits include a comparison and undo. | Offer an automatic first pass, followed by ordinary editable objects. Keep revision history at scene level. |
| [VidToon 2.1](https://vidtoon.com/lifetime/) **$49 once** | Drag characters and scenery onto a timeline. Add text motion, music, effects and synthetic speech. Advertises full HD and videos up to 25 minutes. | Let authors stage a conversation by choosing poses and voices. Include music and sound controls in the editor. |
| [CreateStudio](https://support.createstudio.com/en/articles/11849873-what-s-included-in-the-67-lifetime-deal) **$67 ended** | The historical package included several character families, from doodles to customizable 3D figures. The vendor dates the end to July 15, 2026. | Start with a consistent cast and clear pack support. Defer the expense of building a 3D character system. |
| [Motionvid AI](https://appsumo.com/products/motionvid/) **$49 entry, sold out** | Motion graphics and maps from prompts. Tier 1 listed 125 credits and 25 exports per month. The founder announced BYOK for Tier 5. | Separate AI consumption from export. Make key entry available to every user, including someone making one video. |

### What Revoyse gets right

The Revoyse listing describes choosing models by task, including GPT, Claude and Gemini, and estimates $0.15–$0.60 in provider charges per finished minute. Its FAQ says music and sound effects require another editor. That leaves room for a small audio mixer and a workflow that works offline.

> **Evidence limits.** Linked offers and documentation were reviewed December 16, 2026. Prices are advertised snapshots, in USD unless marked otherwise. Revoyse’s live plan table showed 15 minutes despite an uncapped search excerpt. Verify limits at checkout. No purchase or product benchmark was performed.

## 31. Where subscriptions add value

> The premium tools make it easy to keep a cast consistent, direct the viewer’s attention and reuse visual material. These are better first targets than a large stock catalog.

| Tool and annual price | What the plan or editor offers | Product decision |
|---|---|---|
| [Powtoon](https://www.powtoon.com/premium/) Lite **$180**. Advanced **$1,500** | Lite lists five watermark-free exports a month, 1080p and ten minutes. Professional adds camera control. Advanced adds character customization, lip-sync, branding and fonts. | Include camera moves, brand presets and repeat exports in the core. Defer articulated faces. |
| [Vyond](https://www.vyond.com/plans/) Starter **$699**. Professional **$1,199 per user** | Starter converts documents and scripts, records screens, and offers AI voices and avatars. Professional adds collaboration, stock and translation. Its [lip-sync guide](https://help.vyond.com/hc/en-us/articles/17220939250580-Best-Practices-For-Lip-Sync) emphasizes speaker clips and continuity. | Make each line belong to a speaker. Carry the cast and scene positions into the next shot. |
| [VideoScribe](https://www.videoscribe.co/pricing/) Lite **€165**. Core **€275** | Drawing hands, pens, erasers and camera movement. Lite lists five downloads a month and a five-minute limit. Core lists 30 downloads and ten minutes. | Provide draw order, camera stops, a hidden-hand option and a still of the finished board. |
| [Doodly](https://www.doodly.com/doodly-pricing) Standard **$490** | Imported PNG and JPEG images get adjustable drawing paths. Audio uploads, templates and a multi-app bundle are included. Monthly option is $49. | Make imported teaching diagrams usable with a simple brush and region editor. |
| [Animaker](https://app.animaker.com/pricing) Starter **$300** | The Starter comparison lists full HD, whiteboard animation, music, AI subtitles, 15-minute videos and ten premium downloads a month. | Use the same script, captions and media library across both visual styles. |

### Price interpretation

Powtoon figures annualize $15 and $125 per month billed yearly. Vyond lists monthly alternatives at $99 and $199. Animaker’s page shows multiple checkout amounts, so this comparison uses its named Starter feature table. Annual subscriptions include different services and usage allowances.

## 32. Which GitHub projects help?

> Prototype the two whiteboard techniques separately. A clean vector drawing has a natural stroke order. A scanned sketch needs an author to decide which regions appear first.

| Project and stated license | What to evaluate | Recommendation |
|---|---|---|
| [Inkplainer-OS](https://github.com/NadirWeb-App/Inkplainer-OS) Apache 2.0 [license file](https://github.com/NadirWeb-App/Inkplainer-OS/blob/main/LICENSE) | Image slicing into independent layers, smooth hand movement and final-frame PNG. Browser export depends on available codecs. | First UI reference. Test irregular regions. Avoid runtime downloads and check artwork rights separately. |
| [whiteboard-animator](https://github.com/masihsultani/whiteboard-animator) MIT | CPU-based ordering of outlines, text and regions in a static image. Optional Gemini region planning. Uses Python and FFmpeg. | Benchmark raster reveal quality. Keep its external runtime out of the base installer. |
| [Penolune](https://github.com/MohamadKhoja01/Penolune) [Proprietary](https://github.com/MohamadKhoja01/Penolune/blob/main/LICENSE) | Describes multi-scene timelines, drawing hands, bidirectional text and multiple AI providers. | Reference only. Exclude its code and assets. The public repository grants no reuse rights. |
| [explainroo](https://github.com/vincentsch/explainroo) MIT | Kokoro, Whisper word timing, canvas rendering and pointer movement tied to narration. | Compare local timing and verification. Keep the user workflow independent of coding agents. |
| [Excalidraw](https://github.com/excalidraw/excalidraw) MIT | Hand-drawn diagrams and an embeddable React editor. | Support exported SVG first. Revisit native diagram import after the stroke editor works. |
| [Motion Canvas](https://github.com/motion-canvas/motion-canvas) MIT | [Time events](https://motioncanvas.io/docs/) and live previews in a TypeScript animation environment. | Study retiming and preview behavior. Keep projects declarative. |
| [Manim Community](https://github.com/ManimCommunity/manim) MIT | Python framework for precise mathematical animation. | Allow rendered clips as a later import. Avoid requiring Python scripts from instructors. |
| [Remotion](https://github.com/remotion-dev/remotion) Custom [terms](https://www.remotion.dev/pricing) | React video creation. Company pricing for video tools can include per-render fees and a monthly minimum. | Exclude from the default build pending a distribution review. |

Screening covers documentation and published license signals. Before adopting code, pin a commit, review dependencies, models, fonts and art, record notices, and run the same sample on both operating systems. No external project was installed or tested.

## 33. Additional projects to evaluate

> Compare approaches against a shared example. Treat the references as research leads until their code, licensing, technical requirements and output have been checked.

| Project | What it adds to the investigation | Proposed decision |
|---|---|---|
| [Inkplainer Desktop](https://github.com/otabekoff/inkplainer-desktop) | A Tauri whiteboard reference with scene tracks, pen-following camera, multiple drawing treatments and a virtual frame clock. | Evaluate in Build 02. Test Windows output separately from Mac feasibility. |
| [Explainer Studio](https://github.com/reedodev/explainer-studio) | A storyboard format for narration, hand-drawn visuals, sources and subtitle output. | Study data organization. Keep command-line setup away from teachers. |
| [Revideo](https://github.com/midrender/revideo) | Headless rendering, timed audio and a player related to Motion Canvas. | Review resource use and any outgoing usage reporting before adoption. |
| [Excalidraw Animate](https://github.com/dai-shi/excalidraw-animate) | Ordered drawing of individual diagram elements. | Compare results with SVG import before adding another file format. |
| [GenPixy](https://github.com/genpixy-ai/ai-whiteboard-video-generator) | A topic-to-video workflow tied to an external service. | Reference the interaction. Keep the free path independent of service credits. |
| [OpenCut](https://github.com/drupalio/OpenCut) and [Motionity](https://github.com/imairy/motionity) | General video editing and motion controls such as masking and easing. | Inspect for Advanced ideas. Keep the first screen focused on a lesson. |
| [Wrapper Offline](https://github.com/Wrapper-Offline/Wrapper-Offline) | Legacy animation editor with separate asset-rights concerns. | Exclude the application and its assets from the build. |

### Evidence to collect in Build 02

Use the same curved arrow, scanned worksheet, spoken sentence and caption as the native prototype. Record offline dependencies, frame count, export time, memory, platform limitations and any network activity. Decide separately whether to reuse a component or implement the behavior within OpenStage.

These references come from the second design proposal and its follow-up review. Findings about the project pages do not constitute performance measurements or permission to redistribute.

## 34. What the Suite can share

> OpenStage already solves several costly problems. The biggest engineering uncertainty is smooth continuous drawing through the existing media pipeline.

| Local source at revision 04d8cb3 | Observed behavior | Proposed action |
|---|---|---|
| editor/package.json and editor/src-tauri | Author 1.1.0 uses a Tauri desktop shell and TypeScript. | Give Explainer its own app identity, installer, settings and file association. Extract tested modules behind small interfaces. |
| docs/ai-generation.md and editor/src/aiservices.ts | Kokoro runs locally, separately from the shared GPU pack. The registered OpenAI service handles speech and images. | Reuse the voice picker and consent pattern. Add text planning and provider selection as new work. |
| editor/src/savedkeys.ts | Saved keys use native credential storage. UI settings carry a stand-in. | Use separate permissions and an Explainer credential namespace. Never assume Author consent carries over. |
| docs/speech-recognition.md | Local Whisper can time words. A silence-based fallback estimates caption boundaries. | Use the built-in voice timing for typed scripts. Mark estimated anchors for review. |
| docs/character-packs.md | Pack descriptions cover poses, backgrounds, credits and copying used media into a project. | Read compatible packs, copy used files and preserve credit entries. Still poses do not supply a speaking rig. |
| player/src/video.ts and player/src/videoplan.ts | Author creates MP4 plus VTT using the capture exporter. It defaults to 30 output frames per second, but planned image changes are spaced at least 100 ms apart. | Keep native encoding as the first candidate. Test a continuous frame input before committing to the renderer. |

> **Why this matters.** A one-second pen stroke needs 30 distinct positions at 30 fps. A ten-state slide sequence encoded at 30 fps still repeats pictures. Prototype the moving pen before building a template library.

Source basis is the local openstage-author checkout, 04d8cb3ad85ddefa78f8c50fd903d828887cf2cc. The code handles Windows and macOS even where older video notes describe Windows alone. Reuse and cross-platform parity still require testing.

## 35. Apply the artwork to every build

> Use the approved asset files as the source of truth. An installer, shortcut or Hub tile that still shows a generic disc or the Author icon fails the branding check.

**Small icon review.** Inspect the exports at 16, 24, 32, 40, 48, 64, 96 and 128 pixels.

### Files to carry into the project

| Asset in the brand kit | Where it belongs |
|---|---|
| OpenStage_Explainer_Icon.svg | Primary vector master. Keep the original tile, path geometry, 50-unit stroke and 164-unit corner radius in the 1024-unit view box. |
| OpenStage_Explainer_Symbol.svg | Mark without the navy tile. Use on a dark surface with adequate contrast. |
| OpenStage_Explainer_Icon.ico | Windows executable resources, installer, installed program entry, shortcuts and uninstaller where supported. Check each separately. |
| OpenStage_Explainer_Icon.icns | Mac app bundle and Finder. Check the packaged copy after signing, installation and relaunch. |
| PNG folder and master PNG | Window, taskbar and Hub assets. Twelve sizes from 16 through 1024 px. Use the optically adjusted small artwork through 32 px. |
| OpenStage_Explainer_Banner.svg | Outlined banner for repositories and stable display. Keep the editable version as the text source. |
| OpenStage_Explainer_Banner_Editable_Text.svg | Change text only in the editable master. Recreate outlines and regenerate PNG and WebP copies after an approved change. |

### Visual acceptance

Check Start, desktop, taskbar, running window, installed-app entry and Hub on Windows. Check Finder, Dock and the application switcher on Mac. Verify the title, badge and tagline at 1280 × 640 and 2560 × 1280. Confirm transparent corners and the rainbow theater mark.

> **Record the result.** Save screenshots of a clean install and an upgrade. Document any surface whose icon the operating system controls. Inspect both the installed binary and shortcuts before attributing an old icon to caching.

## 36. Reproduce and verify each build

> Keep the same build number on the application, test evidence, package and notes. An internal review build and a published release need separate status labels.

| Step | Work and evidence |
|---|---|
| **1   Prepare** | Record build ID, source revision, target platform, tool versions and dependency lockfiles. Stage the approved artwork, licenses and a known sample lesson. Keep live keys, private recordings and caches out of the package. |
| **2   Compile** | Build the shared TypeScript editor, native Rust host and required helpers. Include an offline voice and local assets. Check the CPU path with optional models unavailable. |
| **3   Exercise** | Run prior regression cases and the current build demonstration. Save the project, MP4, captions, transcript, performance readings and known failures. Compare with the previous passing build. |
| **4   Review** | Check accessibility, outbound data, package contents, third-party notices and update behavior. Resolve blocking problems before preparing a signed candidate. |
| **5   Package** | Sign the distributable executables and helpers before packaging. Sign the final Windows installer. Sign and notarize the Mac distribution and staple the ticket as applicable. Verify each final artifact before calculating its SHA-256 digest. |
| **6   Install** | Test the final package on a clean account. Check branding, offline startup, updates, project preservation, rollback and removal. Recheck the hash if any artifact changes. |
| **7   Hand off** | Record pass, fail or untested for each platform. Supply version, changes, unresolved issues, retest steps and the next build objective. Publish the matching Hub entry only after release approval. |

### What to retain

Keep signed packages, final hashes, release notes, the test report, approved screenshots, sample materials and a one-page user guide together. Retain a recovery path to the prior release. Exclude private media and credentials. Keep vendor comparisons in this internal brief and write public release notes from demonstrated features.

> **Status of this brief.** The logo and banner are approved design assets. The builds, acceptance thresholds and release steps are proposed work. This document records no completed application build, signing event or pilot result.
