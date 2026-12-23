import {maxScenes} from "./duration.js";
import {propByDigest} from "./propCatalog.js";

export function sceneNumbers(value,count){
  const problem=()=>{throw Error("Choose scenes from 1 to "+count+". Enter numbers or ranges such as 1, 3-5, or enter all.")};
  if(!Number.isInteger(count)||count<1||count>maxScenes||typeof value!=="string")problem();
  if(value.trim().toLowerCase()==="all")return Array.from({length:count},(_,i)=>i+1);
  if(value.length>24000)problem();
  const selected=new Set();
  for(const entry of value.split(",")){
    const match=/^\s*(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?\s*$/.exec(entry);
    if(!match)problem();
    const first=Number(match[1]),last=Number(match[2]??first);
    if(first<1||last<first||last>count)problem();
    for(let n=first;n<=last;n++)selected.add(n);
  }
  return [...selected].sort((a,b)=>a-b);
}

export function sceneRanges(values){
  const parts=[];
  for(let i=0;i<values.length;i++){
    const first=values[i];
    while(values[i+1]===values[i]+1)i++;
    parts.push(first===values[i]?String(first):first+"–"+values[i]);
  }
  return parts.join(", ");
}

function label(value,limit=100){
  if(typeof value!=="string")return "";
  const clean=value.replace(/[\p{Cc}\p{Cf}]+/gu," ").trim();
  // Omit internal URLs, absolute file paths, and embedded media. Project IDs,
  // checksums, speech substitutions and filenames of takes are never listed.
  if(/(?:\b(?:file|blob|data):|\b[a-z]:[\\/]|\x5c\x5c|(?:^|\s)\/(?![\/\s]|$))/i.test(clean))return "";
  return clean.slice(0,limit);
}
// Warn before a user-supplied credit would be suppressed in a shared export.
export function validateCreditNotes(notes){
  if(notes.length>4000)throw Error("Shorten the additional credits to 4,000 characters.");
  for(const line of notes.split(/\r?\n/)){
    if(line.trim()&&!label(line,4000))throw Error("Remove local file paths or embedded data from additional credits. You can include a public web address.");
  }
}

export function assetCredits(project,notes,voices,design){
  const assets=new Map(),library=new Map((project.media??[]).map(item=>[item.id,item]));
  const backgrounds=new Map((project.backgrounds??[]).map(item=>[item.id,item]));
  const videos=new Map((project.motionClips??[]).map(item=>[item.id,item]));
  const add=(scene,type,name,credit="",check=false)=>{
    const key=JSON.stringify([type,name,credit,check]);
    if(!assets.has(key))assets.set(key,{type,name,credit,check,scenes:new Set()});
    assets.get(key).scenes.add(scene);
  };
  const imported=(i,type,item,credit)=>{
    const original=propByDigest.get(item?.originalId??item?.id);
    const source=label(item?.credit||credit,240);
    if(original)add(i,type,original.name,source||"OpenStage illustrated props");
    else add(i,type,label(item?.name)||"Imported media",source,!source);
  };
  const names=new Map();
  for(const [i,c] of project.cards.entries()){
    const n=i+1,d=design(c,i);
    const stage=["Definition","Workplace dialogue"].includes(d.layout);
    const full=stage&&c.background?.fullFrame;
    if(!full&&project.brand?.logoId)imported(n,"Logo",library.get(project.brand.logoId));
    if(c.background?.id&&stage)imported(n,"Background",backgrounds.get(c.background.id));
    else if(stage)add(n,"Setting",d.place,"OpenStage");
    if(stage){
      add(n,"Character",d.host,"OpenStage");
      if(d.layout==="Workplace dialogue")add(n,"Character",d.guest,"OpenStage");
      for(const prop of c.blocking?.props??[]){
        if(prop.kind==="Image")imported(n,"Prop",library.get(prop.mediaId));
        else add(n,"Prop",label(prop.kind)||"Stage prop","OpenStage");
      }
    }
    if(c.image||c.mediaId)imported(n,"Artwork",library.get(c.mediaId),c.credit);
    else if(c.art!=="Text"&&(!stage||!c.blocking||c.blocking.showArt))add(n,"Illustration",label(c.art)||"Illustration","OpenStage");
    if(c.motionClip?.id)imported(n,"Animation",videos.get(c.motionClip.id));
    if(c.origin==="import"||c.origin==="recording"){
      add(n,"Narration",c.origin==="import"?"Imported audio":"Microphone recording","",true);
    }else if(c.voiceId!=="silent"&&(c.origin==="device"||c.voiceId)){
      const kokoro=/^avatar:([ab])[fm]_([a-z]{1,24})$/.exec(c.voiceId??"");
      if(kokoro){
        const name=kokoro[2][0].toUpperCase()+kokoro[2].slice(1);
        add(n,"Narration",name+" ("+(kokoro[1]==="b"?"UK":"US")+")","Kokoro-82M by hexgrad");
      }else{
        if(!names.has(c.voiceId))names.set(c.voiceId,label(voices.get(c.voiceId))||"System voice");
        add(n,"Narration",names.get(c.voiceId),"Device text to speech");
      }
    }
    if(c.chime)add(n,"Sound cue","Generated chime","OpenStage");
    if(project.soundtrack&&!c.musicMuted)imported(n,"Soundtrack",project.soundtrack);
  }
  const lines=["Asset credits",label(project.title)||"OpenStage lesson","Made with OpenStage Explainer",""];
  let missing=false;
  for(const item of assets.values()){
    const refs=[...item.scenes];
    lines.push(item.type+" · "+item.name+" · "+(refs.length===1?"Scene ":"Scenes ")+sceneRanges(refs));
    lines.push("  "+(item.credit||"Check attribution and permission before sharing."));
    if(item.check)missing=true;
  }
  const extra=notes.trim().split(/\r?\n/).map(s=>label(s,4000)).filter(Boolean);
  if(extra.length)lines.push("","Additional credits",...extra);
  if(missing)lines.push("","Review the flagged imported assets and recordings before sharing.");
  lines.push("","This list uses the lesson’s asset information. Confirm licenses and required wording with each source.");
  return lines.join("\n")+"\n";
}

// A still uses the fully drawn art and the middle of the spoken interval.
// Keep time-dependent placement, style and framing. Exclude captions to
// leave the image usable as a cover or on a slide.
export function stillTime(card,start){
  return start+Math.max(0,Math.min(card.ms-1,(card.speechMs||card.ms)*.5));
}

export async function renderImages({movie,settings,profile,project,times,paint,invoke,signal,progress}){
  const indices=[...(settings.posterScene?[0]:[]),...settings.sceneImages];
  if(!indices.length)return;
  const canvas=document.createElement("canvas");
  canvas.width=profile.width;canvas.height=profile.height;
  const context=canvas.getContext("2d",{alpha:false});
  if(!context)throw Error("Could not create the scene images. Try the Classroom preset.");
  try{
    for(const [i,number] of indices.entries()){
      signal.throwIfAborted();
      progress(i,indices.length);
      const index=(number||settings.posterScene)-1;
      paint(context,stillTime(project.cards[index],times[index]),false);
      const png=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
      if(!png)throw Error("Could not draw scene "+(index+1)+". Try the Classroom preset.");
      const body=new Uint8Array(8+png.size),header=new DataView(body.buffer);
      header.setUint32(0,movie,true);
      header.setUint32(4,number,true);
      body.set(new Uint8Array(await png.arrayBuffer()),8);
      signal.throwIfAborted();
      await invoke("video_still",body);
    }
  }finally{canvas.width=canvas.height=1}
}
