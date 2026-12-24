// Assemble a single offline HTML file from the same library as the editor.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { strict as assert } from "node:assert";

const local = name => new URL(name, import.meta.url);
const read = name => readFileSync(local(name));
const text = name => read(name).toString("utf8").replaceAll("\r\n", "\n");
const sha256 = data => createHash("sha256").update(data).digest("hex");
const manifest = JSON.parse(text("manifest.json"));
const library = read("../../dist/mediabunny.js");
assert.equal(JSON.parse(text("../../node_modules/mediabunny/package.json")).version, manifest.version);
assert.equal(sha256(library), manifest.library, "Unexpected video library");
for (const [example, hash] of Object.entries(manifest.examples)) {
  assert.equal(sha256(read("../../" + example)), hash, "Example has changed: " + example);
}

const actions = text("inspectUI.js").replace("__FIXTURES__", () => JSON.stringify(manifest.expectations));
const { version } = JSON.parse(text("../../package.json"));
const html = text("inspect.html")
  .replace("<!--BRAND-->", () => text("brand.html").trim().replace("__VERSION__", version))
  .replace("<!--LIBRARY-->", () => library.toString("base64"))
  .replace("<!--SCRIPT-->", () => text("inspect.mjs") + "\n" + actions);
assert.doesNotMatch(html, /__(?:FIXTURES|VERSION)__|<!--(?:BRAND|LIBRARY|SCRIPT)-->/);
mkdirSync(local("output/"), { recursive: true });
writeFileSync(local("output/Check a video.html"), html);
console.log("Built the offline video checker and verified all four example files.");
