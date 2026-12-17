// Run after npm run desktop on 64-bit Windows with .NET Framework 4.x.
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { join } from "node:path";
const compiler = join(process.env.WINDIR, "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe");
const bin = "src-tauri/target/release/";
const program = bin + "openstage-explainer.exe";
const setup = bin + "OpenStage_Explainer_Build10F_Setup.exe";
const digest = bin + "review.sha256";
writeFileSync(digest, createHash("sha256").update(readFileSync(program)).digest("hex").toUpperCase());
execFileSync(compiler, [
  "/nologo", "/optimize+", "/platform:x64", "/target:winexe",
  "/r:System.Windows.Forms.dll",
  "/win32icon:docs/Explainer_Brand/OpenStage_Explainer_Icon.ico",
  "/resource:" + digest + ",digest", "/resource:" + program + ",program",
  "/out:" + setup, "scripts/ReviewSetup.cs"
].map(arg => arg[0] === "/" ? "/" + arg.slice(1).replaceAll("/", "\\") : arg.replaceAll("/", "\\")), {stdio:"inherit"});
console.log("Created unsigned review package", setup);
