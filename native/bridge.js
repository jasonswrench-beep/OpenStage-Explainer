import {attachPlayerVideo} from "./playerVideo.js";
import {packageText} from "./lessonPackage.js";
import {backgroundFiles, restoreBackgrounds, inspect} from "./backgroundAssets.js";

const native=(command,args)=>window.__TAURI__.core.invoke(command,args);
// Disk paths are private to each project, even when web view pixels are shared.
// The Rust checkpoint verifies each image again before committing the manifest.
const saved=new Set();
async function storeImages(project){
  const header=new TextEncoder().encode(project.id);
  if(header.length!==32)throw Error("Invalid project identifier.");
  for(const [name,bytes] of backgroundFiles(project)){
    const key=project.id+"/"+name;
    if(saved.has(key))continue;
    const body=new Uint8Array(header.length+bytes.length);
    body.set(header);
    body.set(bytes,header.length);
    const digest=await native("put_background",body);
    if(digest!==name.slice(12,76))throw Error("Could not verify a project background.");
    saved.add(key);
  }
}
async function openImages(project){
  const entries=new Map();
  for(const {id} of project.backgrounds??[]){
    const bytes=new Uint8Array(await native("get_background",{project:project.id,digest:id}));
    const ext=inspect(bytes);
    entries.set("backgrounds/"+id+"."+ext,bytes);
  }
  await restoreBackgrounds(project,entries);
  for(const name of entries.keys())saved.add(project.id+"/"+name);
  return project;
}

export function formatExport(info) {
  if (info.bundle) {
    const parts=Object.fromEntries(packageText(info,Boolean(info.sourceProject)));
    return {...info, manifest:parts["openstage-lesson.json"],player:parts["lesson.html"]};
  }
  return {...info,player:info.player && attachPlayerVideo(info.player,"Lesson.mp4")};
}

export async function invoke(command,args) {
  // The desktop shell reserves a fresh, non-overwriting export path on save.
  if (command==="choose_output") return true;
  if (command==="forget_output") return;
  if (command==="narrate" && args.voiceId==="silent") {
    const {wave}=await import("./audio.js");
    const seconds=Math.max(1,args.text.trim().split(/\s+/).length*.4/(args.pace||1));
    if (seconds>120) throw Error("Split the script into shorter scenes.");
    return wave(new Float32Array(Math.round(44100*seconds)));
  }
  if(command==="save_project"&&args.data.backgrounds?.length)await storeImages(args.data);
  const result=await native(command,args);
  if(["load_project","recover_checkpoint","import_copy","author_source"].includes(command))return openImages(result);
  return result;
}
