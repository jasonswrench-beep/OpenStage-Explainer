import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const brief = readFileSync("docs/OpenStage_Explainer_Product_Brief_v0.3.md", "utf8").replaceAll("\r\n", "\n");
const lesson = /^### Test lesson\s*\/\s*120 words\n\n([^\n]+)/m.exec(brief)?.[1];
if (!lesson || lesson.trim().split(/\s+/).length !== 120)
  throw new Error("The 120-word test lesson is missing from the product brief.");
writeFileSync("dist/lesson.txt", lesson);
const scene = JSON.parse(readFileSync("fixtures/listen.osexplain", "utf8"));
const wave = readFileSync("fixtures/listen.wav");
if (scene.audio !== "listen.wav" ||
    createHash("sha256").update(wave).digest("hex") !== scene.audioSha256)
  throw new Error("The scene and voice track do not match");
for (const file of ["index.html", "sample.html", "style.css", "studio.css"])
  copyFileSync("src/" + file, "dist/" + file);
copyFileSync("docs/Explainer_Brand/OpenStage_Explainer_Icon.svg", "dist/icon.svg");
copyFileSync("fixtures/listen.wav", "dist/listen.wav");
writeFileSync("dist/scene.json", JSON.stringify(scene));
copyFileSync("node_modules/mediabunny/dist/bundles/mediabunny.min.mjs","dist/mediabunny.js");
copyFileSync("node_modules/mediabunny/LICENSE","dist/mediabunny-license.txt");
const mod=readFileSync("dist/export.js","utf8");
writeFileSync("dist/export.js",mod.replace('from "mediabunny"','from "./mediabunny.js"'));
await import("./stage-desktop.mjs");
await import("../tools/video-check/build.mjs");

