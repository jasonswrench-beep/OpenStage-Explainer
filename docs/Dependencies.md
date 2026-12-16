# Internal dependency notes

The preview bundles the unchanged browser build of [Mediabunny 1.66.8](https://www.npmjs.com/package/mediabunny/v/1.66.8) under Mozilla Public License 2.0. Its license accompanies the browser bundle. The source for this version is included in the npm tarball pinned by package-lock.json. The Tauri host and Windows bindings use the versions in Cargo.lock.

[Inkplainer Desktop](https://github.com/otabekoff/inkplainer-desktop) informed the decision to drive drawing from a virtual frame clock and share a renderer between preview and export. No Inkplainer source or artwork was copied. The native comparison exercises the Media Foundation API with OpenStage Capture’s input formats and independent frame submission.

The Windows speech test calls a locally installed voice. No speech engine, model weights, FFmpeg binary, network service, bundled provider key or Author installation is required. The short reference recording is private test material. Review the rights for redistribution of test audio, generated output, branding and dependencies before public release. The benchmark uses FFmpeg, ffprobe, Python and NumPy outside the application.
