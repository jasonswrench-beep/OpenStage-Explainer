import {encoderPreference} from "./encoder.js";
import {illustrate} from "./illustrate.js";
import {clock} from "./clock.js";
import {fresh,plan,edit,headline,picture,icons,rebuild,timing,groups,type Project,type Card,type Icon} from "./lesson.js";
import {save,invoke,encode,rate,decode} from "./export.js";
import {mix,take,attach,wave} from "./audio.js";
import {story,pictureReady,pictures} from "./story.js";
import type {Paint} from "./render.js";

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>el<HTMLInputElement>(id);
const btn=(id:string)=>el<HTMLButtonElement>(id);
const voice=el<HTMLAudioElement>("voice"),audition=new Audio();
const canvas=el<HTMLCanvasElement>("board"),ctx=canvas.getContext("2d")!;
const dialog=el<HTMLDialogElement>("dialog");
const script=el<HTMLTextAreaElement>("script");
let project=fresh(),undo:Project[]=[],clips=new Map<string,Float32Array>();
let renderer:Paint=()=>{},times:number[]=[],current=-1,raf=0,cc=true,stopAt=Infinity;
let busy=false, timer=0, dirty=false, saving:Promise<void>=Promise.resolve();
let candidate:Card|undefined,preview:Float32Array|undefined;
const status=(msg:string,problem=false)=>{
  el("status").classList.toggle("problem",problem);el("status").textContent=msg;
};
function report(e:unknown){status(e instanceof Error?e.message:String(e),true)}
function wire(id:string,f:()=>unknown){
  btn(id).onclick=()=>{Promise.resolve().then(f).catch(report)};
}
function checkpoint(){
  clearTimeout(timer);
  project.revision++;rebuild(project);
  const data=structuredClone(project);
  const job=saving.catch(()=>{}).then(()=>invoke<void>("save_project",{data}));
  saving=job;
  return job.then(()=>{if(project.id===data.id && project.revision===data.revision)dirty=false;});
}
function soon(){
  clearTimeout(timer);dirty=true;
  timer=window.setTimeout(()=>{checkpoint().then(()=>status("Saved on this computer.")).catch(report)},15000);
}
function lock(yes:boolean){
  busy=yes;
  for(const id of ["make","try","mode","import","copy","aspect","motion","fade","back","undo","previous","change","up","down","listen","save","name","style","script","columns","burn"])
    (el(id) as HTMLInputElement).disabled=yes;
  el("narration").inert=yes;el("starters").inert=yes;el("recent").inert=yes;el("advanced").inert=yes;
  el("activity").classList.toggle("busy",yes);
  btn("undo").disabled=yes||!undo.length;
  btn("up").disabled=yes||current<=0;
  btn("down").disabled=yes||current>=project.cards.length-1;
}
function remember(){
  undo.push(structuredClone(project));if(undo.length>30)undo.shift();
  btn("undo").disabled=false;
}
function refreshCount(){
  const n=script.value.trim()?script.value.trim().split(/\s+/).length:0;
  el("count").textContent=n+" word"+(n===1?"":"s");
}
script.oninput=()=>{refreshCount();project.draft=script.value;project.columns=input("columns").checked;
  const first=script.value.trim().split(/[.!?\n]/)[0];
  project.title=first.length<=48?first:headline(first);soon()};
input("columns").onchange=()=>{project.columns=input("columns").checked;soon()};
wire("try",async()=>sampleLesson("When a deadline changes",await (await fetch("./lesson.txt")).text()));
async function home(){
  if(busy)return;
  voice.pause();audition.pause();
  if(dirty)await checkpoint();
  project=fresh();undo=[];clips.clear();pictures.clear();script.value="";input("columns").checked=false;
  refreshCount();el("home").hidden=false;el("edit").hidden=true;el("recent").replaceChildren();
  el("saved").hidden=true;status("");
  const rows=await invoke<{id:string;title:string;when:string;recovered:boolean}[]>("recent");
  if(!rows.length)el("recent").textContent="Lessons you make will appear here.";
  for(const row of rows){
    const b=document.createElement("button"),s=document.createElement("small");
    s.textContent=(row.recovered?"Recovered · ":"")+new Date(Number(row.when)/1000).toLocaleString();
    b.append(row.title||"Untitled lesson",s);
    b.onclick=async()=>{try{
      if(busy)return;if(dirty)await checkpoint();
      const p=await invoke<Project>("load_project",{project:row.id,previous:false});
      if(p.id!==row.id)throw Error("Project ID mismatch.");
      validate(p);project=p;dirty=false;script.value=p.draft;input("columns").checked=p.columns;refreshCount();
      if(!p.cards.length){status("Draft reopened. Check the words, then choose Make my video.");return;}
      await prepare();
    }catch(e){report(e)}};
    el("recent").append(b);
  }
}
function draw(ms=voice.currentTime*1000){
  renderer(ctx,ms,cc);
  input("seek").value=String(ms);
  el("now").textContent=clock(ms);
  const selected=Math.max(0,times.findLastIndex(t=>Math.round(t)<=Math.round(ms)));
  if(selected!==current){
    current=selected;
    const items=el("steps").children;
    for(let i=0;i<items.length;i++)items[i].setAttribute("aria-current",String(i===selected));
    Array.from(el("timeline").children).forEach((part,i)=>part.setAttribute("aria-current",String(i===current)));
    const row=items[current] as HTMLElement;
    if(row){
      const box=el("steps"), r=row.getBoundingClientRect(),b=box.getBoundingClientRect();
      if(r.top<b.top||r.bottom>b.bottom)box.scrollTop+=r.top-b.top-12;
    }
    btn("up").disabled=busy||current===0;btn("down").disabled=busy||current>=times.length-1;
  }
}
function jump(ms:number){stopAt=Infinity;voice.currentTime=ms/1000;draw(ms)}
function select(i:number){voice.pause();jump(times[i]||0)}
function tick(){
  if(voice.currentTime*1000>=stopAt){voice.pause();jump(Math.max(0,stopAt-50));return}
  draw();if(!voice.paused)raf=requestAnimationFrame(tick);
}
voice.onplay=()=>{btn("play").textContent="Pause";cancelAnimationFrame(raf);tick()};
voice.onpause=()=>{btn("play").textContent="Play";cancelAnimationFrame(raf);draw()};
voice.onended=()=>{btn("play").textContent="Replay";draw()};
voice.onseeked=()=>draw();
wire("play",async()=>{stopAt=Infinity;if(!voice.paused)voice.pause();else{if(voice.ended)jump(0);await voice.play()}});
wire("listen",async()=>{select(current);stopAt=times[current+1]??Infinity;await voice.play()});
wire("start",()=>select(0));
wire("cc",()=>{cc=!cc;btn("cc").setAttribute("aria-pressed",String(cc));draw()});
wire("mute",()=>{voice.muted=!voice.muted;btn("mute").setAttribute("aria-pressed",String(voice.muted))});
input("seek").oninput=()=>jump(Number(input("seek").value));
document.onkeydown=e=>{
  if(e.code==="Space"&&!el("edit").hidden&&!dialog.open&&e.target===document.body&&!e.repeat){e.preventDefault();btn("play").click()}
};
function audioBuffer(p:Project){
  return mix(p.cards.map(c=>{
    const data=clips.get(c.take!)!;
    if(!c.hold&&(c.gain??1)===1)return data;
    const out=new Float32Array(data.length+Math.round((c.hold||0)*rate/1000));
    for(let i=0;i<data.length;i++)out[i]=Math.max(-1,Math.min(1,data[i]*(c.gain??1)));
    return out;
  }));
}
function display(p:Project,index:number){
  const combined=audioBuffer(p);
  fitCanvas(p);rebuild(p);renderer=story(p,()=>voice.paused);times=timing(p);current=-1;
  el("home").hidden=true;el("edit").hidden=false;el("saved").hidden=true;
  el("notes").hidden=!p.notes.length;el("notes").querySelector("p")!.textContent=p.notes.join(" · ");
  input("name").value=p.title;input("style").value=p.style;
  el("sceneCount").textContent=p.cards.length+" total";
  el("total").textContent=clock(combined.duration*1000);
  input("seek").max=String(combined.duration*1000);
  el("steps").replaceChildren();el("timeline").replaceChildren();
  p.cards.forEach((c,i)=>{
    const b=document.createElement("button"),time=document.createElement("span"),words=document.createElement("span");
    time.textContent=clock(times[i]);words.textContent=c.text;
    b.append(time,c.image&&pictures.has(c.image)?pictures.get(c.image)!.cloneNode():thumbnail(c.art),words);b.onclick=()=>select(i);el("steps").append(b);
    const part=document.createElement("button");
    part.textContent=String(i+1);part.title=c.text;part.style.flexGrow=String(c.ms||1);
    part.onclick=()=>select(i);el("timeline").append(part);
  });
  attach(voice,combined.getChannelData(0));
  voice.onloadedmetadata=()=>select(index);
  select(index);btn("play").textContent="Play";
}
async function loadTake(c:Card){
  if(c.image)await pictureReady(c.image);
  if(c.take&&clips.has(c.take))return;
  const data=await take(project.id,c);
  clips.set(c.take!,data);
}
function action(){
  lock(true);voice.pause();el("cancel").hidden=false;
  const control=new AbortController();
  btn("cancel").onclick=()=>{control.abort();status("Stopping…")};
  return control;
}
function finish(){el("cancel").hidden=true;lock(false)}
async function prepare(index=0,generate=false){
  const abort=action();
  try{
    if(generate)await checkpoint();
    let samples=0;
    for(const [i,c] of project.cards.entries()){
      abort.signal.throwIfAborted();status(i===0&&!c.take&&c.voiceId?.startsWith("avatar:")?"Starting the offline Avatar voice. This can take a few seconds.":"Preparing scene "+(i+1)+" of "+project.cards.length+"…");
      await loadTake(c);abort.signal.throwIfAborted();
      samples+=clips.get(c.take!)!.length;
      if(samples>rate*300)throw Error("Split this lesson into two videos. This preview supports five minutes.");
      if(i===0&&generate)display({...project,cards:[c],captions:[],assets:{}},0);
    }
    if(generate)await checkpoint();
    display(project,index);status("Ready to play. Choose a scene to change its words or picture.");
  }catch(e){
    voice.pause();el("home").hidden=false;el("edit").hidden=true;
    if(abort.signal.aborted)status("Stopped. Your script is still here.");else report(e);
  }finally{finish()}
}
wire("make",async()=>{
  await readersReady;
  if(!input("reader").value)throw Error("Choose an available voice before making a new lesson.");
  audition.pause();
  const source=script.value;
  const result=plan(source,input("columns").checked);
  for(const card of result.cards)Object.assign(card,settings("reader"));
  if(project.cards.length)project=fresh();
  Object.assign(project,result,{source,draft:source,columns:input("columns").checked});
  if(!project.title.trim())project.title=groups(result.cards[0].text,40,6)[0];
  if(project.columns)project.title=result.cards[0].heading;
  undo=[];clips.clear();await prepare(0,true);
});
wire("back",home);
input("name").onfocus=()=>{if(!busy)remember()};
input("name").oninput=()=>{
  project.title=input("name").value.trim()||"Untitled lesson";draw();soon();
};
input("style").onchange=async()=>{
  remember();project.style=input("style").value as Project["style"];renderer=story(project,()=>voice.paused);draw();await checkpoint().catch(report);
};
async function restore(p:Project,i:number){
  for(const c of p.cards){if(c.image)await pictureReady(c.image);if(c.take&&!clips.has(c.take))clips.set(c.take,await take(p.id,c));}
  if(!p.cards.length||p.cards.some(c=>!c.take))throw Error("That save was made before narration was ready.");
  project=p;display(project,Math.max(0,Math.min(i,p.cards.length-1)));lock(false);
  await checkpoint();
}
wire("undo",async()=>{const p=undo.pop();if(p)await restore(p,current)});
wire("previous",async()=>{
  const p=await invoke<Project>("load_project",{project:project.id,previous:true});validate(p);
  if(!p.cards.every(c=>c.take))throw Error("The previous save was a script draft.");
  remember();await restore(p,current);
});
for(const [id,delta] of [["up",-1],["down",1]] as const)wire(id,async()=>{
  const i=current+delta;if(!project.cards[i])return;
  remember();const [c]=project.cards.splice(current,1);project.cards.splice(i,0,c);
  display(project,i);await checkpoint();
});
for(const icon of icons)el("art").append(new Option(icon,icon));
function editFields(c:Card){
  editAudio(c);sceneSettings(c);el<HTMLDetailsElement>("gallery").open=false;input("credit").value=c.credit||"";
  input("words").value=c.text;input("art").value=c.art;showImage(c.image);input("heading").value=c.heading;
  candidate=undefined;preview=undefined;el("help").textContent="";
}
wire("change",()=>{voice.pause();editFields(project.cards[current]);dialog.showModal()});
wire("dismiss",()=>dialog.close());
dialog.onclose=()=>{audition.pause()};
wire("restore",()=>{
  const c=structuredClone(project.cards[current]);edit(c,c.original);c.art=c.originalArt;editFields(c);
});
input("words").oninput=()=>{
  input("heading").value=headline(input("words").value);
};
async function trial(){
  const old=project.cards[current],words=input("words").value.trim();
  if(!words||words.split(/\s+/).some(w=>w.length>42))throw Error("Use a short, readable sentence.");
  if(!candidate||candidate.text!==words||narrationChanged(candidate)||!preview){
    candidate=structuredClone(old);edit(candidate,words);
    if(narrationChanged(candidate)){
      Object.assign(candidate,settings("sceneReader"));delete candidate.take;
    }
    if(!candidate.take&&el<HTMLSelectElement>("sceneReader").selectedOptions[0]?.disabled)
      throw Error("Select an installed voice under Voice, speed and captions to read the new words.");
    preview=undefined;
    preview=candidate.take?clips.get(candidate.take):await take(project.id,candidate);
  }
  candidate.heading=input("heading").value.trim()||candidate.heading;
  candidate.art=input("art").value as Icon;
  if(!preview)throw Error("The recording could not be read.");
  setOptions(candidate);return {card:candidate,clip:preview};
}
for(const id of ["apply","testVoice"])wire(id,async()=>{
  for(const b of dialog.querySelectorAll("button,input,select,textarea"))b.setAttribute("disabled","");
  audition.pause();el("help").textContent="Preparing the take…";
  try{
    const {card,clip}=await trial();if(!dialog.open)return;
    if(id==="testVoice"){attach(audition,clip);await audition.play();el("help").textContent="";return;}
    const i=current;
    if(project.cards.reduce((n,c,j)=>n+(j===i?(card.ms||0)+(card.hold||0):(c.ms||0)+(c.hold||0)),0)>300000)throw Error("This edit would go over the five-minute preview limit.");
    remember();clips.set(card.take!,clip);project.cards[i]=card;
    display(project,i);await checkpoint();dialog.close();status("Scene updated. The other takes are unchanged.");
  }catch(e){el("help").textContent=String(e)}
  finally{for(const b of dialog.querySelectorAll("button,input,select,textarea"))b.removeAttribute("disabled")}
});
wire("save",async()=>{
  const abort=action();el("saved").hidden=true;
  try{
    if(dirty)await checkpoint();
    const movie=await encode(story(project),audioBuffer(project),input("burn").checked,abort.signal,n=>status("Saving video… "+n+"%"),project.aspect,()=>status("Hardware encoding stopped. Restarting with software."));
    el("cancel").hidden=true;status("Writing the movie and captions…");
    const dir=await save(movie,project.title,project.captions,project.cards.map(c=>c.text).join(" "));
    el("open").hidden=false;el("saved").hidden=false;status("Saved video, captions and transcript in "+dir);
  }catch(e){if(abort.signal.aborted)status("Export canceled. Your project is safe.");else report(e)}
  finally{finish()}
});
wire("open",()=>invoke("show_export",{movie:true}));
wire("folder",()=>invoke("show_export",{movie:false}));
let graphic:string|undefined;
function showImage(data?:string){
  graphic=data;
  el("selectedArt").replaceChildren(data&&pictures.has(data)?pictures.get(data)!.cloneNode():thumbnail(input("art").value as Icon));
  el("picName").textContent=data?"Custom picture":"";
  el("credit").hidden=!data;
}
input("art").onchange=()=>showImage();
wire("choosePic",()=>input("pic").click());
input("pic").onchange=async()=>{
  const f=input("pic").files?.[0];input("pic").value="";
  if(!f)return;
  btn("apply").disabled=true;
  try{
    if(f.size>10000000||!["image/png","image/jpeg","image/webp"].includes(f.type))throw Error("Choose a PNG, JPEG or WebP smaller than 10 MB.");
    const im=await createImageBitmap(f,{resizeWidth:400,resizeQuality:"high"});
    const scale=Math.min(1,400/im.height);
    const cv=document.createElement("canvas");
    cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
    cv.getContext("2d")!.drawImage(im,0,0,cv.width,cv.height);im.close();
    const data=cv.toDataURL("image/png");
    if(project.cards.reduce((n,c,i)=>n+(current===i?0:c.image?.length||0),data.length)>3000000)throw Error("Use fewer pictures in this preview.");
    await pictureReady(data);showImage(data);el("help").textContent="Picture ready. Choose a built-in picture to remove it.";
  }catch(e){el("help").textContent=String(e)}
  finally{btn("apply").disabled=false}
};
input("encoding").value=encoderPreference();
input("encoding").onchange=()=>{
  try{localStorage.setItem("video-encoder",input("encoding").value)}
  catch{input("encoding").value=encoderPreference();status("This computer cannot save the encoding preference.",true)}
};
let advanced=false;
wire("mode",()=>{
  advanced=!advanced;
  btn("mode").textContent=advanced?"Advanced ▾":"Beginner ▾";
  btn("mode").setAttribute("aria-pressed",String(advanced));
  el("advanced").hidden=!advanced;
});
function fitCanvas(p:Project) {
  const aspect=p.aspect||"wide";
  canvas.width=aspect==="wide"?1280:720;
  canvas.height=aspect==="tall"?1280:720;
  input("aspect").value=aspect;
  input("motion").value=p.motion||"draw";
  input("fade").checked=!!p.fade;
}
for(const name of ["aspect","motion","fade"])input(name).onchange=()=>{
  remember();
  project.aspect=input("aspect").value as Project["aspect"];
  project.motion=input("motion").value as Project["motion"];
  project.fade=input("fade").checked;
  fitCanvas(project);renderer=story(project,()=>voice.paused);draw();soon();
};
wire("copy",async()=>{
  if(dirty)await checkpoint();
  const path=await invoke<string>("portable_copy",{project:project.id});
  el("saved").hidden=false;el("open").hidden=true;status("Editable project saved with its narration in "+path);
});
wire("import",()=>input("file").click());
input("file").onchange=async()=>{
  const f=input("file").files?.[0];input("file").value="";
  if(!f)return;
  try{
    if(f.size>70_000_000)throw Error("Choose a project smaller than 70 MB.");
    if(dirty)await checkpoint();
    const loaded=await invoke<Project>("import_copy",new Uint8Array(await f.arrayBuffer()));
    validate(loaded);
    project=loaded;undo=[];clips.clear();script.value=project.draft;refreshCount();
    await prepare();
  }catch(e){report(e)}
};
function validate(p:Project) {
  if(p.version!==1||p.cards.length>90||!Array.isArray(p.notes)||typeof p.draft!=="string"||typeof p.title!=="string"||
    !p.cards.every(c=>icons.includes(c.art)&&typeof c.text==="string"&&typeof c.heading==="string"&&
      (c.voiceId===undefined||(typeof c.voiceId==="string"&&c.voiceId.length<=2048))&&
      [undefined,.85,1,1.15].includes(c.pace)&&(!c.caption||typeof c.caption==="string")&&(!c.take||/^[a-f0-9]{64}$/.test(c.take))&&
      [undefined,0,500,1000,2000].includes(c.hold)&&
      (c.gain===undefined||(Number.isFinite(c.gain)&&c.gain>=0&&c.gain<=1.5))))
    throw Error("This project uses unsupported scene settings.");
}
function wordOptions(card:Card) {
  const anchor=el<HTMLSelectElement>("anchor");
  anchor.replaceChildren();
  card.text.split(/\s+/).forEach((w,i)=>anchor.add(new Option(w+" · "+((card.marks?.[i]||0)/1000).toFixed(2)+" s",String(i))));
  anchor.value=String(card.anchor||0);
  const hint=card.speechMs?("Speech ends at "+(card.speechMs/1000).toFixed(2)+" s. "):"";
  el("markers").textContent=hint+"Word times are local estimates.";
}
function editAudio(c:Card){
  el("fine").hidden=!advanced;
  el<HTMLDetailsElement>("audioOptions").open=false;
  input("correction").value=c.caption||"";
  el("takeNote").textContent=c.origin==="device"?"Using the local voice. A recording replaces only this scene.":"Using your recording. Changing spoken words will generate a new voice.";
  input("shift").value=String((c.shift||0)/1000);input("hold").value=String(c.hold||0);input("gain").value=String(c.gain??1);
  input("locked").checked=!!c.locked;input("layer").value=c.layer||"picture";
  wordOptions(c);
}
function setOptions(c:Card){
  c.image=graphic;c.credit=graphic?input("credit").value.trim():undefined;
  c.shift=Math.max(-3000,Math.min(3000,Number(input("shift").value)*1000));
  c.caption=input("correction").value.trim()||undefined;
  c.gain=Number(input("gain").value);c.hold=Number(input("hold").value);
  c.locked=input("locked").checked;c.anchor=Number(input("anchor").value)||0;
  c.layer=input("layer").value as Card["layer"];
  if(c.anchor>=c.wordIds.length)c.anchor=0;
  const before=project.cards[current];
  if(c.locked&&Math.abs((before.ms||0)+(before.hold||0)-(c.ms||0)-(c.hold||0))>1)
    throw Error("This take changes the scene length. Unlock timing in Advanced or choose another take. Nothing was cut.");
}
let mic:MediaRecorder|undefined;
let deadline=0;
function micState(recording:boolean){
  btn("record").textContent=recording?"Stop recording":"Record my voice";
  btn("record").setAttribute("aria-pressed",String(recording));
  for(const id of ["apply","upload","testVoice","restore"])btn(id).disabled=recording;
}
function stopMic(){
  clearTimeout(deadline);
  if(mic?.state==="recording")mic.stop();
  mic?.stream.getTracks().forEach(t=>t.stop());mic=undefined;micState(false);
}
dialog.addEventListener("close",()=>{stopMic();candidate=undefined;preview=undefined;});
async function importAudio(blob:Blob,origin:"recording"|"import"){
  if(!dialog.open)return;
  const scene=project.cards[current];
  btn("apply").disabled=true;btn("testVoice").disabled=true;
  try{
    if(blob.size>32_000_000)throw Error("Choose a smaller audio file.");
    const src=await decode(await blob.arrayBuffer());
    if(src.duration>120||src.duration<.1)throw Error("Use a clip between 0.1 seconds and two minutes.");
    const mono=new Float32Array(src.length);
    for(let n=0;n<src.numberOfChannels;n++){
      const data=src.getChannelData(n);
      for(let i=0;i<mono.length;i++)mono[i]+=data[i]/src.numberOfChannels;
    }
    const c=structuredClone(scene);edit(c,input("words").value);c.origin=origin;
    const data=await take(project.id,c,wave(mono));
    if(!dialog.open||project.cards[current]!==scene)return;
    Object.assign(c,settings("sceneReader"));candidate=c;preview=data;wordOptions(c);
    el("takeNote").textContent="New take · "+src.duration.toFixed(1)+" seconds. Listen before applying.";
    el("help").textContent="";
  }catch(e){el("help").textContent="Cannot use this recording. Try a WAV, MP3 or M4A supported by this computer. "+String(e)}
  finally{btn("apply").disabled=btn("testVoice").disabled=false}
}
wire("record",async()=>{
  if(mic){stopMic();return}
  audition.pause();btn("record").disabled=true;
  try{
    const stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!dialog.open){stream.getTracks().forEach(t=>t.stop());return}
    try{mic=new MediaRecorder(stream)}catch(e){stream.getTracks().forEach(t=>t.stop());throw e}
    const data:Blob[]=[];const recorder=mic;
    recorder.ondataavailable=e=>data.push(e.data);
    recorder.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(dialog.open)void importAudio(new Blob(data,{type:recorder.mimeType}),"recording")};
    recorder.start();micState(true);deadline=window.setTimeout(stopMic,119000);
    el("help").textContent="Recording on this computer…";
  }catch{stopMic();el("help").textContent="Microphone unavailable. Import audio or use the local voice."}
  finally{btn("record").disabled=false}
});
wire("upload",()=>input("sound").click());
input("sound").onchange=()=>{
  const f=input("sound").files?.[0];input("sound").value="";
  if(f)void importAudio(f,"import");
};

void home().catch(report);

function thumbnail(icon:Icon){
 const cv=document.createElement("canvas");
 cv.width=150;cv.height=125;cv.setAttribute("aria-hidden","true");
 const context=cv.getContext("2d")!;
 context.scale(.5,.5);illustrate(context,icon);return cv;
}
function pictureBrowser(){
 const filter=input("searchArt"),tiles=el("tiles"),gallery=el<HTMLDetailsElement>("gallery");
 const refresh=()=>{
   const q=filter.value.trim().toLowerCase(),best=q?picture(q):undefined;
   tiles.replaceChildren();
   for(const icon of icons){
     if(!icon.toLowerCase().includes(q)&&(best==="Text"||icon!==best))continue;
     const b=document.createElement("button");
     b.type="button";b.append(thumbnail(icon),icon);
     b.setAttribute("aria-pressed",String(!graphic&&icon===input("art").value));
     b.onclick=()=>{input("art").value=icon;showImage();gallery.open=false;input("art").focus()};
     tiles.append(b);
   }
   if(!tiles.childElementCount)tiles.textContent="Try another word or use your own picture.";
 };
 gallery.ontoggle=()=>{if(gallery.open){filter.value="";refresh();filter.focus()}};
 filter.oninput=refresh;
}
const choices=["reader","sceneReader"];
function configureVoices(){
 for(const name of choices){
   const list=el<HTMLSelectElement>(name);
   if(name==="reader")list.add(new Option("Finding voices…",""));
   const speed=el<HTMLSelectElement>(name+"Pace");
   for(const [label,v] of [["Slower","0.85"],["Normal","1"],["Faster","1.15"]])speed.add(new Option(label,v));
   speed.value="1";
 }
 return invoke<string[][]>("voices").then(rows=>{
   const readers=rows.filter(([,label])=>!/\bZira\b/i.test(label));
   for(const name of choices){
     const list=el<HTMLSelectElement>(name);
     if(name==="reader")list.replaceChildren();
     for(const [id,label,lang] of readers)list.add(new Option(label.replace(/^Microsoft /,"")+" · "+lang,id));
   }
   const main=el<HTMLSelectElement>("reader");
   const preferred=readers.find(([id])=>id==="avatar:af_heart")??readers.find(([, ,lang])=>lang==="en-US")??readers[0];
   if(preferred)main.value=preferred[0];
   el("voiceHint").textContent=preferred?.[0].startsWith("avatar:")?
      "Heart and Michael use Avatar’s offline voice engine. The first reading can take a few seconds.":
      preferred?"Using installed Windows voices. Avatar voices are unavailable on this computer.":"Install another English voice to narrate new lessons. Saved projects still play.";
   if(!preferred)el<HTMLDetailsElement>("narration").open=true;
 }).catch(()=>{el("voiceHint").textContent="Could not load voices. You can still open a saved lesson."});
}
const readersReady=configureVoices();
function sceneSettings(c:Card){
 const select=el<HTMLSelectElement>("sceneReader");
 select.querySelector("[data-missing]")?.remove();
 if(!c.voiceId||!Array.from(select.options).some(o=>o.value===c.voiceId)){
   const o=new Option("Saved audio only",c.voiceId||"");o.disabled=true;o.dataset.missing="yes";select.add(o);
 }
 select.value=c.voiceId||"";input("sceneReaderPace").value=String(c.pace??1);
}
function settings(prefix:string){return {voiceId:input(prefix).value,pace:Number(input(prefix+"Pace").value)}}
function narrationChanged(c:Card){
 const {voiceId,pace}=settings("sceneReader");
 return (c.voiceId||"")!==voiceId||(c.pace??1)!==pace;
}
function setupNarration(){
 wire("hearVoice",async()=>{
   await readersReady;
   if(!input("reader").value)throw Error("Choose a voice first.");
   const button=btn("hearVoice");button.disabled=true;button.textContent="Preparing…";
   try{
     const bytes=await invoke<ArrayBuffer>("narrate",{text:"Welcome. Let's explore this idea together.",...settings("reader")});
     const decoded=await decode(bytes);if(el("home").hidden||busy)return;
     attach(audition,decoded.getChannelData(0));await audition.play();
   }finally{button.disabled=false;button.textContent="Hear a sample"}
 });
 for(const name of ["sceneReader","sceneReaderPace"])input(name).onchange=()=>{
   audition.pause();
   el("takeNote").textContent="Changing the voice or speed replaces this scene’s audio when you choose Use changes.";
 };
}
async function sampleLesson(title:string,body:string){
 if(busy)return;
 if(script.value.trim()&&dirty)await checkpoint();
 project=fresh();script.value=body;
 input("columns").checked=false;refreshCount();project.draft=body;project.title=title;soon();
 status("The sample is ready. Choose Make my video.");
}
function starters(){
 const samples:[string,Icon,string][]=[
 ["The water cycle","Water","The sun warms a lake.\nWater evaporates into the air.\nAs the air cools, clouds form.\nRain falls back to the ground.\nRivers carry it back to the lake."],
 ["Giving feedback","Feedback","Start a conversation in private.\nGive a specific example of the work.\nAsk what went well.\nListen without interrupting.\nAgree on one small change."],
 ["An evidence check","Search","What makes a source trustworthy?\nFind the author’s name.\nCheck the publication date.\nRead the original study.\nCompare its findings with the claim."]
 ];
 for(const [title,icon,body] of samples){
   const b=document.createElement("button");b.append(thumbnail(icon),title);
   b.onclick=()=>sampleLesson(title,body).catch(report);el("starters").append(b);
 }
}
pictureBrowser();setupNarration();starters();
