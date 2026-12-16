import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const scene = JSON.parse(readFileSync("fixtures/listen.osexplain", "utf8"));
const wave = readFileSync("fixtures/listen.wav");
if (scene.audio !== "listen.wav" ||
    createHash("sha256").update(wave).digest("hex") !== scene.audioSha256)
  throw new Error("The scene and voice track do not match");
for (const file of ["index.html", "style.css"])
  copyFileSync("src/" + file, "dist/" + file);
copyFileSync("docs/Explainer_Brand/OpenStage_Explainer_Icon.svg", "dist/icon.svg");
copyFileSync("fixtures/listen.wav", "dist/listen.wav");
writeFileSync("dist/scene.json", JSON.stringify(scene));
