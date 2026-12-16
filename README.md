![OpenStage Explainer. Turn a script or voiceover into an animated video.](docs/Explainer_Brand/OpenStage_Explainer_Banner.svg)

# OpenStage Explainer

**Build 01 · Windows x64 internal preview · 0.1.0**

Play a 15-second lesson about active listening. At four seconds, the word “repeat” starts a curved arrow between two speech bubbles. Change the title, jump to a cue, turn captions on or off, or replay the lesson. All playback assets are bundled. You can run this sample without OpenStage Author, an account, a network connection or an API key.

This first build establishes a timing test. It uses one fixed lesson. Creating new lessons, exporting video, choosing a voice and connecting to Author are later builds.

![Windows preview showing the arrow and the caption Then repeat the concern.](docs/build-01.png)

## Try the Windows preview

The private review package includes an unsigned x64 folder installer. It needs WebView2 already installed and .NET Framework 4.x for setup. Extract the ZIP and run the setup program. Choose a parent folder, then open **OpenStage Explainer.exe** inside **OpenStage Explainer Build 01**. No administrator access or shortcuts are required. The installer refuses to replace an existing folder. To remove the preview, close it and delete its installation folder. The local sample and preferences remain separate.

## Build from source

Use a current Node.js 22.13+ and Rust stable toolchain. Windows requires Visual Studio C++ build tools, the Windows SDK and WebView2. The macOS build requires Xcode command line tools. Install dependencies once while connected.

```sh
npm ci
npm test
npm run desktop
```

The last command builds the desktop executable under `src-tauri/target/release`. On Windows, run `node scripts/review-setup.mjs` after compiling to create the review installer. The regular NSIS path is `npm run installer`. On macOS use `npm run mac` for the application bundle. The NSIS and Mac paths still need validation. Never distribute the review package as a signed release.

## Project guide

- [Build 01 test results, known issues and retest](docs/Build-01.md)
- [Product brief and specification](docs/OpenStage_Explainer_Product_Brief_v0.3.md) · [PDF](docs/OpenStage_Explainer_Product_Brief_v0.3.pdf) · [One-page spec](docs/OpenStage_Explainer_Spec_Sheet.pdf)
- [Development plan for Builds 01–18](docs/OpenStage_Explainer_Development_Plan.md)
- [Artwork and colors](docs/Explainer_Brand/README.txt) · [Icon](docs/Explainer_Brand/OpenStage_Explainer_Icon.svg) · [Editable banner](docs/Explainer_Brand/OpenStage_Explainer_Banner_Editable_Text.svg)
- [Sample project](fixtures/listen.osexplain) · [Expected events](fixtures/expected.json) · [Timing function](src/clock.ts)

The repository retains its [Apache 2.0 license](LICENSE). The internal brief includes vendor comparisons. Review the branding, voice sample and dependency notices before any public distribution.
