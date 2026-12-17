# Build 10F · Offline voices and video encoding

Windows x64 internal preview 0.10.6. The review installer is unsigned.

## Narration

Heart and Michael are the two US English voices used in the original Avatar examples. Heart is selected first with the supported offline engine. All new voice selectors exclude Zira. Existing projects retain their recorded takes. Regenerating a saved line on another computer requires a locally available voice. Choose one under **Edit scene** and **Voice, speed and captions**.

The public speaking project is included twice with the same script and scene choices. Listen to Heart and Michael to compare them. The deadline lesson and the built-in 15-second sample use Heart. No models or Python runtime are distributed in the ZIP. The installed runtime has a CPU-only PyTorch build. Speech uses two CPU threads and the worker closes its input after 45 idle seconds to release the model. Model loading adds latency to the first request. Sharing does not require Avatar to be open. Windows speech remains available separately.

For development, set OPENSTAGE_AVATAR_RUNTIME to an absolute path to the trusted installed Avatar Runtime directory. The internal binary was configured for the existing WindowsPreview runtime on the development PC with OPENSTAGE_REVIEW_RUNTIME at compile time. Builds without that setting check the OpenStage Avatar installation under local Programs. Only point the app to a trusted installation. The adapter checks the pinned interpreter, Python library, path file, model configuration, weights and both voices. It relies on the rest of the installed Python packages. Verify and sign the complete dependency set before external deployment. Project files cannot set the runtime path. Text goes through a local pipe. The adapter requires the matching Kokoro pack and runs offline.

## MP4 encoding

Automatic checks the requested frame dimensions and H.264 support in WebView2. GPU preferred requests hardware encoding first. Both modes retry in software if hardware encoding fails. CPU preferred skips the probe. WebView2 and the driver decide which encoder is used. This is a local preference under Advanced and does not travel with a lesson. Camera, drawing and narration have separate workloads.

The same 22.70-second Heart project produced 681 frames at 1920 × 1080 in all three modes. The NVIDIA RTX 3050 OEM encoder meter peaked at 56% for Automatic and GPU preferred and at 0% for CPU preferred. Single observed save times were 9.75, 27.07 and 8.29 seconds respectively. This confirms offloading on the test system. Performance varies with device and load. Automatic selects by support, without benchmarking. A CUDA voice comparison was unavailable because the installed speech engine reports torch 2.15.0+cpu and zero CUDA devices.

## Verification

18 JavaScript tests and 3 native tests passed. These cover hardware rejection, software retry, cancellation and scene error handling. The new built-in recording passed the existing timing tests. The two 66-word lessons and the 120-word lesson reopened with their audio. Their transcripts and captions matched the scripts, every stored recording matched its digest and every exported scene contained audio. The 22.70-second Heart and 25.30-second Michael speech lessons used the same nine scene texts. The 15-scene deadline lesson lasted 45.60 seconds.

With the runtime disabled, the app played a saved Michael take, offered David and Mark, and generated a new Windows-voice draft. The Windows setup verification produced an executable matching the build output. Physical low-spec laptop trials, macOS support, formal usability tests and distribution clearance remain open.

Setup SHA-256 `62DCA642E10726A5C33A5E2A54CC4436BE4F63C6FEE1146BF8A6B3083AD6DBB6`

App SHA-256 `D56AE8C09F26D2FE13B844D65E90A14B477639DFC1429EC20D2F339CF2684EC8`
