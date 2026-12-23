# Internal dependency notes

The preview bundles the unchanged browser build of [Mediabunny 1.66.8](https://www.npmjs.com/package/mediabunny/v/1.66.8) under Mozilla Public License 2.0. Its license accompanies the browser bundle. The source for this version is included in the npm tarball pinned by package-lock.json. The Tauri host and Windows bindings use the versions in Cargo.lock.

[Inkplainer Desktop](https://github.com/otabekoff/inkplainer-desktop) informed the decision to drive drawing from a virtual frame clock and share a renderer between preview and export. No Inkplainer source or artwork was copied. The native comparison exercises the Media Foundation API with OpenStage Capture’s input formats and independent frame submission.

The Windows speech test calls a locally installed voice. The optional Avatar voices use a separately installed OpenStage Avatar runtime. Word timing uses a local worker with SoundSwallower and an English acoustic model. The [alignment notices](Speech-alignment.txt) travel with the Windows application.

The native host reads and writes projects with the ZIP dependency pinned in Cargo.lock. Desktop export uses WebView2 and the available Windows codecs. FFmpeg, ffprobe, Python, NumPy, Pillow, python-docx, 7-Zip and Playwright are development or verification tools. The end user does not need to install them.

The numbered prop collection was supplied as 61 transparent PNGs. The desktop build uses the WebP illustrations and PNG thumbnails in scene/illustrations. The optional preparation script scripts/prepare-props.cjs uses Sharp 0.35.6 to regenerate them from the source folder. Standard builds verify the packed digests and require no local source artwork or Sharp installation.

These samples are private test material. Review rights for test audio, imagery, generated output, branding and dependencies before public distribution.
