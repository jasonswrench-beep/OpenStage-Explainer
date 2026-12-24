import {readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync} from "node:fs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";

// Fail the build if a change in the imported browser build evades an adaptation.
const read=name=>readFileSync("scene/"+name,"utf8").replaceAll("\r\n","\n");
const metadata=JSON.parse(read("source.json"));
const desktop=JSON.parse(readFileSync("src-tauri/tauri.conf.json","utf8"));
assert.equal(desktop.version,JSON.parse(readFileSync("package.json","utf8")).version);
assert.equal(desktop.productName,"OpenStage Explainer"); // Author finds the released program by the entry Setup makes for this name.
assert.equal(desktop.app.windows[0].title,desktop.productName);
const hash=text=>createHash("sha256").update(text).digest("hex");
assert.equal(hash(read("actors.js")), metadata.actors, "Actor data differs from the reviewed preview");
function adapt(name, pairs) {
  let text=read(name);
  for (const [from,to] of pairs) {
    const next=text.replace(from,to);
    assert.notEqual(text,next,"Unmatched change in "+name+" for "+from);
    text=next;
  }
  writeFileSync("dist/"+(name.endsWith(".html")?"":"scene/")+name,text);
}
mkdirSync("dist/scene",{recursive:true});
const {propFiles}=await import("../scene/propFiles.js");
const propDir="dist/scene/illustrations";
mkdirSync(propDir,{recursive:true});
assert.equal(Object.keys(propFiles).length,61);
for(const [no,entry] of Object.entries(propFiles)){
  assert.match(no,/^\d\d$/);
  for(const [extension,key] of [["png","thumb"],["webp","id"]]){
    const file=no+"."+extension, bytes=readFileSync("scene/illustrations/"+file);
    assert.equal(hash(bytes),entry[key],"Artwork mismatch for "+file);
    writeFileSync(propDir+"/"+file,bytes);
  }
}
copyFileSync("dist/mediabunny.js","dist/scene/mediabunny.js");
assert.equal(hash(readFileSync("scene/campus.jpg")),metadata.campus);
copyFileSync("scene/campus.jpg","dist/scene/campus.jpg");
for(const id of metadata.locations){
  assert.match(id,/^[a-f0-9]{64}$/);
  const photo="scene/"+id+".jpg";
  assert.equal(hash(readFileSync(photo)),id);
  copyFileSync(photo,"dist/"+photo);
}
for (const name of readdirSync("scene")) {
  if (!/\.(js|css)$/.test(name)) continue;
  assert.ok(!["browser.js","speechBundle.js","syncWorker.js"].includes(name));
  copyFileSync("scene/"+name,"dist/scene/"+name);
}
assert.equal(read("timing.js").trim(),readFileSync("native/timing.js","utf8").replaceAll("\r\n","\n").trim(),"Use matching timing logic in both builds");
for (const name of ["bridge.js","launch.js","macSound.js","macVideo.js","close.js","author.js","voiceLibrary.js","voiceLibrary.css","author.css"]) copyFileSync("native/"+name,"dist/scene/"+name);
adapt("stage.html",[
  ["PREVIEW 95","VERSION "+desktop.version],
  ["Save Project before closing · Includes 52 locations","52 locations · Autosaves on this computer"],
  ["Import a recording for sound. Scripts alone use silent timing in the browser.","Open Voice, speed and pronunciations to hear a sample or adjust how a word sounds."],
  ["TXT, TSV, SRT or VTT","DOCX, TXT, TSV, SRT or VTT"],
  ['accept=".txt,.tsv,.srt,.vtt"','accept=".docx,.txt,.tsv,.srt,.vtt"'],
  ['<button id="hearVoice" hidden>Hear a sample</button>','<button id="hearVoice">Hear a sample</button><button type="button" id="moreVoices" hidden aria-haspopup="dialog">More voices</button>'],
  ['</head>','<link rel="stylesheet" href="./scene/voiceLibrary.css"><link rel="stylesheet" href="./scene/author.css"></head>'],
  ['</body>',readFileSync("native/voiceLibrary.html","utf8")+'</body>'],
  ["Clearing app or browser data removes them.","Clearing app data removes them."],
  ["Choose location and export","Export to a new folder"],
  ["<summary>Quick start</summary>",
    '<summary>Quick start</summary><div class="row"><button type="button" id="examplesFolder">Open examples folder</button><button type="button" id="openChecker">Check a video</button></div>'],
  ['<button id="folder">Open Folder</button>',
    '<button id="folder">Open Folder</button><button type="button" id="checkExport" hidden>Check Video</button>'],
  ['<div id="browserFiles" role="group" aria-label="Download files"></div>',""]
]);
adapt("backgroundAssets.js",[["function inspect(bytes)","export function inspect(bytes)"]]);
adapt("backgroundPanel.js",[
  [/const url=room\.url;[\s\S]*?item=await importBackground/,
   "const response=await fetch(new URL('./'+room.id+'.jpg',import.meta.url));\n"+
   "        if(!response.ok)throw Error('This location is unavailable.');\n"+
   "        const bytes=await response.arrayBuffer();\n"+
   "        item=await importBackground"]
]);
adapt("studio.js",[
  ["Recovery version kept in this tab.","Recovery version saved on this computer."],
  ["Kept in this tab. Use Save Project before closing.","Saved on this computer. Choose Save Project for a portable copy."],
  ["This tab cannot save the encoding preference.","Could not remember the encoding preference."],
  ["Your script is ready. Import narration for sound, or preview with silent timing.","Preview creates the narration and scenes. You can edit both."],
  ["Paste or import a script, import narration, or choose a lesson template.","Paste your script or choose Try a sample to begin."],
  ['wire("folder",()=>invoke("show_export",{movie:false}));',
    'wire("folder",()=>invoke("show_export",{movie:false}));\n'+
    'wire("examplesFolder",()=>invoke("show_companion",{item:"examples"}));\n'+
    'for(const id of ["openChecker","checkExport"])wire(id,()=>invoke("show_companion",{item:"checker"}));'],
  // OpenStage Author: a lesson opened for one slide goes back there instead of into a folder.
  ['project=fresh();undo=[];redo=[];btn("redo").disabled=true;clips.clear();pictures.clear();script.value="";',
   'project=fresh();if(author)project.aspect=stageAspect(author.stage);undo=[];redo=[];btn("redo").disabled=true;clips.clear();pictures.clear();script.value="";'],
  ['input("exportBurn").checked=input("burn").checked;','input("exportBurn").checked=burnCaptions(input("burn").checked);'],
  ['if(dirty||(!materialsOnly&&includeSource))await checkpoint();',
   'if(author&&identifyScenes(project.cards))dirty=true;\n    if(dirty||author||(!materialsOnly&&includeSource))await checkpoint();'],
  ['    const dir=await save(movie,project.title,materialsOnly',`    if(author){
      status("Saving to Author…");
      const finished=movie;movie=undefined;
      await giveToAuthor(finished,{title:project.title,vtt:vtt(project.captions),transcript:accessibleTranscript(project),
        description:description(),durationMs:Math.round(audio.duration*1000),width:profile.width,height:profile.height,
        project:{id:project.id,revision:project.revision},scenes:sceneMap(project.cards,times)});
      status("Saved to Author.");
      return await leave();
    }
    const dir=await save(movie,project.title,materialsOnly`],
]);
const studio="dist/scene/studio.js";
writeFileSync(studio,readFileSync(studio,"utf8")+`
import {installCloseGuard} from "./close.js";
import {vtt} from "./export.js";
import {job as author,burnCaptions,stageAspect,identifyScenes,sceneMap,giveToAuthor,description,leave,dressForAuthor,leaving} from "./author.js";
import {setupVoiceLibrary} from "./voiceLibrary.js";
readersReady.then(()=>setupVoiceLibrary({invoke,previewLine,stopVoiceSample,refreshVoices})).catch(report);
let opened;
await installCloseGuard({
  busy:()=>busy||!!activeSync,
  hasImport:()=>!el("home").hidden&&!!(track||pendingText),
  save:async()=>{
    await saving.catch(()=>{});
    while(dirty) await checkpoint();
  },
  question:()=>author&&(author.edit?dirty||project.revision!==opened:project.cards.length||script.value.trim())?leaving:"",
  report
});
if(author){
  dressForAuthor();
  if(author.edit){
    lock(true);
    try{
      const lesson=await invoke("author_source");
      validate(lesson);
      project=lesson;opened=lesson.revision;dirty=false;undo=[];redo=[];clips.clear();pictures.clear();loadDraftFields(lesson);
      lock(false);await prepare();
    }catch(error){
      lock(false);
      status("Could not open the lesson from your slide. "+(error?.message??error)+" Close this window to keep the video as it is.",true);
    }
  }else if(author.seed){
    script.value=author.seed;script.dispatchEvent(new Event("input"));
  }
}\n`);
adapt("export.js",[
  [/export const invoke\s*=\(cmd,args\)=>\(window\s*\).__TAURI__\.core\.invoke\(cmd,args\);/,
   'import {invoke,formatExport} from "./bridge.js";\nimport {nativeSound} from "./macSound.js";\nimport {labelRange} from "./macVideo.js";\nexport {invoke};'],
  ['typeof AudioEncoder==="undefined")','(typeof AudioEncoder==="undefined"&&!nativeSound))'],
  ['canEncode("mp4a.40.2"),','nativeSound||canEncode("mp4a.40.2"),'],
  ['{codec:"avc",bitrate,hardwareAcceleration}','{codec:"avc",bitrate,hardwareAcceleration,onEncodedPacket:labelRange}'],
  ["JSON.stringify({title,vtt:vtt(cues),srt:srt(cues),transcript,...extras})",
   "JSON.stringify(formatExport({title,vtt:vtt(cues),srt:srt(cues),transcript,...extras}))"]
]);
adapt("localSync.js",[
  ["import {workerSource,workerModel} from './speechBundle.js';",""],
  ["URL.createObjectURL(new Blob([workerModel,workerSource],{type:'text/javascript'}))","new URL('./alignment-worker.js',import.meta.url)"],
  ["URL.revokeObjectURL(url);",""]
]);
// Keep the IPC bridge independent of the scene renderer and its DOM listeners.
const player=read("lessonResources.js").match(/export function attachPlayerVideo\(markup, fileName\) \{[\s\S]*?\n\}/)?.[0];
assert.ok(player,"Missing the offline player filename helper");
writeFileSync("dist/scene/playerVideo.js",player+"\n");
adapt("lessonResources.js",[[player,'export {attachPlayerVideo} from "./playerVideo.js";']]);
adapt("lessonPackage.js",[["from './lessonResources.js'","from './playerVideo.js'"]]);
// This editor already restores saved word timing before computing padding.
assert.match(read('audio.js'),/restoredTiming\(c,mono\.length,end,rate\)/);
for (const name of readdirSync("dist/scene")) {
  if (!name.endsWith(".js")) continue;
  const text=readFileSync("dist/scene/"+name,"utf8");
  assert.doesNotMatch(text,/window\.__TAURI__\s*=/);
  for (const [,file] of text.matchAll(/\b(?:from\s*|import\s*\(\s*)['"]\.\/([^'"]+\.js)['"]/g)) {
    assert.ok(readdirSync("dist/scene").includes(file),"Missing local import "+file+" in "+name);
  }
}
console.log("Desktop editor built from",metadata.editor,"· actor SHA-256",metadata.actors);
