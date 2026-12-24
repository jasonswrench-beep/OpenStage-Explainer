import {lessonClock,sceneTarget,replaceScene,sceneAt} from "./sceneTiming.js";
import {recentDetails,renderRecovery} from "./recovery.js";
import {maxSeconds,maxMs,maxScenes,maxScript,maxPortable,maxManifest,withinDuration,tooLong,tooMany,checkedSampleCount} from "./duration.js";
import {installNavigation,markCurrent,labelScene,focusScript,focusControl} from './firstUse.js';
import {chooseStartingCast} from './startCast.js';
import {kokoro,preferredReader,previewLine,readerGroups,readerLabel} from './voiceChoices.js';
import {backgroundPanel} from './backgroundPanel.js';
import {validateBackgrounds} from './backgroundAssets.js';
import {checkPropMedia,propIds,propPicture,sceneMedia,mergePictures} from './media.js';
import {measureProp} from './props.js';
import {prepareCast,campusLesson as animatedExample,setupExample} from "./animated.js";
import {applyLessonCollection,lessonCollection,lessonCollections,validCollection} from "./lessonCollections.js";
import {applyCastLook,castName,castScenes,castVoice,validCastAssignments,                   } from "./lessonCast.js";
import {sceneLibrary} from "./sceneLibrary.js";
import {stageActionPanel} from "./stageActions.js";
import {characterStyle,validCharacterStyle} from "./characterStyles.js";
import {characterStudio} from "./characterStudio.js";
import {encoderPreference} from "./encoder.js";
import {illustrate} from "./illustrate.js";
import {clock} from "./clock.js";
import {fresh,plan,edit,headline,picture,icons,rebuild,timing,groups,                                } from "./lesson.js";
import {renderImages} from "./materials.js";
import {installMaterials} from "./materialPanel.js";
import {activityMeter} from "./progress.js";
import {save,invoke,encode,rate,decode,inspectExport} from "./export.js";
import {pronunciationRules,retakeReadings} from "./pronunciation.js";
import {installPronunciations} from "./pronunciationPanel.js";
import {take,attach,wave,estimate,storeAudio} from "./audio.js";
import {validMotionLibrary,loadMotion,validBrand,validMedia,mediaData,mount,supported,story,pictureReady,pictures,addCue} from "./director.js";
                                       

const el=                                   (id       )=>document.getElementById(id)     ;
const input=(id       )=>el                  (id);
const btn=(id       )=>el                   (id);
const voice=el                  ("voice"),audition=new Audio();
const canvas=el                   ("board"),ctx=canvas.getContext("2d") ;
const dialog=el                   ("dialog");
const script=el                     ("script");
let project=fresh(),undo          =[],redo          =[],clips=new Map                     ();
let renderer      =()=>{},times         =[],current=-1,raf=0,cc=true,stopAt=Infinity;
let editSerial=0;
let busy=false, timer=0, dirty=false, saving              =Promise.resolve();
let candidate               ,preview                       ;
const status=(msg       ,problem=false)=>{
  el("status").classList.toggle("problem",problem);el("status").textContent=msg;
};
function report(e        ){status(e instanceof Error?e.message:String(e),true)}
function wire(id       ,f            ){
  btn(id).onclick=()=>{Promise.resolve().then(f).catch(report)};
}
function checkpoint(){
  clearTimeout(timer);
  project.revision++;refreshLesson(project);
  const data=structuredClone(project), savedSerial=editSerial;
  el("saveHealth").textContent="Saving a recovery version…";
  const job=saving.catch(()=>{}).then(()=>invoke      ("save_project",{data}));
  saving=job;
  return job.then(()=>{
    if(project.id===data.id && project.revision===data.revision && savedSerial===editSerial){
      dirty=false;el("saveHealth").textContent="Recovery version kept in this tab.";
    }
  },error=>{
    if(project.id===data.id){dirty=true;el("saveHealth").textContent="Autosave failed. Try Save Project."}
    throw error;
  });
}
function soon(){
  clearTimeout(timer);dirty=true;editSerial++;el("saveHealth").textContent="Changes waiting for autosave.";
  timer=window.setTimeout(()=>{checkpoint().then(()=>status("Kept in this tab. Use Save Project before closing.")).catch(report)},15000);
}
function lock(yes        ){
  busy=yes;menuRoot.inert=yes;btn("redo").disabled=yes||!redo.length;el("side").inert=yes;el("sceneRail").inert=yes;
  for(const id of ["animatedExample","peopleExample","filmExample","walkExample","bringAudio","bringScript","clearTrack","replaceText","appendText","discardText","resetCuts"])btn(id).disabled=yes;
  el("cutList").inert=yes;input("lessonCollection").disabled=yes;el("editableExamples").inert=yes;
  for(const id of ["make","try","mode","lessonReadings","import","copy","aspect","motion","fade","back","undo","previous","change","up","down","listen","save","name","style","script","columns","burn","speakerLabels"])
    (el(id)                    ).disabled=yes;
  input("lessonDraftTitle").disabled=yes;el("lessonTemplates").inert=yes;refreshGuide();
  el("startDesign").inert=yes;el("initialCast").inert=yes;el("narration").inert=yes;el("starters").inert=yes;el("recent").inert=yes;el("advanced").inert=yes;
  el("activity").classList.toggle("busy",yes);
  btn("undo").disabled=yes||!undo.length;
  btn("up").disabled=yes||current<=0;
  btn("down").disabled=yes||current>=project.cards.length-1;
}
const positionsBefore=new WeakMap                ();
function remember(){
  redo=[];btn("redo").disabled=true;const before=structuredClone(project);positionsBefore.set(before,current);undo.push(before);if(undo.length>30)undo.shift();
  btn("undo").disabled=false;
}
function loadDraftFields(p        ){
 script.value=p.draft;input("lessonDraftTitle").value=p.title;input("columns").checked=p.columns;
 clearTiming();el("templateNote").textContent="";refreshTemplates();refreshCount();
}
function refreshCount(){
  const n=script.value.trim()?script.value.trim().split(/\s+/).length:0;
  el("count").textContent=n+" word"+(n===1?"":"s");
  refreshGuide();
}
script.oninput=()=>{refreshCount();project.draft=script.value;project.columns=input("columns").checked;
  const first=script.value.trim().split(/[.!?\n]/)[0];
  project.title=input("lessonDraftTitle").value.trim()||(first.length<=48?first:headline(first));soon()};
input("columns").onchange=()=>{project.columns=input("columns").checked;soon()};
wire("try",async()=>sampleLesson("When a deadline changes","A deadline changes. Ask what happened. Check your understanding."));
async function home(){
  if(busy)return;
  voice.pause();audition.pause();
  if(dirty)await checkpoint();
  feedback("");clearTiming();el("edit").classList.remove("bigStage");project=fresh();undo=[];redo=[];btn("redo").disabled=true;clips.clear();pictures.clear();script.value="";input("lessonDraftTitle").value="";input("columns").checked=false;
  el("templateNote").textContent="";refreshTemplates();
  resultLine("");refreshCount();el("home").hidden=false;el("edit").hidden=true;el("recent").replaceChildren();
  el("saved").hidden=true;status("");focusScript();
  await refreshRecent();
}
let libraryRequest=0;
async function refreshRecent(){
  const request=++libraryRequest;
  const rows=await invoke("recent");
  if(request!==libraryRequest)return;
  el("recent").replaceChildren();
  if(!rows.length)el("recent").textContent="Your lessons and their saved versions will appear here.";
  for(const row of rows){
    const b=document.createElement("button"),s=document.createElement("small");
    s.textContent=recentDetails(row);
    b.append(row.title||"Untitled lesson",s);
    b.onclick=async()=>{try{
      if(busy)return;
      if(row.recovered||(row.draft&&row.scenes))return await showRecovery(row.id);
      if(track||pendingText){notice("Finish or remove your import before opening a project.",true);return}
      let p;
      lock(true);
      try{
        if(dirty)await checkpoint();
        try{
          p=await invoke("load_project",{project:row.id,previous:false});
          if(p.id!==row.id)throw Error("Project ID mismatch.");
          validate(p);
        }catch(error){
          lock(false);
          return await showRecovery(row.id,String(error));
        }
        project=p;dirty=false;undo=[];redo=[];clips.clear();pictures.clear();loadDraftFields(p);
      }finally{lock(false)}
      if(!p.cards.length){status("Draft reopened. Check the words, then preview your lesson.");focusScript();return;}
      await prepare();
    }catch(e){report(e)}};
    const recovery=document.createElement("button"),entry=document.createElement("div");
    recovery.textContent="Recovery";recovery.setAttribute("aria-label","Recovery for "+(row.title||"Untitled lesson"));
    recovery.onclick=()=>void showRecovery(row.id).catch(report);
    entry.className="recentEntry";entry.classList.toggle("saveWarning",!!row.recovered);
    entry.append(b,recovery);el("recent").append(entry);
  }
}
const playhead=lessonClock(voice,attach,draw);
function draw(ms=playhead.read()){
  renderer(ctx,ms,cc);
  input("seek").value=String(ms);
  el("now").textContent=clock(ms);
  const selected=sceneAt(times,ms);
  if(project.cards[selected])syncStage(project.cards[selected],selected,ms-(times[selected]||0));
  if(selected!==current){
    const previous=current,items=el("steps").children;
    current=selected;
    const parts=el("timeline").children;
    markCurrent(items,parts,current,previous);
    const part=parts[current],rail=el("timeline");
    if(part&&rail.clientWidth){
      const x=part.getBoundingClientRect(),view=rail.getBoundingClientRect();
      if(x.left<view.left||x.right>view.right)rail.scrollLeft+=x.left-view.left-(view.width-x.width)/2;
    }
    if(document.activeElement!==el("sceneNumber"))input("sceneNumber").value=String(current+1);
    const row=items[current]               ;
    if(row){
      const box=el("steps"), r=row.getBoundingClientRect(),b=box.getBoundingClientRect();
      if(r.top<b.top||r.bottom>b.bottom)box.scrollTop+=r.top-b.top-12;
    }
    btn("up").disabled=busy||current===0;btn("down").disabled=busy||current>=times.length-1;
    btn("adjustPreviousCut").disabled=!adjacentNarration(current);
  }
}
function jump(ms){stopAt=Infinity;playhead.seek(ms)}
function select(i       ){voice.pause();jump(times[i]||0)}
el("sceneJump").onsubmit=event=>{
  event.preventDefault();
  const number=input("sceneNumber").valueAsNumber;
  if(busy||!Number.isInteger(number)||number<1||number>times.length)return;
  select(number-1);focusControl("current");
};
function tick(){
  if(playhead.read()>=stopAt){voice.pause();jump(Math.max(0,stopAt-50));return}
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
function audioBuffer(p        ,music=loadedMusic?.take===p.soundtrack?.take?loadedMusic?.data:undefined){
  const length=checkedSampleCount(p.cards,clips,rate);
  const out=new AudioBuffer({numberOfChannels:1,length,sampleRate:rate});
  const samples=out.getChannelData(0),regions=[];
  let offset=0;
  // Mix into the final buffer once, including the silence for pauses.
  for(const c of p.cards){
    const data=clips.get(c.take);
    const count=data.length+Math.round((c.hold||0)*rate/1000);
    const region=samples.subarray(offset,offset+count);
    const gain=(c.gain??1)*(p.evenNarration?narrationScale(data,rate):1);
    if(gain===1)region.set(data);
    else for(let i=0;i<data.length;i++)region[i]=Math.max(-1,Math.min(1,data[i]*gain));
    if(c.chime)addCue(region,c,rate);
    regions.push({samples:count,muted:!!c.musicMuted});
    offset+=count;
  }
  if(music&&p.soundtrack)addSoundtrack(samples,music,p.soundtrack,regions,rate);
  return out;
}
function display(p        ,index       ){
  const combined=audioBuffer(p);
  fitCanvas(p);refreshLesson(p);input("speakerLabels").checked=!!p.speakerLabels;renderer=story(p,()=>voice.paused,clips);times=timing(p);current=-1;
  el("home").hidden=true;el("edit").hidden=false;el("saved").hidden=true;
  el("notes").hidden=!p.notes.length;el("notes").querySelector("p") .textContent=p.notes.join(" · ");
  input("name").value=p.title;input("style").value=p.style;
  el("sceneCount").textContent=p.cards.length+" total";
  el("sceneJump").hidden=p.cards.length<8;
  input("sceneNumber").max=String(p.cards.length);
  input("sceneNumber").value=String(index+1);
  el("total").textContent=clock(combined.duration*1000);
  input("seek").max=String(combined.duration*1000);
  el("steps").replaceChildren();el("timeline").replaceChildren();
  p.cards.forEach((c,i)=>{
    const b=document.createElement("button"),time=document.createElement("span"),words=document.createElement("span");
    time.textContent=clock(times[i]);words.textContent=c.text;
    b.append(time,mediaData(p,c)&&pictures.has(mediaData(p,c) )?pictures.get(mediaData(p,c) ) .cloneNode():thumbnail(c.art),words);b.onclick=()=>select(i);el("steps").append(b);
    const part=document.createElement("button");
    part.textContent=String(i+1);part.title=c.text;part.style.flexGrow=String(c.ms||1);
    part.onclick=()=>select(i);el("timeline").append(part);labelScene(b,part,i,p.cards.length,c.text);
  });
  stopAt=Infinity;playhead.load(combined.getChannelData(0),times[index]||0);
  btn("play").textContent="Play";
}
async function loadTake(c,repeated){
  const art=mediaData(project,c);if(art)await pictureReady(art);
  if(c.take&&clips.has(c.take)&&c.ms!==undefined&&Math.abs(clips.get(c.take) .length-c.ms*rate/1000)<1)return;
  const key=!c.take&&repeated?JSON.stringify([c.text,c.voiceId,c.pace??1]):undefined;
  if(key&&repeated.has(key)){
    const {take:recording,ms,speechMs,marks}=repeated.get(key);
    Object.assign(c,{take:recording,ms,speechMs,marks:marks.slice(),origin:"device"});return;
  }
  const data=await take(project.id,c,undefined,project.pronunciations);
  clips.set(c.take,data);
  if(key)repeated.set(key,c);
}
const meter=activityMeter(el);
function action(){
  lock(true);voice.pause();meter.start();el("cancel").hidden=false;btn("cancel").disabled=false;
  const control=new AbortController();
  focusControl("cancel");
  btn("cancel").onclick=()=>{control.abort();btn("cancel").disabled=true;status("Stopping after the current step…")};
  return control;
}
function finish(after){meter.stop();el("cancel").hidden=true;lock(false);
 if(after)after();else if(el("edit").hidden)focusScript();else focusControl("play");
}
async function prepare(index=0,generate=false){
  const abort=action();
  let scene=0;
  try{
    status(generate?"Preparing your lesson…":"Opening your lesson…");
    await prepareCast(project);
    await loadMotion(project);
    await loadSoundtrack(project);
    for(const item of project.media||[])await pictureReady(item.data);
    abort.signal.throwIfAborted();
    if(generate)await checkpoint();
    let samples=0;
    // Reuse only identical lines within one run. Explicit retakes always
    // reach the selected voice, even after a changed pronunciation.
    const repeated=generate?new Map():null;
    for(const [i,c] of project.cards.entries()){
      abort.signal.throwIfAborted();scene=i+1;
      const activity=generate?"Narration":"Loading scenes";
      meter.progress(activity,i,project.cards.length);
      const detail="Scene "+scene+" of "+project.cards.length;
      if(i===0&&!c.take&&kokoro(c.voiceId))status(detail+" · Getting Kokoro ready on this computer…");
      else if(i<3||i%5===0||i===project.cards.length-1)
        status(detail+(generate&&i>0?" · Play the first scene while the others are prepared.":" · Preparing…"));
      await loadTake(c,repeated);abort.signal.throwIfAborted();
      if(i%32===31)await new Promise(resolve=>setTimeout(resolve,0));
      meter.progress(activity,i+1,project.cards.length);
      samples+=clips.get(c.take).length+Math.round((c.hold||0)*rate/1000);
      if(samples>rate*maxSeconds)throw Error(tooLong);
      if(i===0&&generate)display({...project,cards:[c],captions:[],assets:{}},0);
    }
    scene=0;
    abort.signal.throwIfAborted();
    if(generate)await checkpoint();
    display(project,index);status("Ready to play. Choose a scene to change its words or picture.");
  }catch(e){
    voice.pause();el("home").hidden=false;el("edit").hidden=true;
    if(abort.signal.aborted)status("Stopped. Your script is still here.");
    else if(scene)status("Scene "+scene+" · "+(e.message??String(e))+" Your script is still here.",true);
    else report(e);
  }finally{finish()}
}
wire("make",async()=>{
  if(busy)return;
  if(pendingText){notice("Choose Replace, Append or Cancel before continuing.",true);return}
  if(track){try{await createRecording(track)}catch(e){notice(String(e),true)}return}
  await readersReady;
  if(!input("reader").value)throw Error("Choose an available voice before making a new lesson.");
  stopVoiceSample();
  const source=script.value;
  if(source.length>maxScript)throw Error("Split the script into parts of 128,000 characters or fewer. Your text is still here.");
  const result=buildPairedDraft()??(namedMode()?dialogue(source,input("columns").checked,false):plan(source,input("columns").checked));
  designNewLesson(result.cards,result);applyPairedSpeakers(result.cards);for(const card of result.cards)assignReader(card);
  if(project.cards.length)project=Object.assign(fresh(),{collection:project.collection,castAssignments:project.castAssignments,pronunciations:project.pronunciations});
  Object.assign(project,result,{source,draft:source,columns:input("columns").checked});
  if(!project.title.trim())project.title=groups(result.cards[0].text,40,6)[0];
  if(project.columns&&!input("lessonDraftTitle").value.trim())project.title=result.cards[0].heading;
  undo=[];redo=[];btn("redo").disabled=true;clips.clear();await prepare(0,true);
});
wire("back",()=>{startCast.restore();loadStartDesigns();return home()});
const sampleLink=el                   ("sampleLink");
sampleLink.onclick=async event=>{
  event.preventDefault();
  if(busy)return;
  if(track||pendingText){notice("Finish or remove your import before opening the example.",true);return}
  lock(true);
  try{
    if(dirty)await checkpoint();
    lock(false);await demoLesson();
  }catch(error){lock(false);report(error)}
};
let editingTitle=false;
input("name").onblur=()=>{editingTitle=false};
input("name").oninput=()=>{
  if(!editingTitle&&!busy){remember();editingTitle=true}
  project.title=input("name").value.trim()||"Untitled lesson";draw();soon();
};
input("style").onchange=async()=>{
  remember();project.style=input("style").value                    ;renderer=story(project,()=>voice.paused,clips);draw();await checkpoint().catch(report);
};
async function restore(p        ,i       ){
  await loadMotion(p);
  await loadSoundtrack(p);
  for(const item of p.media||[])await pictureReady(item.data);for(const c of p.cards){const art=mediaData(p,c);if(art)await pictureReady(art);if(c.take&&!clips.has(c.take))clips.set(c.take,await take(p.id,c));}
  if(!p.cards.length||p.cards.some(c=>!c.take))throw Error("That save was made before narration was ready.");
  project=p;display(project,Math.max(0,Math.min(i,p.cards.length-1)));lock(false);
  await checkpoint();
}
async function historyStep(back        ){
 if(busy)return;
 const from=back?undo:redo,to=back?redo:undo,p=from.pop();if(!p)return;
 const before=structuredClone(project);positionsBefore.set(before,current);to.push(before);voice.pause();lock(true);
 try{await restore(p,positionsBefore.get(p)??current);feedback(back?"Undone.":"Redone.")}
 catch(e){if(project!==p){to.pop();from.push(p)}else dirty=true;throw e}
 finally{lock(false);focusControl("current")}
}
wire("undo",()=>historyStep(true));wire("redo",()=>historyStep(false));
wire("previous",()=>showRecovery(project.id));
for(const [id,delta] of [["up",-1],["down",1]]         )wire(id,async()=>{
  const i=current+delta;if(!project.cards[i])return;
  remember();const [c]=project.cards.splice(current,1);project.cards.splice(i,0,c);
  display(project,i);await checkpoint();
});
for(const icon of icons)el("art").append(new Option(icon,icon));
function editFields(c     ){
  editAudio(c);sceneSettings(c);el                    ("gallery").open=false;input("credit").value=c.credit||"";
  input("words").value=c.text;input("art").value=c.art;showImage(c.image);input("heading").value=c.heading;
  candidate=undefined;preview=undefined;el("help").textContent="";
}
let editing;
function editingIndex(draft){return sceneTarget(project,editing?.index,editing?.card,draft)}
wire("change",()=>{voice.pause();editing={index:current,card:project.cards[current]};editFields(editing.card);dialog.showModal()});
wire("dismiss",()=>dialog.close());
dialog.onclose=()=>{audition.pause()};
wire("restore",()=>{
  const c=structuredClone(project.cards[editingIndex()]);edit(c,c.original);c.art=c.originalArt;editFields(c);
});
input("words").oninput=()=>{
  input("heading").value=headline(input("words").value);
};
async function trial(){
  const old=project.cards[editingIndex()],words=input("words").value.trim();
  if(!words||words.split(/\s+/).some(w=>w.length>42))throw Error("Use a short, readable sentence.");
  if(!candidate||candidate.text!==words||narrationChanged(candidate)||!preview){
    candidate=structuredClone(old);edit(candidate,words);
    if(old.origin==="import"&&old.continuous&&old.take&&!narrationChanged(old)){
      const pcm=clips.get(old.take) ;
      Object.assign(candidate,{take:old.take,origin:"import",continuous:true,ms:old.ms,speechMs:old.speechMs,marks:estimate(words,pcm,pcm.length),untranscribed:words===old.text&&old.untranscribed});
    }
    if(narrationChanged(candidate)){
      Object.assign(candidate,settings("sceneReader"));delete candidate.cueWindow;delete candidate.take;delete candidate.turns;delete candidate.lipKeys;
    }
    if(!candidate.take&&el                   ("sceneReader").selectedOptions[0]?.disabled)
      throw Error("Select an installed voice under Voice, speed and captions to read the new words.");
    if(!candidate.take){delete candidate.turns;delete candidate.lipKeys}
    preview=undefined;
    preview=candidate.take?clips.get(candidate.take):await take(project.id,candidate,undefined,project.pronunciations);
  }
  candidate.heading=input("heading").value.trim()||candidate.heading;
  candidate.art=input("art").value        ;
  if(!preview)throw Error("The recording could not be read.");
  setOptions(candidate);return {card:candidate,clip:preview};
}
for(const id of ["apply","testVoice"])wire(id,async()=>{
  for(const b of dialog.querySelectorAll("button,input,select,textarea"))b.setAttribute("disabled","");
  audition.pause();el("help").textContent="Preparing the take…";
  try{
    const target=editing;
    const {card,clip}=await trial();if(!dialog.open||target!==editing)return;
    if(id==="testVoice"){attach(audition,clip);await audition.play();el("help").textContent="";return;}
    const i=editingIndex(card);
    if(!withinDuration(project.cards.reduce((n,c,j)=>n+(j===i?(card.ms||0)+(card.hold||0):(c.ms||0)+(c.hold||0)),0)))throw Error(tooLong);
    remember();clips.set(card.take ,clip);project.cards[i]=card;
    display(project,i);await checkpoint();dialog.close();status("Scene updated. The other takes are unchanged.");focusControl("current");
  }catch(e){el("help").textContent=String(e)}
  finally{for(const b of dialog.querySelectorAll("button,input,select,textarea"))b.removeAttribute("disabled");if(dialog.open)focusControl(id==="testVoice"?"testVoice":"words")}
});
function resultLine(text       ){
  el("resultLine").textContent=text;el("resultLine").hidden=!text;
}
function showSavedResult(text,movie=false){
  el("saved").hidden=false;
  el("open").hidden=!movie;
  const checker=el("checkExport");
  if(checker)checker.hidden=!movie;
  resultLine(text);
}
wire("startExport",()=>exportLesson(false));
async function exportLesson(materialsOnly){
  if(busy||!exportDialog.open||btn(materialsOnly?"saveMaterials":"startExport").disabled)return;
  const extras=materials.read();if(!extras)return;
  const {profile,renderProject,burn,resources,bundle,includeSource}=outputSettings();
  exportDialog.close();
  const abort=action();let exported=false,movie;
  try{
    status(materialsOnly?"Preparing teaching files…":"Preparing to export…");
    if(!await invoke("choose_output",{movie:!materialsOnly,title:project.title,bundle:!materialsOnly&&bundle})){
      status("Export canceled.");return;
    }
    resultLine("");el("saved").hidden=true;
    if(dirty||(!materialsOnly&&includeSource))await checkpoint();
    await prepareCast(renderProject);
    abort.signal.throwIfAborted();
    const audio=materialsOnly?null:audioBuffer(project);
    let announced=-1;
    movie=materialsOnly?await invoke("begin_video"):await encode(
      story(renderProject,()=>false,clips),audio,burn,abort.signal,(percent,frames,count)=>{
        meter.progress("Video frames",frames,count);
        const step=Math.floor(percent/5)*5;
        if(step!==announced){announced=step;status("Exporting video… "+step+"%")}
      },profile.aspect,()=>{announced=-1;status("Hardware encoding stopped. Restarting with software.")},profile);
    if(extras.posterScene||extras.sceneImages.length){
      await renderImages({movie,settings:extras,profile,project,times,
        paint:story({...renderProject,motion:"still"},()=>true,clips),invoke,signal:abort.signal,
        progress:(i,n)=>{meter.progress("Scene images",i,n);status("Drawing image "+(i+1)+" of "+n+"…")}});
    }
    abort.signal.throwIfAborted();
    el("cancel").hidden=true;meter.progress("Saving files",0,0);
    status(materialsOnly?"Saving teaching files…":bundle?"Writing the lesson ZIP…":"Writing the movie and captions…");
    const dir=await save(movie,project.title,materialsOnly?[]:project.captions,materialsOnly?"":accessibleTranscript(project),
      materialsOnly?{...extras,materialsOnly:true}:{...teachingExports(project,resources),...extras,bundle,
      durationMs:Math.round(audio.duration*1000),sourceProject:includeSource?{id:project.id,revision:project.revision}:undefined});
    movie=undefined;
    const message=materialsOnly?"Teaching files saved to ":bundle?"Lesson ZIP exported to ":"Video exported to ";
    showSavedResult(message+dir,!materialsOnly&&!bundle);
    exported=true;status("");
  }catch(e){
    if(abort.signal.aborted)status("Export canceled. Your project is safe.");
    else report(e);
  }finally{
    if(movie!==undefined)await invoke("cancel_video",{id:movie}).catch(()=>{});
    await invoke("forget_output").catch(()=>{});finish(()=>focusControl(exported?"exportResult":"save"))
  }
}
wire("open",()=>invoke("show_export",{movie:true}));
wire("folder",()=>invoke("show_export",{movie:false}));
let graphic                 ;
function showImage(data        ){
  graphic=data;
  el("selectedArt").replaceChildren(data&&pictures.has(data)?pictures.get(data) .cloneNode():thumbnail(input("art").value        ));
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
    cv.getContext("2d") .drawImage(im,0,0,cv.width,cv.height);im.close();
    const data=cv.toDataURL("image/png");
    if(project.cards.reduce((n,c,i)=>n+(current===i?0:c.image?.length||0),data.length)>3000000)throw Error("Use fewer pictures in this preview.");
    checkProjectSize({...project,cards:project.cards.map((card,i)=>i===current?{...card,image:data}:card)});
    await pictureReady(data);showImage(data);el("help").textContent="Picture ready. Choose a built-in picture to remove it.";
  }catch(e){el("help").textContent=String(e)}
  finally{btn("apply").disabled=false}
};
input("encoding").value=encoderPreference();
input("encoding").onchange=()=>{
  try{localStorage.setItem("video-encoder",input("encoding").value)}
  catch{input("encoding").value=encoderPreference();status("This tab cannot save the encoding preference.",true)}
};
let advanced=false;
wire("mode",()=>{
  advanced=!advanced;
  btn("mode").textContent=advanced?"Advanced ▾":"Beginner ▾";
  btn("mode").setAttribute("aria-pressed",String(advanced));
  el("advanced").hidden=!advanced;
});
function fitCanvas(p        ) {
  const aspect=p.aspect||"wide";
  canvas.width=aspect==="wide"?1280:720;
  canvas.height=aspect==="tall"?1280:720;
  input("aspect").value=aspect;
  input("motion").value=p.motion||"draw";
  input("fade").checked=!!p.fade;
}
for(const name of ["aspect","motion","fade"])input(name).onchange=()=>{
  remember();
  project.aspect=input("aspect").value                     ;
  project.motion=input("motion").value                     ;
  project.fade=input("fade").checked;
  fitCanvas(project);renderer=story(project,()=>voice.paused,clips);draw();soon();
};
wire("copy",async()=>{
  voice.pause();lock(true);
  try{
    if(!await invoke         ("choose_output",{movie:false,title:project.title})){
      status("Project save canceled.");return;
    }
    resultLine("");el("saved").hidden=true;
    if(dirty)await checkpoint();
    const path=await invoke        ("portable_copy",{project:project.id});
    showSavedResult("Editable project saved to "+path);status("");
  }finally{await invoke("forget_output").catch(()=>{});lock(false);focusControl("copy")}
});
wire("import",()=>{if(track||pendingText){notice("Finish or remove your import before opening a project.",true);return}input("file").click()});
input("file").onchange=async()=>{
  const f=input("file").files?.[0];input("file").value="";
  if(!f||busy||track||pendingText)return;
  lock(true);
  try{
    if(f.size>maxPortable)throw Error("Choose a project up to 512 MiB.");
    if(dirty)await checkpoint();
    const loaded=await invoke         ("import_copy",new Uint8Array(await f.arrayBuffer()));
    validate(loaded);
    project=loaded;dirty=false;undo=[];redo=[];btn("redo").disabled=true;clips.clear();loadDraftFields(loaded);
    await prepare();
  }catch(e){report(e)}finally{lock(false)}
};
function validate(p        ) {
  pronunciationRules(p.pronunciations);
  validateBackgrounds(p);
  if(Array.isArray(p.cards)&&p.cards.every(c=>c&&Number.isFinite(c.ms)&&c.ms>=0)&&!withinDuration(p.cards.reduce((total,c)=>total+c.ms+(c.hold??0),0)))throw Error(tooLong);
  if(!Array.isArray(p.cards)||!validCharacterStyle(p.characterStyle)||!validCollection(p.collection)||!validCastAssignments(p.castAssignments)||!validTemplateScenes(p.draftLayout)||!validCaptionDisplay(p.captionDisplay)||!validSoundtrack(p.soundtrack)||(p.evenNarration!==undefined&&typeof p.evenNarration!=="boolean")||!validMotionLibrary(p)||(p.speakerLabels!==undefined&&typeof p.speakerLabels!=="boolean")||!validMedia(p.media)||!validBrand(p.brand)||(p.brand?.logoId&&!p.media?.some(x=>x.id===p.brand?.logoId))||!validShelf(p.setups,p.castList)||p.version!==1||p.cards.length>maxScenes||!Array.isArray(p.notes)||typeof p.draft!=="string"||typeof p.title!=="string"||
    !p.cards.every(c=>supported(c)&&(!c.cueWindow||(Array.isArray(c.cueWindow)&&c.cueWindow.length===2&&c.cueWindow.every(Number.isFinite)&&c.cueWindow[0]>=0&&c.cueWindow[1]>c.cueWindow[0]&&c.cueWindow[1]<=maxMs))&&icons.includes(c.art)&&typeof c.text==="string"&&typeof c.heading==="string"&&(c.mediaId===undefined||typeof c.mediaId==="string"&&!!p.media?.some(x=>x.id===c.mediaId))&&
      (c.voiceId===undefined||(typeof c.voiceId==="string"&&c.voiceId.length<=2048))&&
      [undefined,.85,1,1.15].includes(c.pace)&&(!c.caption||typeof c.caption==="string")&&(!c.take||/^[a-f0-9]{64}$/.test(c.take))&&
      [undefined,0,500,1000,2000,5000,8000,12000].includes(c.hold)&&
      (c.gain===undefined||(Number.isFinite(c.gain)&&c.gain>=0&&c.gain<=1.5))))
    throw Error("This project uses unsupported scene settings.");
  checkPropMedia(p);
}
function wordOptions(card     ) {
  const anchor=el                   ("anchor");
  anchor.replaceChildren();
  card.text.split(/\s+/).forEach((w,i)=>anchor.add(new Option(w+" · "+((card.marks?.[i]||0)/1000).toFixed(2)+" s",String(i))));
  anchor.value=String(card.anchor||0);
  const hint=card.speechMs?("Speech ends at "+(card.speechMs/1000).toFixed(2)+" s. "):"";
  el("markers").textContent=hint+"Word times are local estimates.";
}
function editAudio(c     ){
  el("fine").hidden=!advanced;
  el                    ("audioOptions").open=false;
  input("correction").value=c.caption||"";
  el("takeNote").textContent=c.continuous?"Your recording stays in place when you edit the words. Choosing a different voice replaces it.":c.origin==="device"?"Using the local voice. A recording replaces only this scene.":"Using your recording. Changing spoken words will generate a new voice.";
  input("shift").value=String((c.shift||0)/1000);input("hold").value=String(c.hold||0);input("gain").value=String(c.gain??1);
  input("locked").checked=!!c.locked;input("layer").value=c.layer||"picture";
  wordOptions(c);
}
function setOptions(c     ){
  delete c.mediaId;c.image=graphic;c.credit=graphic?input("credit").value.trim():undefined;
  c.shift=Math.max(-3000,Math.min(3000,Number(input("shift").value)*1000));
  c.caption=input("correction").value.trim()||undefined;
  c.gain=Number(input("gain").value);c.hold=Number(input("hold").value);
  c.locked=input("locked").checked;c.anchor=Number(input("anchor").value)||0;
  c.layer=input("layer").value                 ;
  if(c.anchor>=c.wordIds.length)c.anchor=0;
  const before=project.cards[editingIndex()];
  if(c.locked&&Math.abs((before.ms||0)+(before.hold||0)-(c.ms||0)-(c.hold||0))>1)
    throw Error("This take changes the scene length. Unlock timing in Advanced or choose another take. Nothing was cut.");
}
let mic                        ;
let deadline=0;
function micState(recording        ){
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
async function importAudio(blob     ,origin                     ){
  if(!dialog.open)return;
  const scene=project.cards[editingIndex()];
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
    const c=structuredClone(scene);edit(c,input("words").value);delete c.cueWindow;delete c.turns;delete c.lipKeys;delete c.continuous;delete c.untranscribed;c.origin=origin;
    const data=await take(project.id,c,wave(mono));
    if(!dialog.open||editing?.card!==scene||project.cards[editing.index]!==scene)return;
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
    const data       =[];const recorder=mic;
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

const {syncStage,addMediaProp}=mount({
  beginProps:()=>{
    if(busy||current<0||!project.cards[current])return;
    voice.pause();
    return {project,index:current,card:project.cards[current],serial:editSerial};
  },
  samePropScene:opened=>!!opened&&!busy&&project===opened.project&&current===opened.index&&
    project.cards[current]===opened.card&&editSerial===opened.serial,
  paintProps:(canvas,next)=>{
    const local=Math.max(0,playhead.read()-times[current]);
    const moment=Math.min(Math.max(0,next.cards[current].ms-1),local<100?1000:local);
    story(next,()=>true,clips)(canvas.getContext('2d'),times[current]+moment,cc);
  },
  checkProps:next=>{checkProjectSize(next);validate(next)},
  openScene:(name,applied)=>openTeachingScene(name,applied),
  applyStyle:style=>{
    if(busy||current<0||characterStyle(project.characterStyle).id===style)return false;
    const at=playhead.read();
    voice.pause();remember();project.characterStyle=style;
    renderer=story(project,()=>voice.paused,clips);
    syncStage(project.cards[current],current,at-times[current],true);draw(at);soon();
    feedback(characterStyle(style).name+" applied to the lesson. Undo is available.");
    return true;
  },
  stylePainter:style=>{
    const at=times[current]||0,paint=story({...project,characterStyle:style},()=>true,clips);
    return (context,local,show)=>paint(context,at+local,show);
  },
  musicEnd:()=>project.soundtrack?.loop?Infinity:(loadedMusic?.data.length??0)*1000/rate,
  project:()=>project,
  previewProp:(p,[x,z])=>{const old=[p.x,p.z];try{p.x=x;p.z=z;renderer(ctx,playhead.read(),cc)}finally{[p.x,p.z]=old}},
  pause:()=>voice.pause(),
  seek:ms=>{voice.pause();jump((times[current]||0)+ms)},
  repaint:()=>draw(),
  preview:(m,[x,y])=>{
    if(!m)return;
    const old=[m.x,m.y];
    try{m.x=x;m.y=y;renderer(ctx,playhead.read(),cc)}
    finally{[m.x,m.y]=old}
  },
  local:()=>Math.max(0,playhead.read()-(times[current]||0)),
  edit:(change,audio)=>{
    if(busy||current<0||!project.cards[current])return;
    const i=current,card=project.cards[i],ms=playhead.read();
    voice.pause();remember();change(card);refreshLesson(project);
    const sceneButton=el("steps").children[i];
    if(sceneButton)sceneButton.children[1].replaceWith(mediaData(project,card)&&pictures.has(mediaData(project,card) )?pictures.get(mediaData(project,card) ) .cloneNode():thumbnail(card.art));
    if(audio){
      const mixdown=audioBuffer(project);
      stopAt=Infinity;playhead.load(mixdown.getChannelData(0),ms);
    }
    renderer=story(project,()=>voice.paused,clips);
    syncStage(card,i,ms-times[i],true);draw(ms);soon();
  }
});


function thumbnail(icon     ){
 const cv=document.createElement("canvas");
 cv.width=150;cv.height=125;cv.setAttribute("aria-hidden","true");
 const context=cv.getContext("2d") ;
 context.scale(.5,.5);illustrate(context,icon);return cv;
}
function pictureBrowser(){
 const filter=input("searchArt"),tiles=el("tiles"),gallery=el                    ("gallery");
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
let auditionRequest=0;
function stopVoiceSample(){auditionRequest++;audition.pause()}
function updateReaderHint(){
 const main=el("reader"),id=main.value;
 el("narration").querySelector("summary").textContent="Voice, speed and pronunciations"+
   (kokoro(id)?" · "+main.selectedOptions[0].text.split(" · ")[0]+" (Kokoro)":"");
 el("voiceHint").textContent=kokoro(id)?
   "Kokoro works offline. The first reading may take a little longer.":
   id==="silent"?"New scripts use silent timing. Import audio or record your own voice.":
   !id?"No voices found. Import audio or open a saved lesson.":
   Array.from(main.options).some(o=>kokoro(o.value))?"Using a system voice. Choose a Kokoro voice for offline narration.":
   "Kokoro is unavailable. Using a system voice. Saved narration still plays.";
}
async function refreshVoices(){
 const readers=(await invoke("voices")).filter(([,label])=>!/\bZira\b/i.test(label));
 const preferred=preferredReader(readers);
 for(const name of [...choices,"secondVoice","offVoice"]){
   const list=el(name),old=list.value,role=!choices.includes(name);
   if(role&&!list.options.length)continue;
   list.replaceChildren();
   if(role)list.add(new Option("Same as main voice",""));
   for(const [label,items] of readerGroups(readers)){
     if(role&&label==="Timing")continue;
     const group=document.createElement("optgroup");group.label=label;
     for(const row of items)group.append(new Option(readerLabel(row),row[0]));
     list.append(group);
   }
   if(role){list.disabled=list.options.length===1;btn(name+"Test").hidden=list.disabled}
   if(Array.from(list.options).some(o=>o.value===old))list.value=old;
   else if(!role&&preferred)list.value=preferred[0];
 }
 btn("hearVoice").disabled=!preferred;
 if(!preferred)el("narration").open=true;
 updateReaderHint();
}
function configureVoices(){
 for(const name of choices){
   const list=el                   (name);
   if(name==="reader")list.add(new Option("Finding voices…",""));
   const speed=el                   (name+"Pace");
   for(const [label,v] of [["Slower","0.85"],["Normal","1"],["Faster","1.15"]])speed.add(new Option(label,v));
   speed.value="1";
 }
 el("reader").addEventListener("change",()=>{stopVoiceSample();updateReaderHint()});
 el("readerPace").addEventListener("change",stopVoiceSample);
 for(const id of ["secondVoice","offVoice"])el(id).addEventListener("change",stopVoiceSample);
 el("narration").addEventListener("toggle",()=>{if(!el("narration").open)stopVoiceSample()});
 return refreshVoices().catch(()=>{
   el("reader").replaceChildren();btn("hearVoice").disabled=true;
   el("voiceHint").textContent="Could not load voices. You can still open a saved lesson.";
 });
}
const readersReady=configureVoices();
installPronunciations({
  project:()=>project,current:()=>current,ready:readersReady,
  pause:()=>{voice.pause();stopVoiceSample()},
  speak:(text,voiceId)=>invoke("narrate",{text,voiceId,pace:1}),
  async save(rules,editing,signal,progress){
    if(busy)throw Error("Wait for the current task to finish.");
    if(JSON.stringify(project.pronunciations??[])===JSON.stringify(rules))return;
    if(!editing){
      checkProjectSize({...project,pronunciations:rules});
      project.pronunciations=rules;soon();status("Pronunciations saved for this lesson.");return;
    }
    const owner=project.id,index=current;
    lock(true);
    try{
      const update=await retakeReadings(project,rules,{
        signal,progress,available:availableVoice,
        read:(card,readings)=>take(owner,card,undefined,readings)
      });
      const next={...project,cards:update.cards,pronunciations:rules};
      validate(next);checkProjectSize(next);
      signal.throwIfAborted();
      for(const [key,data] of update.audio)clips.set(key,data);
      commitScenes(next.cards,index,update.count?"Updated narration in "+update.count+" scene"+(update.count===1?"":"s")+". Undo is available.":"Pronunciations saved. Undo is available.");
      project.pronunciations=rules;
    }finally{lock(false)}
  }
});
function sceneSettings(c     ){
 const select=el                   ("sceneReader");
 select.querySelector("[data-missing]")?.remove();
 if(!c.voiceId||!Array.from(select.options).some(o=>o.value===c.voiceId)){
   const o=new Option("Saved audio only",c.voiceId||"");o.disabled=true;o.dataset.missing="yes";select.add(o);
 }
 select.value=c.voiceId||"";input("sceneReaderPace").value=String(c.pace??1);
}
function settings(prefix       ){return {voiceId:input(prefix).value,pace:Number(input(prefix+"Pace").value)}}
function narrationChanged(c     ){
 const {voiceId,pace}=settings("sceneReader");
 return (c.voiceId||"")!==voiceId||(c.pace??1)!==pace;
}
function setupNarration(){
 wire("hearVoice",async()=>{
   await readersReady;
   if(!input("reader").value)throw Error("Choose a voice first.");
   stopVoiceSample();
   const token=auditionRequest,button=btn("hearVoice");button.disabled=true;button.textContent="Preparing…";
   try{
     const bytes=await invoke("narrate",{text:previewLine,preview:true,...settings("reader")});
     const decoded=await decode(bytes);if(token!==auditionRequest||el("home").hidden||busy)return;
     attach(audition,decoded.getChannelData(0));await audition.play();
   }finally{button.disabled=false;button.textContent="Hear a sample"}
 });
 for(const name of ["sceneReader","sceneReaderPace"])input(name).onchange=()=>{
   audition.pause();
   el("takeNote").textContent="Changing the voice or speed replaces this scene’s audio when you choose Use changes.";
 };
}
async function sampleLesson(title       ,body       ){
 if(track||pendingText){notice("Finish or remove your import before trying a sample.",true);return}
 if(busy)return;
 if(script.value.trim()&&dirty)await checkpoint();
 clearTiming();project=fresh();script.value=body;input("lessonDraftTitle").value=title;refreshTemplates();
 input("columns").checked=false;refreshCount();project.draft=body;project.title=title;soon();
 status("The sample is ready. Preview the lesson when you are ready.");focusScript();
}
function starters(){
 const samples                       =[
 ["The water cycle","Water","The sun warms a lake.\nWater evaporates into the air.\nAs the air cools, clouds form.\nRain falls back to the ground.\nRivers carry it back to the lake."],
 ["Giving feedback","Feedback","Start a conversation in private.\nGive a specific example of the work.\nAsk what went well.\nListen without interrupting.\nAgree on one small change."],
 ["An evidence check","Search","What makes a source trustworthy?\nFind the author’s name.\nCheck the publication date.\nRead the original study.\nCompare its findings with the claim."]
 ];
 for(const [title,icon,body] of samples){
   const b=document.createElement("button");b.append(thumbnail(icon),title);
   b.onclick=()=>sampleLesson(title,body).catch(report);el("starters").append(b);
 }
}
                          
                                                                                   
                                                                                                   
                                                         
                                                                      
                                                                                
                                                                               
  
let savedNarrationDraft=false;
let restoredNarrationCuts                   ;

function draftDatabase()                     {
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open("openstage-explainer-drafts",1);
  request.onupgradeneeded=()=>request.result.createObjectStore("drafts");
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
  request.onblocked=()=>reject(Error("Close the other Explainer window, then try saving the draft again."));
 })
}
async function draftSlot(value                     )                                       {
 const db=await draftDatabase();
 try{
  return await new Promise((resolve,reject)=>{
   const transaction=db.transaction("drafts",value?"readwrite":"readonly");
   const store=transaction.objectStore("drafts");
   const request=value?store.put(value,"current"):store.get("current");
   transaction.oncomplete=()=>resolve(value?undefined:request.result);
   transaction.onabort=()=>reject(transaction.error??Error("The device could not finish saving the draft."));
  });
 }finally{db.close()}
}
function updateNarrationDraftButtons(){
 btn("saveNarrationDraft").disabled=busy||!!activeSync||!!pendingText||!track&&!script.value.trim();
 btn("resumeNarrationDraft").disabled=busy||!!activeSync||!savedNarrationDraft;
 btn("resumeNarrationDraft").hidden=!savedNarrationDraft
}
function showNarrationDraft(data                    ){
 savedNarrationDraft=true;
 el("narrationDraftNote").textContent="Draft saved on this device · "+new Date(data.savedAt).toLocaleString();
 updateNarrationDraftButtons()
}
function usableDraftCuts(points         ,length       )        {
 try{checkCuts(points,length,rate);return points.length>=2&&points.length<=maxScenes+1}
 catch{return false}
}
function usableDraftMatch(match                          ,plan                         ,length       )                         {
 if(!match||!plan)return false;
 const ms=Math.round(length*1000/rate);
 return match.sceneStarts.length===plan.beats.length&&match.wordStarts.length===plan.beats.length&&
  match.sceneStarts.every((start,i)=>Number.isInteger(start)&&start>=0&&start<ms&&(!i?start===0:start>=match.sceneStarts[i-1]+100))&&
  match.wordStarts.every((row,i)=>row.length===plan.beats[i].narration.split(/\s+/).length&&row.every(at=>at===null||Number.isInteger(at)&&at>=0&&at<=ms))&&
  Number.isFinite(match.matchRate)&&match.matchRate>=0&&match.matchRate<=1
}
function setDraftRecording(pcm             ,name       ,label       ){
 audition.pause();attach(monitor,pcm);track=pcm;trackTitle=name;
 el("trackName").textContent=label;el("recordingPanel").hidden=false;el("narration").hidden=true
}
async function installNarrationDraft(){
 btn("saveNarrationDraft").onclick=async()=>{
  if(busy||activeSync||pendingText||!track&&!script.value.trim())return;
  const length=track?.length??0;
  const snapshot                    ={
   version:1,savedAt:Date.now(),title:input("lessonDraftTitle").value,script:script.value,columns:input("columns").checked,
   design:startDesign.value,initialCast:startCast.value(),collection:project.collection,layout:structuredClone(project.draftLayout),cast:structuredClone(project.castAssignments),
   pronunciations:structuredClone(project.pronunciations),
   track,trackTitle,trackLabel:el("trackName").textContent??"",
   cues:structuredClone(timed),followCues:input("followCues").checked,
   cuts:length&&usableDraftCuts(cuts,length)?cuts.slice():[],pins:[...pins],
   approved:[...approved],visuals:[...visualPicks],speakers:[...speakerPicks],
   matched:structuredClone(pairedMatch),local:structuredClone(localMatch),scene:Number(pairChoice.value)||0,
   storyboardOpen:pairDetails.open
  };
  lock(true);
  try{await draftSlot(snapshot);showNarrationDraft(snapshot)}
  catch{el("narrationDraftNote").textContent="Could not save this draft on this device. Keep this window open while you work."}
  finally{lock(false)}
 };
 btn("resumeNarrationDraft").onclick=async()=>{
  if(busy||activeSync)return;
  if((track||pendingText||script.value.trim())&&!confirm("Resume the saved draft and replace the draft now on screen?"))return;
  lock(true);
  try{
   const saved=await draftSlot();
   if(!saved||saved.version!==1||typeof saved.script!=="string"||saved.script.length>500000||
      typeof saved.title!=="string"||!validCollection(saved.collection)||!validTemplateScenes(saved.layout)||!validCastAssignments(saved.cast)||
      saved.track!==undefined&&(!(saved.track instanceof Float32Array)||saved.track.length<rate*.099||saved.track.length>rate*maxSeconds))
    throw Error("The saved draft could not be opened.");
   const pronunciations=pronunciationRules(saved.pronunciations);
   if(dirty)await checkpoint();
   discardImport();dirty=false;project=fresh();project.pronunciations=pronunciations;undo=[];redo=[];clips.clear();
   project.draft=saved.script;project.title=saved.title;project.columns=!!saved.columns;
   project.collection=saved.collection;project.draftLayout=saved.layout;project.castAssignments=saved.cast;
   loadDraftFields(project);loadStartDesigns();showCollection();
   if(Array.from(startDesign.options).some(option=>option.value===saved.design))startDesign.value=saved.design;
   startCast.restore(saved.initialCast);
   timed=saved.cues;
   input("followCues").checked=timed.length>0&&saved.followCues;
   el("cueMode").hidden=!timed.length;
   if(saved.track)setDraftRecording(saved.track,saved.trackTitle,saved.trackLabel);
   const guide=pairedInfo(),count=guide?.beats.length??0;
   const validIndex=(i       )=>Number.isInteger(i)&&i>=0&&i<count;
   visualPicks=new Map(saved.visuals.filter(([i,value])=>validIndex(i)&&Array.from(pairArt.options).some(option=>option.value===value)));
   speakerPicks=new Map(saved.speakers.filter(([i,value])=>validIndex(i)&&["Off","Left","Right"].includes(value)));
   approved=new Set(saved.approved.filter(validIndex));
   if(track){
    let sceneCount=0;
    try{sceneCount=importPlan().cards.length}catch{/* Keep an unfinished script editable. */}
    if(saved.cuts.length===sceneCount+1&&usableDraftCuts(saved.cuts,track.length)){
     restoredNarrationCuts=saved.cuts;
     pins=new Map(saved.pins.filter(([i,value])=>i>0&&validIndex(i)&&value===saved.cuts[i]));
    }
    if(usableDraftMatch(saved.matched,guide,track.length)){
     pairedMatch=saved.matched;
     localMatch=saved.local&&saved.local.check.length===count?{...pairedMatch,check:saved.local.check}:undefined
    }
   }
   describeDesign(false);updateTiming();restoredNarrationCuts=undefined;
   if(validIndex(saved.scene))pairChoice.value=String(saved.scene);
   pairDetails.open=saved.storyboardOpen&&!pairDetails.hidden;
   syncPairedPanel();showNarrationDraft(saved);notice("Draft resumed. Your saved script and review choices are ready.")
  }catch(error){restoredNarrationCuts=undefined;notice(error instanceof Error?error.message:String(error),true)}
  finally{lock(false)}
 };
 try{const saved=await draftSlot();if(saved?.version===1)showNarrationDraft(saved)}
 catch{/* Saving will report the device error if requested. */}
}

async function decodeSceneRecording(blob     ){
 if(blob.size>32_000_000)throw Error("Choose a smaller audio file.");
 const source=await decode(await blob.arrayBuffer()).catch(()=>{throw Error("Cannot read this recording. Try a WAV, MP3 or M4A.")});
 if(source.duration<.1||source.duration>120)throw Error("Use a clip between 0.1 seconds and two minutes.");
 const mono=new Float32Array(source.length);
 for(let channel=0;channel<source.numberOfChannels;channel++){
  const raw=source.getChannelData(channel);
  for(let i=0;i<mono.length;i++)mono[i]+=raw[i]/source.numberOfChannels;
 }
 return mono
}
function adjacentNarration(index       ){
 const left=project.cards[index-1],right=project.cards[index];
 if(!left||!right||left.origin!=="import"||right.origin!=="import"||!left.continuous||!right.continuous||left.locked||right.locked)return;
 const first=left.take&&clips.get(left.take),next=right.take&&clips.get(right.take);
 if(!first||!next)return;
 return {left,right,first,next}
}
function readCutWave(bytes            ,samples       ){
 const view=new DataView(bytes);
 const tag=(offset       ,value       )=>[...value].every((char,i)=>view.getUint8(offset+i)===char.charCodeAt(0));
 if(bytes.byteLength!==44+samples*2||!tag(0,"RIFF")||!tag(8,"WAVE")||!tag(12,"fmt ")||!tag(36,"data")||
    view.getUint32(16,true)!==16||view.getUint16(20,true)!==1||view.getUint16(22,true)!==1||
    view.getUint32(24,true)!==rate||view.getUint16(34,true)!==16||view.getUint32(40,true)!==samples*2)
  throw Error("The two takes need to use the standard imported narration format.");
 return new Uint8Array(bytes)
}
function cutWave(left           ,right           ,start       ,end       ){
 const border=(left.length-44)/2;
 const result=new Uint8Array(44+(end-start)*2);
 result.set(left.subarray(0,44));
 const view=new DataView(result.buffer);
 view.setUint32(4,result.length-8,true);view.setUint32(40,result.length-44,true);
 const fromLeft=Math.max(0,Math.min(end,border)-start);
 if(fromLeft)result.set(left.subarray(44+start*2,44+(start+fromLeft)*2),44);
 if(end>border)result.set(right.subarray(44+Math.max(0,start-border)*2,44+(end-border)*2),44+fromLeft*2);
 return result.buffer
}
function retimeCutScene(card     ,before     ,shift       ,length       ){
 const at=(t       )=>Math.round(t+shift);
 const cue=before.cueWindow;
 if(cue){
  const start=Math.max(0,at(cue[0])),stop=Math.min(Math.floor(length),at(cue[1]));
  card.cueWindow=stop>start?[start,stop]:undefined;
 }
 if(before.turns){
  const previous=before.turns.findLast(([time])=>at(time)<=0);
  const turns=before.turns.filter(([time])=>at(time)>0&&at(time)<length).map(([time,speaker])=>[at(time),speaker]                                      );
  if(previous)turns.unshift([0,previous[1]]);
  card.turns=turns;
 }
 if(before.lipKeys){
  card.lipKeys=before.lipKeys.flatMap(([time,shape,duration],i)=>{
   const start=Math.max(0,at(time));
   const limit=Math.min(time+duration,before.lipKeys [i+1]?.[0]??Infinity);
   const stop=Math.min(Math.floor(length),at(limit));
   return stop>start?[[start,shape,stop-start]                                        ]:[];
  });
 }
 const alignment=before.alignment;
 if(alignment&&alignment.take===before.take&&alignment.text===before.text){
  const starts=alignment.starts.map(at);
  if(starts.every(time=>time>=0&&time<length)){
   card.alignment={take:card.take ,text:card.text,starts};card.marks=starts
  }
 }
}
function installSceneRevision(){
 btn("reviseNarration").onclick=()=>{
  if(busy||current<0)return;
  const index=current,old=project.cards[index],pcm=old.take&&clips.get(old.take);
  if(!pcm){feedback("Prepare the scene narration first.");return}
  ask("Narration and captions for scene "+(index+1),"Change the displayed captions or choose a new recording for this scene.","Use changes",()=>{
   const caption=field("Caption wording",old.caption??"",true)                       ;
   caption.maxLength=1600;caption.placeholder=old.untranscribed?"No captions yet":old.text;
   const original=document.createElement("p"),label=document.createElement("label");
   original.textContent=old.untranscribed?"No script was supplied for this recording.":"Spoken words: "+old.text;
   const pick=document.createElement("input"),listen=document.createElement("button");
   pick.type="file";pick.accept=".wav,.mp3,.m4a";label.append("Replacement recording",pick);
   listen.type="button";listen.textContent="Play scene narration";
   caption.after(original);el("formFields").append(label,listen);
   let pending                                ;
   pick.onchange=()=>{
    audition.pause();el("formError").textContent="";
    const file=pick.files?.[0];
    if(!file){pending=undefined;listen.textContent="Play scene narration";return}
    pending=decodeSceneRecording(file);
    listen.textContent="Play replacement";
    const selected=pending;
    void selected.catch(error=>{if(pending===selected&&form.open)el("formError").textContent=String(error)})
   };
   listen.onclick=async()=>{
    try{
     const selected=pending,samples=selected?await selected:pcm;
     if(!form.open||selected!==pending)return;
     attach(audition,samples);await audition.play();
    }catch(error){el("formError").textContent=error instanceof Error?error.message:String(error)}
   };
   form.addEventListener("close",()=>audition.pause(),{once:true});
   return async()=>{
    const text=caption.value.trim().replace(/\s+/g," ");
    if(!pending&&text===(old.caption??""))return;
    audition.pause();
    const card=structuredClone(old);
    card.caption=text||undefined;
    if(pending){
     const replacement=await pending;
     if(old.locked&&Math.abs(replacement.length-pcm.length)>rate*.001)
      throw Error("Unlock the scene length in Edit scene before changing its duration.");
     delete card.alignment;delete card.cueWindow;delete card.lipKeys;
     card.origin="import";card.continuous=true;
     const loaded=await take(project.id,card,wave(replacement));
     if(card.turns)card.turns=card.turns.filter(([time])=>time<(card.ms??0));
     clips.set(card.take ,loaded)
    }
    const cards=project.cards.with(index,card);
    validate({...project,cards});
    commitScenes(cards,index,"Scene narration and captions updated. Undo is available.")
   }
  })
 };
 btn("adjustPreviousCut").onclick=()=>{
  const index=current,source=adjacentNarration(index);
  if(!source){feedback("Choose the second of two adjacent scenes from imported narration with unlocked timing.");return}
  const {first,next,left,right}=source,boundary=first.length,total=boundary+next.length;
  const raw=new Float32Array(total);raw.set(first);raw.set(next,boundary);
  const min=Math.ceil(rate*.1);
  ask("Adjust cut into scene "+(index+1),"Move the start earlier or later in the recording. Listen around the new cut before applying.","Apply cut",()=>{
   const delta=field("Move cut by seconds","0")                    ;
   delta.type="number";delta.step=".001";
   delta.min=String(Math.ceil((min-boundary)*1000/rate)/1000);
   delta.max=String(Math.floor((total-min-boundary)*1000/rate)/1000);
   const info=document.createElement("p"),tools=document.createElement("div"),player=document.createElement("audio");
   const around=document.createElement("button"),after=document.createElement("button");
   tools.className="row";around.type=after.type="button";player.controls=true;player.preload="metadata";player.hidden=true;
   player.setAttribute("aria-label","Cut audio preview");info.setAttribute("role","status");
   around.textContent="Play around cut";after.textContent="Play new scene start";
   tools.append(around,after);el("formFields").append(info,tools,player);
   const pos=()=>{
    const value=delta.valueAsNumber,cut=boundary+Math.round(value*rate);
    if(!Number.isFinite(value)||cut<min||total-cut<min)throw Error("Leave at least 0.1 seconds of narration in each scene.");
    return cut
   };
   function showCut(){
    el("formError").textContent="";
    if(player.src)player.pause();
    try{const cut=pos();info.textContent="Narration before cut "+(cut/rate).toFixed(3)+" s · After cut "+((total-cut)/rate).toFixed(3)+" s";}
    catch(error){info.textContent=String(error)}
   }
   delta.oninput=showCut;showCut();
   function hear(before       ){
    try{
     const cut=pos(),a=Math.max(0,cut-before),b=Math.min(total,cut+Math.round(rate*1.7));
     attach(player,raw.subarray(a,b));player.hidden=false;void player.play().catch(()=>{el("formError").textContent="The preview could not play."})
    }catch(error){el("formError").textContent=error instanceof Error?error.message:String(error)}
   }
   around.onclick=()=>hear(Math.round(rate*.85));after.onclick=()=>hear(0);
   form.addEventListener("close",()=>{
    player.pause();if(player.src.startsWith("blob:"))URL.revokeObjectURL(player.src);
    player.removeAttribute("src")
   },{once:true});
   return async()=>{
    const cut=pos();player.pause();if(cut===boundary)return;
    if(project.cards[index-1]!==left||project.cards[index]!==right)throw Error("The adjacent scenes have changed. Reopen the cut editor.");
    const cards=project.cards.slice(),edited=[structuredClone(left),structuredClone(right)],loaded               =[];
    const [leftBytes,rightBytes]=await Promise.all([left,right].map(card=>invoke             ("get_take",{project:project.id,digest:card.take})));
    const firstWave=readCutWave(leftBytes,boundary),nextWave=readCutWave(rightBytes,total-boundary);
    const ranges=[[0,cut],[cut,total]];
    for(let n=0;n<2;n++){
     const card=edited[n];
     delete card.alignment;
     const [start,end]=ranges[n];
     loaded.push(await take(project.id,card,cutWave(firstWave,nextWave,start,end)));
     retimeCutScene(card,n?right:left,n?(boundary-cut)*1000/rate:0,(end-start)*1000/rate);
     cards[index-1+n]=card;
    }
    validate({...project,cards});
    for(const [i,card] of edited.entries())clips.set(card.take ,loaded[i]);
    commitScenes(cards,index,"Cut adjusted. Undo is available.")
   }
  })
 }
}

import {productionScript,estimateSceneCuts,matchTranscript,matchedMarks,beatNames,                                                            } from "./production.js";
import {paintBeat} from "./productionArt.js";
import {alignRecording,               } from "./localSync.js";
import {storyboardNote} from "./storyboardNotes.js";
import {pilotReview} from "./pilotReview.js";
import {parseCaptions,cleanScript,wordText,textBytes,isTable,suggestCuts,checkCuts} from "./imports.js";
                                              
let pendingCues        =[],timed        =[];
function clearTiming(){
  timed=[];el("cueMode").hidden=true;input("followCues").checked=false;
}
function usingCues(){return timed.length>0&&input("followCues").checked}
const monitor=el                  ("listenTrack");
let recordingPlanProblem="";
let track                       , cuts         =[], trackTitle="", pendingText="";
function notice(text       ,error=false){
  el("importNote").textContent=text;
  el("importNote").classList.toggle("problem",error);refreshGuide();
}
function discardImport(){
  releaseCuts();monitor.ontimeupdate=null;monitor.pause();if(monitor.src.startsWith("blob:"))URL.revokeObjectURL(monitor.src);
  monitor.removeAttribute("src");monitor.load();
  track=undefined;trackTitle="";cuts=[];pendingText="";recordingPlanProblem="";resetPairedAudio();
  el("recordingPanel").hidden=el("reviewScript").hidden=true;
  el("cutList").replaceChildren();input("incoming").value="";
  el("narration").hidden=false;syncPairedPanel();notice("");
}
function importPlan(){
 const production=buildPairedDraft();if(production)return production;
 if(namedMode()){
  if(usingCues()&&(script.value.split("\n").length!==timed.length||input("columns").checked))throw Error("Use one named line per timed subtitle.");
  return dialogue(script.value,input("columns").checked,usingCues())
 }
  if(usingCues()){
    const lines=script.value.split("\n").map(x=>x.trim());
    if(lines.length!==timed.length||lines.some(x=>!x)||input("columns").checked)throw Error("Use one line per timed cue or turn off subtitle timing.");
    const cards=lines.map(line=>{
      const rows=plan("|"+line.replaceAll("|"," "),true).cards;
      if(rows.length!==1)throw Error("Shorten each subtitle to 25 words or turn off subtitle timing.");
      return rows[0]
    });
    return {cards,notes:[]            };
  }
  if(script.value.trim())return plan(script.value,input("columns").checked);
  const result=plan("Recorded narration");
  Object.assign(result.cards[0],{art:"Microphone",originalArt:"Microphone",heading:trackTitle,untranscribed:true});
  return result;
}
function updateTiming(){
  recordingPlanProblem="";
  if(!track){syncPairedPanel();refreshGuide();return;}
  releaseCuts();monitor.ontimeupdate=null;const list=el("cutList");list.replaceChildren();cuts=[];
  try{
    const {cards}=importPlan();
    if(usingCues()){
      if(timed[timed.length-1].end>Math.round(track.length*1000/rate))throw Error("The captions run past the recording. Check the files or turn off subtitle timing.");
      cuts=[0,...timed.slice(1).map(c=>Math.round(c.start*rate/1000)),track.length];
    }else {
      const estimated=pairedTimings(cards,track);
      cuts=restoredNarrationCuts?.length===estimated.length?restoredNarrationCuts:estimated;
      restoredNarrationCuts=undefined;
    }
    el("cutPanel").hidden=cards.length===1||usingCues();
    el("trackHelp").textContent=usingCues()?cards.length+" timed captions. Pauses and gaps stay in the recording.":script.value.trim()?
      "Your recording supplies the voice. "+cards.length+" scene"+(cards.length===1?"":"s")+" based on your script. Captions use your words.":
      "One scene with your recording. Add the spoken words below or import a matching script for captions and more scenes. No automatic transcription.";
    cards.forEach((card,i)=>{
      const row=document.createElement("div"),text=document.createElement("span"),time=document.createElement("input");
      row.className="row";text.textContent=(i+1)+". "+(paired?(card.heading+" · "+card.text.split(/\s+/).slice(0,9).join(" ")+"…"):card.text);
      time.type="number";time.min="0";time.step="0.001";time.max=String(track .length/rate);
      time.setAttribute("aria-label","Scene "+(i+1)+" start in seconds");
      time.value=(cuts[i]/rate).toFixed(3);time.readOnly=i===0;
      
      const play=document.createElement("button");play.textContent="Play from here";
      play.setAttribute("aria-label","Play from scene "+(i+1));
      play.onclick=()=>{try{checkCuts(cuts,track .length,rate);monitor.currentTime=cuts[i]/rate;void monitor.play().catch(report)}catch(e){notice(String(e),true)}};
      row.append(text,time,play);
      if(i){
        const mark=document.createElement("button");mark.textContent="Set here";mark.setAttribute("aria-label","Set scene "+(i+1)+" start to player position");
        mark.onclick=()=>{cuts[i]=Math.round(monitor.currentTime*rate);time.value=(cuts[i]/rate).toFixed(3)};
        row.append(mark);
      }
      list.append(row);
    });
    if(cards.length>1&&!usingCues())cutEditor(track,cuts,monitor,list);
  }catch(e){el("cutPanel").hidden=true;recordingPlanProblem=e instanceof Error?e.message:String(e);el("trackHelp").textContent=recordingPlanProblem}
  syncPairedPanel();refreshGuide();
}
function applyText(append        ){
  const old=script.value;
  const next=cleanScript(append?old+"\n"+pendingText:pendingText);
  clearTiming();
  if(!append&&pendingCues.length){
    timed=pendingCues;el("cueMode").hidden=false;input("followCues").checked=true;
  }
  pendingCues=[];
  if(!append){try{input("columns").checked=!usingCues()&&(!!productionScript(next)||isTable(next))}catch{input("columns").checked=true}}
  script.value=next;script.dispatchEvent(new Event("input"));if(track&&!pairDetails.hidden)pairDetails.open=true;
  pendingText="";input("incoming").value="";el("reviewScript").hidden=true;
  notice("Script loaded. Review the words before making your video.");script.focus();
}
async function pickFile(kind                 ,file     ){
  if(busy)return;
  lock(true);notice("Opening "+file.name+"…");
  try{
    if(kind==="script"){
      const docx=/\.docx$/i.test(file.name);
      if(!/\.(docx|txt|tsv|srt|vtt)$/i.test(file.name)||file.size>(docx?16000000:4_000_000))
        throw Error("Choose a DOCX up to 16 MB or a text or subtitle file up to 4 MB.");
      const bytes=await file.arrayBuffer();
      const raw=docx?wordText(await invoke        ("word_body",new Uint8Array(bytes))):textBytes(bytes);
      const parsed=/\.(vtt|srt)$/i.test(file.name)?parseCaptions(raw):[];
      const incoming=cleanScript(parsed.length?parsed.map(x=>x.text).join("\n"):raw);
      pendingCues=parsed;
      pendingText=incoming;
      if(script.value.trim()){
        input("incoming").value=pendingText;el("sourceName").textContent=file.name;
        el("reviewScript").hidden=false;notice("Keep your existing words or replace them with this script.");
      }else applyText(false);
    }else{
      if(!/\.(mp3|m4a|wav)$/i.test(file.name)||file.size>maxPortable)throw Error("Choose a WAV, MP3 or M4A up to 512 MiB.");
      const buffer=await decode(await file.arrayBuffer()).catch(()=>{throw Error("This recording could not be decoded. Try a WAV file.")});
      if(buffer.duration<.1)throw Error("Use a recording at least 0.1 seconds long.");
      if(buffer.duration>maxSeconds)throw Error(tooLong);
      const mono=new Float32Array(buffer.length);
      for(let ch=0;ch<buffer.numberOfChannels;ch++){
        const data=buffer.getChannelData(ch);
        for(let i=0;i<data.length;i++)mono[i]+=data[i]/buffer.numberOfChannels;
      }
      setDraftRecording(mono,file.name.replace(/\.[^.]+$/,"").slice(0,45).trim()||"My recording",
       file.name+" · "+buffer.duration.toFixed(1)+" seconds");
      updateTiming();if(!pairDetails.hidden)pairDetails.open=true;
      notice("Audio ready. You can listen before continuing.");
    }
  }catch(e){notice(e instanceof Error?e.message:String(e),true)}
  finally{lock(false)}
}
for(const kind of ["audio","script"]         ){
  const file=input(kind+"File");
  btn(kind==="audio"?"bringAudio":"bringScript").onclick=()=>file.click();
  file.onchange=()=>{const f=file.files?.[0];file.value="";if(f)void pickFile(kind,f)};
}
for(const id of ["replaceText","appendText"])btn(id).onclick=()=>{
  try{applyText(id==="appendText")}catch(e){notice(String(e),true)}
};
btn("discardText").onclick=()=>{pendingText="";input("incoming").value="";el("reviewScript").hidden=true;notice("Current script kept.");btn("bringScript").focus()};
btn("clearTrack").onclick=()=>{const keep=pendingText;discardImport();if(keep){pendingText=keep;input("incoming").value=keep;el("reviewScript").hidden=false}notice("Audio removed. Your script is unchanged.");btn("bringAudio").focus()};
btn("resetCuts").onclick=updateTiming;input("followCues").onchange=updateTiming;
script.addEventListener("input",updateTiming);
input("columns").addEventListener("change",updateTiming);

async function createRecording(pcm             ){
  const result=importPlan(), boundaries=cuts.slice();
  const matching=pairedMatch;
  if(boundaries.length!==result.cards.length+1)throw Error("Review your script and scene times.");
  checkCuts(boundaries,pcm.length,rate);
  const old=project;
  const abort=action();monitor.pause();audition.pause();
  try{
    if(dirty)await checkpoint();
    const next=Object.assign(fresh(),result,{id:old.cards.length?fresh().id:old.id,revision:old.cards.length?0:old.revision},{title:input("lessonDraftTitle").value.trim()||trackTitle,source:script.value,draft:script.value,columns:input("columns").checked,draftLayout:old.draftLayout,collection:old.collection,castAssignments:old.castAssignments,pronunciations:old.pronunciations});
    designNewLesson(next.cards,next);applyPairedSpeakers(next.cards);const imported=new Map                     ();
    for(const item of next.media||[])await pictureReady(item.data);
    for(const [i,card] of next.cards.entries()){
      abort.signal.throwIfAborted();
      meter.progress("Recording scenes",i,next.cards.length);
      if(i<2||i%5===0||i===next.cards.length-1)status("Preparing recording · scene "+(i+1)+" of "+next.cards.length);
      card.origin="import";card.continuous=true;
      const clip=await take(next.id,card,wave(pcm.subarray(boundaries[i],boundaries[i+1])));
      if(usingCues()){
        const start=timed[i].start-(i?timed[i].start:0);
        card.cueWindow=[start,start+timed[i].end-timed[i].start];
      }
      if(matching&&Math.abs(boundaries[i]*1000/rate-matching.sceneStarts[i])<=1000){
        const starts=matchedMarks(matching.wordStarts[i],boundaries[i]*1000/rate,boundaries[i+1]*1000/rate);
        if(starts){card.alignment={take:card.take ,text:card.text,starts};card.marks=starts}
      }
      imported.set(card.take,clip);
      meter.progress("Recording scenes",i+1,next.cards.length);
    }
    abort.signal.throwIfAborted();
    project=next;await checkpoint();clips=imported;undo=[];redo=[];btn("redo").disabled=true;
    display(next,0);discardImport();clearTiming();status("Ready with your own narration.");
  }catch(e){
    project=old;el("home").hidden=false;el("edit").hidden=true;
    status(abort.signal.aborted?"Stopped. Your recording and script are still here.":(e.message??String(e)),!abort.signal.aborted);
  }finally{finish()}
}

                                         
let pairedRaw="",pairedMode="",paired                         ,pairedProblem="",pairedMatch                          ;
let pairedPlain                                  ,localMatch                     ,activeSync                          ;
let pairedTrack                       ,approved=new Set        (),pins=new Map               ();
let speakerPicks=new Map                       (),visualPicks=new Map               ();
let basePairedCuts         =[],pairedLabels         =[],auditionEnd=Infinity;
let storyboardKey="";
const pairAudio=el                  ("pairedTranscriptFile"),pairChoice=el                   ("pairedScene");
const pairArt=el                   ("pairedArt"),pairCanvas=el                   ("pairedThumb");
const pairDetails=el                    ("productionPlan");
function resetPairedAudio(){
 activeSync?.abort();activeSync=undefined;pairedMatch=undefined;localMatch=undefined;pins.clear();
 el("pairedFileNote").textContent="";
}
function pairedInfo(){
 if(pairedTrack!==track){pairedTrack=track;resetPairedAudio()}
 const mode=usingCues()?"captions":namedMode()?"named":input("columns").checked?"columns":track?"recording":"plain";
 if(pairedRaw===script.value&&pairedMode===mode)return paired;
 const changed=pairedRaw!==script.value||pairedMode==="named"||pairedMode==="captions"||mode==="named"||mode==="captions";
 const selection=pairChoice.value;
 pairedRaw=script.value;pairedMode=mode;paired=undefined;pairedPlain=undefined;pairedProblem="";
 if(changed){resetPairedAudio();visualPicks.clear();speakerPicks.clear();approved.clear()}
 pairChoice.replaceChildren();storyboardKey="";
 if(mode==="captions"||mode==="named")return;
 try{
  paired=productionScript(pairedRaw);
  if(!paired&&track&&pairedRaw.trim()){
   pairedPlain=plan(pairedRaw,mode==="columns");
   paired={title:"",timeHints:false,beats:pairedPlain.cards.map(card=>({
    narration:card.text,visual:card.visual,heading:card.heading,icon:card.art,start:null,end:null
   }))};
  }
 }catch(error){pairedProblem=error instanceof Error?error.message:String(error)}
 if(paired){
  if(!input("lessonDraftTitle").value.trim()&&paired.title){
   input("lessonDraftTitle").value=paired.title;project.title=paired.title;
  }
  for(const [i,scene] of paired.beats.entries())
   pairChoice.add(new Option("Scene "+(i+1)+(scene.heading?" · "+scene.heading:""),String(i)));
  if(!changed&&pairChoice.querySelector('option[value="'+selection+'"]'))pairChoice.value=selection;
 }
 return paired
}
function pairedCard(scene               ,index       )     {
 const defaultIcon=scene.icon??picture(scene.visual||scene.narration);
 const pick=visualPicks.get(index);
 const choice=pick??(scene.beat?"beat:"+scene.beat:"icon:"+defaultIcon);
 const beat=choice.startsWith("beat:")?choice.slice(5):undefined;
 const art=choice.startsWith("icon:")?choice.slice(5)        :defaultIcon        ;
 const existing=pairedPlain?.cards[index];
 if(existing)return {...existing,art,originalArt:art,visualBeat:beat};
 const card=plan("|The lesson.",true).cards[0];
 return {...card,text:scene.narration,original:scene.narration,visual:scene.visual,art,originalArt:art,
  heading:scene.heading??headline(scene.narration),wordIds:scene.narration.split(/\s+/).map(uid),layout:"Classic",visualBeat:beat}        
}
function buildPairedDraft(){
 const source=pairedInfo();
 if(pairedProblem)throw Error(pairedProblem);
 return source?{cards:source.beats.map(pairedCard),notes:pairedPlain?.notes??[]            }:undefined
}
function applyPairedSpeakers(cards       ){
 if(!pairedInfo())return;
 for(const [i,card] of cards.entries()){
  if(visualPicks.has(i)||approved.has(i)){
   const art=pairedCard(paired .beats[i],i);
   card.art=art.art;card.originalArt=art.originalArt;card.visualBeat=art.visualBeat;
  }
  const speaker=speakerPicks.get(i)??(pairedPlain?undefined:"Off");
  if(!speaker)continue;
  if(speaker==="Off"){card.turns=[[0,"Off"]];continue}
  const direction=card                                         ;
  direction.layout=speaker==="Right"?"Workplace dialogue":"Definition";direction.speaker=speaker;
  delete card.turns;
 }
}
function pairedTimings(cards       ,pcm             ){
 const guide=pairedInfo();
 const fallback=suggestCuts(cards.map(c=>c.text),pcm,rate);
 if(!guide)return fallback;
 const estimate=estimateSceneCuts(guide,pcm,rate,fallback);
 if(pairedMatch){
  basePairedCuts=[...pairedMatch.sceneStarts.map(ms=>Math.round(ms*rate/1000)),pcm.length];
  pairedLabels=basePairedCuts.slice(0,-1).map((_,i)=>!i?"Recording start":localMatch?
   localMatch.check[i]?"Speech estimate · needs a listen":"Speech estimate · check by ear":"Matched to timed transcript");
 }else{basePairedCuts=estimate.cuts;pairedLabels=estimate.labels;}
 const minimum=Math.ceil(.1*rate),result=basePairedCuts.slice();
 const anchors=[...pins.keys()].filter(i=>i>0&&i<result.length-1).sort((a,b)=>a-b).concat(result.length-1);
 let previous=0;
 for(const end of anchors){
  const anchor=pins.get(end)??pcm.length;
  for(let i=previous+1;i<end;i++)
   result[i]=Math.max(result[i-1]+minimum,Math.min(basePairedCuts[i],anchor-(end-i)*minimum));
  result[end]=anchor;previous=end;
 }
 return result
}
function canPin(i       ){
 if(i<=0||!track||cuts.length!==((paired?.beats.length??0)+1))return false;
 try{checkCuts(cuts,track.length,rate);return true}catch{return false}
}
function syncPairedTime(){
 const i=Number(pairChoice.value)||0,lock=btn("pairedLock");
 lock.disabled=!pins.has(i)&&!canPin(i);
 btn("pairedAdjust").disabled=!track||!i||!cuts[i];
 lock.setAttribute("aria-pressed",String(pins.has(i)));
 lock.textContent=pins.has(i)?"Unlock scene start":"Lock scene start";
 if(!paired||!track||cuts.length!==paired.beats.length+1){el("pairedStart").textContent="";return;}
 const format=(sample       )=>{const s=Math.floor(sample/rate*1000)/1000;return Math.floor(s/60)+":"+String((s%60).toFixed(2)).padStart(5,"0")};
 const label=(pins.has(i)?"Locked · ":"")+(cuts[i]!==basePairedCuts[i]?"Manually adjusted":pairedLabels[i]);
 el("pairedStart").textContent=format(cuts[i])+" – "+format(cuts[i+1])+(label?" · "+label:"");
}
function drawPairedThumbnail(canvas                  ,card     ){
 const context=canvas.getContext("2d") ;
 context.resetTransform();context.clearRect(0,0,canvas.width,canvas.height);
 if(card.visualBeat)paintBeat(context,card.visualBeat,{width:canvas.width,height:canvas.height});
 else{
  context.scale(canvas.width/300,canvas.height/250);illustrate(context,card.art,1,0)
 }
}
function pairedBoard(p               ,index       ){
 const list=el("pairedBoard"),key=[index,...[...approved].sort((a,b)=>a-b),JSON.stringify([...visualPicks])].join("|");
 if(storyboardKey===key&&list.children.length===p.beats.length)return;
 storyboardKey=key;
 const previous=(document.activeElement                    )?.dataset.storyboard;
 const cards=p.beats.map((scene,i)=>{
  const button=document.createElement("button"),image=document.createElement("canvas"),label=document.createElement("span");
  button.type="button";button.dataset.storyboard=String(i);
  button.setAttribute("aria-pressed",String(i===index));
  button.setAttribute("aria-label","Scene "+(i+1)+": "+(scene.heading??headline(scene.narration))+(approved.has(i)?", artwork approved":""));
  image.width=168;image.height=84;image.setAttribute("aria-hidden","true");
  drawPairedThumbnail(image,pairedCard(scene,i));
  label.textContent=scene.heading??headline(scene.narration);
  if(approved.has(i)){const mark=document.createElement("small");mark.textContent="Approved";button.append(image,label,mark)}
  else button.append(image,label);
  button.onclick=()=>{pairChoice.value=String(i);syncPairedPanel()};
  return button
 });
 list.replaceChildren(...cards);
 if(previous!==undefined)cards[Number(previous)]?.focus()
}
function syncPairedPanel(){
 const p=pairedInfo();
 pairDetails.hidden=!p&&!pairedProblem;
 el("pairedProblem").textContent=pairedProblem;
 el("pairedControls").hidden=!p;
 if(!p)return;
 const i=Number(pairChoice.value)||0;
 const scene=p.beats[i],card=pairedCard(scene,i);
 el("pairedDescription").textContent=scene.visual||"Use one clear image that helps explain this scene.";
 el("pairedWords").textContent=scene.narration;
 el("pairedSummary").textContent=p.beats.length+" "+(p.beats.length===1?"scene":"scenes")+" · "+approved.size+" approved";
 const continuity=storyboardNote(p,i);
 el("pairedArtNote").textContent=continuity;
 const accept=btn("pairedApprove");
 accept.setAttribute("aria-pressed",String(approved.has(i)));
 accept.textContent=approved.has(i)?"Reopen artwork review":"Approve artwork";
 btn("pairedReuse").disabled=!i;
 btn("pairedAudition").disabled=!track;
 btn("choosePairedTranscript").disabled=!track||!!activeSync;
 btn("pairedAlign").disabled=!track||!!activeSync;
 btn("pairedCancel").hidden=!activeSync;
 btn("removePairedTranscript").hidden=!pairedMatch;
 btn("removePairedTranscript").textContent=localMatch?"Clear speech alignment":"Remove timed transcript";
 el("pairedTimingNote").textContent=localMatch?
  "Speech estimates are ready. Listen to each cut, adjust it if needed, then lock it.":
  pairedMatch?Math.round(pairedMatch.matchRate*100)+"% of script words matched the timed transcript. Play each scene opening to confirm.":
  track&&p.timeHints?"Script times are adjusted to the recording length and nearby pauses. Align with audio to use the spoken words.":
  track?"Align with audio to use the spoken words, or adjust the estimated cuts by ear.":"Import audio to review scene timing against your recording.";
 input("pairedSpeaker").value=speakerPicks.get(i)??(pairedPlain?"":"Off");
 pairArt.value=card.visualBeat?"beat:"+card.visualBeat:"icon:"+card.art;
 drawPairedThumbnail(pairCanvas,card);
 if(pairDetails.open)pairedBoard(p,i);
 syncPairedTime()
}
function installPairedPlanner(){
 pairArt.replaceChildren();
 const paperGroup=document.createElement("optgroup");paperGroup.label="Paper cutout layouts";
 const iconGroup=document.createElement("optgroup");iconGroup.label="Illustrations";
 for(const [id,title] of Object.entries(beatNames))paperGroup.append(new Option(title,"beat:"+id));
 for(const icon of icons)iconGroup.append(new Option(icon,"icon:"+icon));
 pairArt.append(paperGroup,iconGroup);
 pairDetails.addEventListener("toggle",()=>{if(pairDetails.open)syncPairedPanel()});
 pairChoice.onchange=syncPairedPanel;
 input("pairedSpeaker").onchange=()=>{
  const i=Number(pairChoice.value)||0,value=input("pairedSpeaker").value                     ;
  if(value)speakerPicks.set(i,value);else speakerPicks.delete(i)
 };
 pairArt.onchange=()=>{const i=Number(pairChoice.value)||0;visualPicks.set(i,pairArt.value);approved.delete(i);syncPairedPanel()};
 btn("pairedApprove").onclick=()=>{
  const i=Number(pairChoice.value)||0;
  if(approved.has(i))approved.delete(i);else approved.add(i);
  syncPairedPanel()
 };
 btn("pairedReuse").onclick=()=>{
  const i=Number(pairChoice.value)||0;
  if(!paired||!i)return;
  const previous=pairedCard(paired.beats[i-1],i-1);
  visualPicks.set(i,previous.visualBeat?"beat:"+previous.visualBeat:"icon:"+previous.art);
  approved.delete(i);syncPairedPanel()
 };
 btn("pairedAdjust").onclick=()=>{
  el                    ("cutPanel").open=true;
  const control=el("cutList").querySelectorAll                  ("input[type=number]")[Number(pairChoice.value)];
  control?.focus();control?.scrollIntoView({block:"center",behavior:"instant"});
 };
 btn("pairedLock").onclick=()=>{
  const i=Number(pairChoice.value)||0;
  if(pins.has(i))pins.delete(i);else if(canPin(i))pins.set(i,cuts[i]);
  syncPairedTime()
 };
 btn("pairedAlign").onclick=async()=>{
  const scenePlan=pairedInfo(),audio=track;
  if(!scenePlan||!audio||activeSync||busy)return;
  const controller=new AbortController();
  activeSync=controller;
  el("pairedFileNote").textContent="Aligning speech on this device…";
  syncPairedPanel();refreshGuide();
  try{
   const match=await alignRecording(scenePlan,audio,rate,controller.signal);
   if(activeSync!==controller||track!==audio||pairedInfo()!==scenePlan)return;
   pairedMatch=localMatch=match;updateTiming();
   el("pairedFileNote").textContent="Speech pass complete. Review the scene starts.";
  }catch(error){
   if(activeSync!==controller)return;
   el("pairedFileNote").textContent=controller.signal.aborted?"Alignment canceled. Your scene times are still here.":
    error instanceof Error?error.message:String(error)
  }finally{
   if(activeSync===controller){activeSync=undefined;syncPairedPanel();refreshGuide()}
  }
 };
 btn("pairedCancel").onclick=()=>activeSync?.abort();
 btn("choosePairedTranscript").onclick=()=>pairAudio.click();
 btn("removePairedTranscript").onclick=()=>{pairedMatch=undefined;localMatch=undefined;updateTiming();el("pairedFileNote").textContent=""};
 pairAudio.onchange=async()=>{
  const f=pairAudio.files?.[0];pairAudio.value="";
  const source=pairedInfo();
  if(!source||!track||!f||busy||activeSync)return;
  const inputTrack=track;
  try{
   if(!/\.(srt|vtt)$/i.test(f.name)||f.size>4_000_000)throw Error("Choose a timed SRT or VTT file up to 4 MB.");
   const cues=parseCaptions(textBytes(await f.arrayBuffer()),maxScenes*4,1);
   if(track!==inputTrack||pairedInfo()!==source||activeSync)return;
   const sync=matchTranscript(source,cues,Math.round(inputTrack.length*1000/rate));
   localMatch=undefined;pairedMatch=sync;el("pairedFileNote").textContent=f.name+" aligned to the script.";updateTiming()
  }catch(error){
   el("pairedFileNote").textContent=error instanceof Error?error.message:String(error)
  }
 };
 btn("pairedAudition").onclick=()=>{
  const i=Number(pairChoice.value)||0;
  if(!track||cuts.length<=i+1)return;
  monitor.currentTime=Math.max(0,cuts[i]/rate-(i?.8:0));auditionEnd=Math.min(cuts[i+1]/rate,cuts[i]/rate+3.5);
  void monitor.play().catch(report)
 };
 monitor.addEventListener("timeupdate",()=>{if(monitor.currentTime>=auditionEnd){auditionEnd=Infinity;monitor.pause()}});
 monitor.addEventListener("pause",()=>{auditionEnd=Infinity});
 for(const name of ["change","pointerup","click"])el("cutPanel").addEventListener(name,()=>queueMicrotask(()=>{
  if(track&&pins.size){
   try{
    checkCuts(cuts,track.length,rate);
    for(const i of pins.keys())pins.set(i,cuts[i])
   }catch{/* Retain the last valid locked position. */}
  }
  syncPairedTime()
 }));
}

installPairedPlanner();installSceneRevision();void installNarrationDraft();pictureBrowser();setupNarration();starters();

import {splitMarks,capture,applySetup,reuseSetup,validShelf} from "./director.js";
import {mediaPanel,brandPanel,overlayPanel,motionPanel,clipLength} from "./director.js";
import {audioMixerPanel,addSoundtrack,narrationScale,validSoundtrack,maxMusicSeconds} from "./director.js";
import {accessibleTranscript,captionDefaults,validCaptionDisplay} from "./director.js";
import {exportProfile} from "./exportProfiles.js";
import {lessonChapters,reflectionHolds,teachingExports} from "./director.js";
import {applyTemplate,builtInTemplates,readTemplates,templateFromProject,templateScript,validTemplateScenes,writeTemplates} from "./director.js";
                                            
import {uid} from "./lesson.js";
const menuRoot=el("editMenus"),form=el                   ("sceneForm");
const menus=Array.from(menuRoot.querySelectorAll("details"));
function closeMenus(){for(const m of menus)m.open=false}
for(const m of menus)m.ontoggle=()=>{if(m.open)for(const other of menus)if(m!==other)other.open=false};
document.addEventListener("click",e=>{if(!(e.target           ).closest("#editMenus summary"))closeMenus()});
document.addEventListener("keydown",e=>{
 if(e.defaultPrevented||document.querySelector("dialog[open]")||form.open||["backgroundDialog","speechDialog","mediaDialog","brandDialog","overlayDialog","motionDialog","audioMixDialog","exportOptions","chaptersDialog","recoveryDialog","characterStudio","characterStyleDialog","sceneLibrary","stageActions","lessonCast"].some(id=>el                   (id).open)||libraryDialog.open||storyboard.open||reviewer.open||dialog.open||el("edit").hidden)return;
 if(e.key==="Escape"){
  const m=menus.find(x=>x.open);closeMenus();
  if(m)m.querySelector("summary")?.focus();else el("edit").classList.remove("bigStage");
 }
 if(busy||!(e.ctrlKey||e.metaKey)||e.altKey||(e.target           ).closest("textarea,input,select,[contenteditable]"))return;
 const key=e.key.toLowerCase();
 const id=key==="z"?(e.shiftKey?"redo":"undo"):key==="y"?"redo":key==="s"?"copy":"";
 if(id){e.preventDefault();btn(id).click()}
});
for(const b of menuRoot.querySelectorAll                   ("button[data-do]"))b.onclick=()=>{
 if(b.dataset.do?.startsWith("show"))el("edit").classList.remove("bigStage");
 btn(b.dataset.do ).click()
};
btn("focusStage").onclick=()=>el("edit").classList.toggle("bigStage");
btn("replayScene").onclick=()=>btn("listen").click();
btn("guideStoryboard").onclick=()=>btn("openStoryboard").click();
btn("guideCaptions").onclick=()=>btn("reviewLesson").click();
btn("guideSave").onclick=()=>btn("copy").click();
btn("guideExport").onclick=()=>btn("save").click();

function refreshGuide(){
 const words=!!script.value.trim(),recording=!!track;
 if(pendingText||recording)btn("replaceTemplateScript").hidden=true;
 const message=pendingText?"Choose whether to replace or append the imported script.":recording&&recordingPlanProblem?recordingPlanProblem:words&&recording?
  el("productionPlan").hidden?"Your narration and script are ready. Check scene timing, then preview.":"Open Storyboard and audio sync to align the recording and review the artwork.":words?
  "Your script is ready. Import narration for sound, or preview with silent timing.":recording?
  "Your recording is ready. Add the spoken words for captions, or preview the recording as one scene.":
  "Paste or import a script, import narration, or choose a lesson template.";
 el("guideStatus").textContent=message;updateNarrationDraftButtons();
 btn("make").disabled=busy||!!activeSync||!!pendingText||(recording&&!!recordingPlanProblem)||(!words&&!recording);
}

const templateStorage={getItem:(key       )=>localStorage.getItem(key),setItem:(key       ,value       )=>localStorage.setItem(key,value)};
let savedTemplates=readTemplates(templateStorage);
                                                   
function matchingTemplateSample(){
 const layout=project.draftLayout;
 if(!layout||!input("columns").checked||timed.length)return;
 return [...builtInTemplates,...savedTemplates].find(template=>
  layout.length===template.scenes.length&&template.scenes.every((scene,index)=>
   scene.layout===layout[index].layout&&scene.art===layout[index].art&&scene.place===layout[index].place&&
   scene.setup===layout[index].setup&&scene.speaker===layout[index].speaker)&&
  templateScript(template)===script.value);
}
function loadTemplateScript(template              ,previousName        ){
 const title=input("lessonDraftTitle");
 if(!title.value.trim()||title.value.trim()===previousName)title.value=template.name;
 clearTiming();
 startDesign.value=template.scenes.every(scene=>scene.layout==="Workplace dialogue")?"conversation":"";
 describeDesign(false);
 script.value=templateScript(template);input("columns").checked=true;
 script.dispatchEvent(new Event("input"));
 btn("replaceTemplateScript").hidden=true;
 el("templateNote").textContent=template.name+" loaded. You can edit the sample words.";
}
function chooseLessonTemplate(template              ){
 if(busy||pendingText){
  el("templateNote").textContent="Finish reviewing the imported script before applying a template.";
  return;
 }
 const previous=matchingTemplateSample();
 const replace=btn("replaceTemplateScript");replace.hidden=true;
 project.draftLayout=structuredClone(template.scenes);
 project.collection=undefined;showCollection();
 if(!track&&!namedMode()){
  startDesign.value=template.scenes.every(scene=>scene.layout==="Workplace dialogue")?"conversation":"";
  describeDesign();
 }
 if(!track&&(previous||!script.value.trim())){
  loadTemplateScript(template,previous?.name);
 }else{
  el("templateNote").textContent=template.name+" applied to the scene order. Your content stays in place.";
  if(!track){
   replace.hidden=false;
   replace.onclick=()=>{
    if(busy||track||pendingText||replace.hidden)return;
    loadTemplateScript(template);
    script.focus({preventScroll:true});
   };
  }
  soon();
 }
 btn("clearLessonTemplate").hidden=false;
}
function refreshTemplates(){
 showCollection();
 btn("replaceTemplateScript").hidden=true;
 const choices=el("templateChoices");choices.replaceChildren();
 for(const template of [...builtInTemplates,...savedTemplates]){
  const row=document.createElement("div"),pick=document.createElement("button");
  const custom=savedTemplates.includes(template);
  pick.textContent=custom?"My template · "+template.name:template.name;
  pick.onclick=()=>chooseLessonTemplate(template);row.append(pick);
  if(custom){
   const remove=document.createElement("button");remove.textContent="Remove";remove.setAttribute("aria-label","Remove saved template "+template.name);
   remove.onclick=()=>{
    savedTemplates=savedTemplates.filter(item=>item!==template);writeTemplates(templateStorage,savedTemplates);refreshTemplates();
    el("templateNote").textContent=template.name+" removed from your templates.";
   };
   row.append(remove)
  }
  choices.append(row)
 }
 btn("clearLessonTemplate").hidden=!project.draftLayout;
}
btn("clearLessonTemplate").onclick=()=>{
 if(busy||pendingText)return;
 const sample=matchingTemplateSample();
 delete project.draftLayout;btn("clearLessonTemplate").hidden=true;btn("replaceTemplateScript").hidden=true;
 if(!track){startDesign.value="";describeDesign()}
 if(sample){
  const title=input("lessonDraftTitle");
  if(title.value.trim()===sample.name)title.value="";
  script.value="";input("columns").checked=false;
  script.dispatchEvent(new Event("input"));
  el("templateNote").textContent="Template and sample script cleared.";
 }else{
  el("templateNote").textContent="Template cleared. Your words are still here.";soon();
 }
 el("lessonTemplates").querySelector("summary")?.focus({preventScroll:true});
};
btn("saveLessonTemplate").onclick=()=>ask("Save as lesson template","Save scene layouts and built-in artwork choices for another lesson.","Save template",()=>{
 const name=field("Template name",project.title);name.maxLength=55;
 return async()=>{
  const title=name.value.trim().slice(0,55);
  if(!title)throw Error("Give your lesson template a name.");
  if(savedTemplates.some(item=>item.name.toLowerCase()===title.toLowerCase()))throw Error("A template already uses that name.");
  if(savedTemplates.length>=12)throw Error("Remove one of your saved templates before adding another.");
  savedTemplates=[...savedTemplates,templateFromProject(project,title)];
  const stored=writeTemplates(templateStorage,savedTemplates);refreshTemplates();
  feedback(stored?"Saved to My templates.":"Template saved for this session.");
 };
});
input("lessonDraftTitle").oninput=()=>{
 const first=script.value.trim().split(/[.!?\n]/)[0];
 project.title=input("lessonDraftTitle").value.trim()||(first.length<=48?first:headline(first));
 soon();
};
const exportDialog=el                   ("exportOptions");
const materials=installMaterials({get:el,project:()=>project,current:()=>current,
  preview:previewExport,save:()=>exportLesson(true).catch(report)});
let encoderCheck=0;
async function refreshEncoderReadiness(){
 const ticket=++encoderCheck,button=btn("startExport"),message=el("encoderReadiness");
 button.disabled=true;message.textContent="Checking video and audio encoders…";
 const result=await inspectExport(outputSettings().profile).catch(()=>({ok:false,problem:"The encoder check could not finish. Change the export preset or save the editable project."}         ));
 if(ticket!==encoderCheck||!exportDialog.open)return;
 if(!result.ok){message.textContent=result.problem;return;}
 message.textContent="Ready to export · H.264 video and "+result.audio.toUpperCase()+" audio.";
 button.disabled=false;
}
function outputSettings(){
 const profile=exportProfile(input("exportPreset").value,project.aspect);
 const motion=input("exportReduced").checked?"still":project.motion==="still"?"draw":project.motion;
 const renderProject        ={...project,aspect:profile.aspect,motion};
 const burn=input("exportBurn").checked,bundle=input("exportBundle").checked;
 return {profile,renderProject,burn,bundle,includeSource:bundle&&input("exportSource").checked,
  resources:{burn,storyboard:input("exportStoryboard").checked,player:bundle||input("exportPlayer").checked}};
}
function previewExport(){
 const {profile,renderProject,burn}=outputSettings();
 const canvas=el                   ("exportPreview");
 const factor=480/Math.max(profile.width,profile.height);
 canvas.width=Math.round(profile.width*factor);canvas.height=Math.round(profile.height*factor);
 const context=canvas.getContext("2d");
 const poster=materials.posterTime(times);
 canvas.setAttribute("aria-label",poster===undefined?"Video framing preview":"Poster preview for scene "+input("posterScene").value);
 if(context)story(poster===undefined?renderProject:{...renderProject,motion:"still"},()=>true,clips)(context,poster??playhead.read(),poster===undefined&&burn);
 el("exportResolution").textContent=profile.width+" × "+profile.height+" · 30 fps · MP4";
 const issues=pilotReview(renderProject,clips).map((scene,i)=>({i,...scene})).filter(scene=>scene.flags.length);
 const affected=issues.length;
 el("exportReview").textContent=affected?
  affected+" of "+project.cards.length+" scenes have review notes.":"All scenes passed the automatic checks.";
 el("exportChecks").hidden=!affected;
 el("exportCheckSummary").textContent="Review "+affected+" "+(affected===1?"scene":"scenes");
 const list=el("exportIssues");list.replaceChildren();
 for(const {i,flags} of issues){
  const row=document.createElement("li"),go=document.createElement("button"),note=document.createElement("span");
  go.textContent="Go to scene "+(i+1);note.textContent=flags.join(" ");
  go.onclick=()=>{exportDialog.close();select(i);el("edit").classList.remove("bigStage");btn("showScenes").click();btn("play").focus()};
  row.append(go,note);list.append(row);
 }
}
wire("save",()=>{
 if(busy||!project.cards.length)return;
 voice.pause();refreshLesson(project);
 input("exportPreset").value="current";
 input("exportBurn").checked=input("burn").checked;
 input("exportReduced").checked=project.motion==="still";
 input("exportSource").checked=false;
 materials.reset();packageOptions();
 el                    ("exportChecks").open=false;
 previewExport();
 exportDialog.showModal();
 void refreshEncoderReadiness();
});
for(const name of ["exportBurn","exportReduced"])input(name).onchange=previewExport;
input("exportPreset").onchange=()=>{previewExport();void refreshEncoderReadiness()};
btn("exportCancel").onclick=()=>exportDialog.close();
btn("exportCheckCaptions").onclick=()=>{exportDialog.close();btn("reviewLesson").click()};
function packageOptions(){
 const bundled=input("exportBundle").checked;
 el("exportSourceChoice").hidden=!bundled;
 input("exportPlayer").disabled=bundled;
 el("exportPlayerChoice").hidden=bundled;
 if(!bundled)input("exportSource").checked=false;
 el("packageHelp").textContent=bundled?
  (input("exportSource").checked?
   "Editable ZIP includes the video, captions, transcript, offline player, project, original media and recordings. Share it with collaborators.":
   "Learner ZIP includes the video, captions, transcript and offline player. It leaves out the project and source recordings. Extract the ZIP before opening lesson.html."):
  "Your folder includes the MP4, SRT and WebVTT captions, a text transcript and any extras you selected.";
}
input("exportBundle").onchange=input("exportSource").onchange=packageOptions;
packageOptions();
const chaptersDialog=el                   ("chaptersDialog");
btn("openChapters").onclick=()=>{
 if(busy||current<0)return;
 voice.pause();
 const list=el("chapterList");list.replaceChildren();
 const chapters=lessonChapters(project);
 if(!chapters.length){
  const empty=document.createElement("p");empty.textContent="Set a chapter title in the Scene menu to jump to it here.";list.append(empty);
 }
 for(const chapter of chapters){
  const button=document.createElement("button");
  button.textContent=clock(chapter.start)+" · "+chapter.title;
  button.onclick=()=>{chaptersDialog.close();select(chapter.scene);btn("play").focus()};
  list.append(button);
 }
 chaptersDialog.showModal();
};
btn("closeChapters").onclick=()=>chaptersDialog.close();
const recoveryDialog=el                   ("recoveryDialog");
                                                                                                                              
let recoveryRequest=0;
async function showRecovery(id,reason=""){
 if(busy||recoveryDialog.open)return;
 if(track||pendingText){notice("Finish or remove the current import before opening a recovery copy.",true);return}
 voice.pause();
 const request=++recoveryRequest;
 if(dirty)await checkpoint();
 if(request!==recoveryRequest||busy||recoveryDialog.open)return;
 const list=el("recoveryVersions"),statusLine=el("recoveryNotice");list.replaceChildren();
 statusLine.textContent="Checking saved versions…";
 recoveryDialog.showModal();
 try{
  const versions=await invoke                   ("project_versions",{project:id});
  if(!recoveryDialog.open||request!==recoveryRequest)return;
  const notice=renderRecovery(list,versions,(version,scriptOnly)=>void restoreCopy(id,version,scriptOnly,statusLine));
  statusLine.textContent=[reason,notice].filter(Boolean).join(" ");
 }catch(error){if(request===recoveryRequest)statusLine.textContent=error instanceof Error?error.message:String(error)}
}
async function restoreCopy(original,version,scriptOnly,message){
 if(busy)return;
 lock(true);recoveryDialog.inert=true;message.textContent="Preparing the recovery copy…";
 try{
  if(dirty)await checkpoint();
  const newProject=uid();
  const copy=await invoke("recover_checkpoint",{project:original,version,newProject,scriptOnly});
  if(copy.id!==newProject)throw Error("The recovery copy returned an unexpected project ID.");
  validate(copy);
  project=copy;undo=[];redo=[];clips.clear();pictures.clear();dirty=false;
  loadDraftFields(copy);
  resultLine("");el("saved").hidden=true;
  recoveryDialog.close();
  if(copy.cards.length){
   lock(false);await prepare();
   if(!el("edit").hidden)feedback("Opened a recovery copy. The original is in Recent projects.");
  }else{
   el("home").hidden=false;el("edit").hidden=true;
   lock(false);focusScript();
   status("Recovered a separate script. Preview it to create new scenes. The original is unchanged.");
   await refreshRecent();
  }
 }catch(error){
  if(recoveryDialog.open)message.textContent=error instanceof Error?error.message:String(error);
  else report(error);
 }
 finally{recoveryDialog.inert=false;lock(false)}
}
recoveryDialog.oncancel=event=>{if(busy)event.preventDefault()};
btn("closeRecovery").onclick=()=>{if(!busy)recoveryDialog.close()};
wire("openRecovery",()=>showRecovery(project.id));
btn("editChapter").onclick=()=>ask("Chapter title","Leave the title blank to clear the chapter at the start of this scene.","Save chapter",()=>{
 const sceneIndex=current,originalScene=project.cards[current];
 const name=field("Chapter title",originalScene.chapter||"");
 name.maxLength=64;
 return async()=>{
  const title=name.value.trim().replace(/\s+/g," ").slice(0,64);
  const index=sceneTarget(project,sceneIndex,originalScene);
  const card={...originalScene,chapter:title||undefined};
  commitScenes(project.cards.with(index,card),index,title?"Chapter saved.":"Chapter removed.");
 };
});
btn("editReflection").onclick=()=>ask("Reflection pause","The question appears after this scene's narration. Leave the question blank to remove the pause.","Save pause",()=>{
 const sceneIndex=current,card=project.cards[sceneIndex],question=field("Question",card.reflection||"",true);
 question.maxLength=140;
 const seconds=document.createElement("select");
 for(const hold of reflectionHolds)seconds.add(new Option(hold/1000+" seconds",String(hold)));
 seconds.value=reflectionHolds.includes(card.hold||0)?String(card.hold):String(reflectionHolds[0]);
 const label=document.createElement("label");label.append("Time to reflect",seconds);el("formFields").append(label);
 return async()=>{
  const reflection=question.value.trim().replace(/\s+/g," ").slice(0,140);
  const hold=Number(seconds.value);
  if(reflection&&!reflectionHolds.includes(hold))throw Error("Choose a pause duration.");
  const next={...card,reflection:reflection||undefined};
  if(reflection)next.hold=hold;
  else if(card.reflection)delete next.hold;
  if(card.locked&&(next.hold||0)!==(card.hold||0))throw Error("Unlock this scene's timing in Edit scene before changing the pause length.");
  const index=sceneTarget(project,sceneIndex,card,next);
  commitScenes(project.cards.with(index,next),index,reflection?"Reflection pause saved.":"Reflection pause removed.");
 };
});
btn("describeScene").onclick=()=>ask("Describe visuals","Describe any action or on-screen information that the narration leaves out.","Save description",()=>{
 const fieldInput=field("Visual description",project.cards[current].visualDescription||"",true);
 fieldInput.maxLength=300;
 return async()=>{
  const description=fieldInput.value.trim().slice(0,300);
  remember();
  project.cards[current].visualDescription=description||undefined;
  soon();feedback(description?"Visual description saved for the transcript.":"Scene description cleared.");
 };
});
btn("configureCaptions").onclick=()=>ask("Caption appearance","These settings apply to the stage preview and captions printed on the video.","Apply appearance",()=>{
 const display=project.captionDisplay??captionDefaults;
 function choose(label       ,options                  ,value       ){
  const control=document.createElement("select");
  for(const [title,key] of options)control.add(new Option(title,key));
  control.value=value;
  const wrapper=document.createElement("label");wrapper.append(label,control);el("formFields").append(wrapper);
  return control;
 }
 const position=choose("Position",[["Bottom","bottom"],["Top","top"]],display.position);
 const size=choose("Text size",[["Standard","standard"],["Large","large"]],display.size);
 const palette=choose("Colors",[["White on dark","dark"],["Dark on white","light"],["Yellow on black","yellow"]],display.palette);
 return async()=>{
  const next={position:position.value,size:size.value,palette:palette.value};
  if(!validCaptionDisplay(next))throw Error("Choose a caption appearance.");
  remember();project.captionDisplay=next;renderer=story(project,()=>voice.paused,clips);draw();soon();
  feedback("Caption appearance applied.");
 };
});

                                                                                   
let loadedMusic                                          ;
async function decodeMusic(bytes            ){
 const decoded=await decode(bytes);
 if(decoded.length<rate/2||decoded.length>rate*maxMusicSeconds)throw Error("Choose music from 0.5 to 120 seconds.");
 if(decoded.numberOfChannels===1)return decoded.getChannelData(0);
 const mono=new Float32Array(decoded.length);
 for(let channel=0;channel<decoded.numberOfChannels;channel++){
  const source=decoded.getChannelData(channel);
  for(let i=0;i<source.length;i++)mono[i]+=source[i]/decoded.numberOfChannels;
 }
 return mono;
}
async function loadSoundtrack(p        ){
 const music=p.soundtrack;
 if(!music){loadedMusic=undefined;return}
 if(loadedMusic?.take===music.take)return;
 const bytes=await invoke             ("get_take",{project:p.id,digest:music.take});
 const data=await decodeMusic(bytes.slice(0));
 loadedMusic={take:music.take,data};
}
function withMix(settings            )        {
 const cards=project.cards.map((card,i)=>{
  if(settings.soundtrack&&i!==current)return card;
  if(settings.musicMuted&&settings.soundtrack)return {...card,musicMuted:true};
  if(!card.musicMuted)return card;
  const updated={...card};delete updated.musicMuted;return updated;
 });
 return {...project,cards,soundtrack:settings.soundtrack,evenNarration:settings.evenNarration||undefined};
}
audioMixerPanel({
 current:()=>!busy&&current>=0?{
  soundtrack:project.soundtrack,evenNarration:!!project.evenNarration,
  musicMuted:!!project.cards[current].musicMuted,sceneNumber:current+1
 }:undefined,
 pause:()=>voice.pause(),rate,
 decode:async(file     )=>{
  if(!/\.(wav|mp3|m4a)$/i.test(file.name)||!file.size||file.size>24_000_000)throw Error("Choose WAV, MP3 or M4A up to 24 MB.");
  return decodeMusic(await file.arrayBuffer());
 },
 preview:(player                 ,settings            ,imported              )=>{
  const audio=audioBuffer(withMix(settings),imported);
  const from=Math.min(audio.length-1,Math.round(playhead.read()*rate/1000));
  attach(player,audio.getChannelData(0).subarray(Math.max(0,from),from+5*rate));
 },
 apply:async(settings            ,imported              )=>{
  const position=playhead.read();
  lock(true);
  try{
   const next=withMix(settings);
   let prepared=next.soundtrack?loadedMusic:undefined;
   if(next.soundtrack&&imported){
    const wav=wave(imported);
    const data=await decodeMusic(wav.slice(0));
    const take=await storeAudio(project.id,wav);
    prepared={take,data};next.soundtrack={...next.soundtrack,take};
   }
   if(!validSoundtrack(next.soundtrack))throw Error("Choose valid music settings.");
   const combined=audioBuffer(next,prepared?.data);
   remember();
   loadedMusic=prepared;
   project.soundtrack=next.soundtrack;project.evenNarration=next.evenNarration;project.cards=next.cards;
   stopAt=Infinity;playhead.load(combined.getChannelData(0),position);
   syncStage(project.cards[current],current,position-times[current],true);
   draw(position);soon();feedback("Audio mix applied.");
  }finally{lock(false)}
 }
});
backgroundPanel({
  ready:()=>!busy&&current>=0&&!!project.cards[current],
  get:()=>project,index:()=>current,pause:()=>voice.pause(),
  paint:(context,card)=>{
    const preview={...project,cards:replaceScene(project.cards,current,card)};
    const local=Math.max(0,playhead.read()-times[current]);
    const moment=Math.min(Math.max(0,card.ms-1),local<100?1000:local);
    story(preview,()=>true,clips)(context,times[current]+moment,cc);
  },
  commit:(next,note)=>{
    checkProjectSize(next);
    validate(next);
    const at=playhead.read();
    remember();
    project=next;
    refreshLesson(project);
    renderer=story(project,()=>voice.paused,clips);
    syncStage(project.cards[current],current,at-times[current],true);
    draw(at);
    soon();
    feedback(note+' Undo is available.');
  }
});

mediaPanel({
 addMediaProp:item=>{measureProp(propPicture(item,pictures));addMediaProp(item)},
 project:()=>project,ready:pictureReady,remember,checkSize:checkProjectSize,changed:()=>{renderer=story(project,()=>voice.paused,clips);draw();soon()},
 apply:async item=>{
  if(current<0)return;
  await pictureReady(item.data);remember();const c=project.cards[current];
  c.mediaId=item.id;delete c.image;c.credit=item.credit||undefined;
  if(c.blocking)c.blocking.showArt=true;
  renderer=story(project,()=>voice.paused,clips);display(project,current);soon();
  el                   ('mediaDialog').close();feedback(item.name+' added to scene '+(current+1)+'.')
 }
});
brandPanel({project:()=>project,remember,changed:()=>{renderer=story(project,()=>voice.paused,clips);draw();soon()}});
overlayPanel({
 get:()=>project.cards[current],
 apply:value=>{remember();const c=project.cards[current];c.overlay=value;(c.intervals??={}).overlay??=[0,null];renderer=story(project,()=>voice.paused,clips);draw();soon();feedback('Text overlay applied.')},
 remove:()=>{const c=project.cards[current];if(!c.overlay)return;remember();delete c.overlay;if(c.intervals)delete c.intervals.overlay;renderer=story(project,()=>voice.paused,clips);draw();soon();feedback('Text overlay removed.')}
});
async function updateMotion(next        ,message       ){
 if(!validMotionLibrary(next))throw Error("This project has reached its animation limit. Delete an unused clip or import a shorter one.");
 checkProjectSize(next);
 await loadMotion(next);
 remember();
 project.motionClips=next.motionClips;project.cards=next.cards;
 renderer=story(project,()=>voice.paused,clips);draw();soon();feedback(message);
}
function checkProjectSize(next        ){
 if(new TextEncoder().encode(JSON.stringify(next)).length>maxManifest-200000)
  throw Error("This project is too large to save. Remove unused artwork or animation clips first.");
}
motionPanel({
 project:()=>project,card:()=>project.cards[current],pause:()=>voice.pause(),
 apply:async(id,incoming,settings)=>{
  const card=structuredClone(project.cards[current]);
  const library=project.motionClips??[];
  const clip=library.find(item=>item.id===id)??(incoming?.id===id?incoming:undefined);
  if(!clip)throw Error("Choose or import a clip.");
  const previous=card.motionClip;
  const replacing=previous?.id!==id;
  card.motionClip={id,...settings,offset:replacing?0:(previous?.offset??0)};
  if(replacing){
   const duration=Math.max(1,Math.round((card.ms||0)+(card.hold||0)));
   const start=Math.max(0,Math.min(Math.max(0,duration-34),Math.round(playhead.read()-times[current])));
   const end=settings.loop?duration:Math.min(duration,start+clipLength(clip));
   (card.intervals??={}).motionClip=[start,end===duration?null:end];
  }
  const cards=replaceScene(project.cards,current,card);
  const motionClips=library.includes(clip)?library:[...library,clip];
  await updateMotion({...project,cards,motionClips},"Animation clip placed. Adjust its timing below the stage.");
 },
 detach:async()=>{
  const card=structuredClone(project.cards[current]);delete card.motionClip;
  if(card.intervals)delete card.intervals.motionClip;
  await updateMotion({...project,cards:replaceScene(project.cards,current,card)},"Animation clip removed from this scene.");
 },
 remove:async(id)=>{
  if(project.cards.some(card=>card.motionClip?.id===id))throw Error("Remove the clip from its scenes before deleting it.");
  const motionClips=(project.motionClips??[]).filter(clip=>clip.id!==id);
  await updateMotion({...project,motionClips},"Unused animation clip deleted.");
 }
});
function feedback(text       ){el("actionNote").textContent=text}
function field(title       ,value="",multi=false){
 const label=document.createElement("label"),control=multi?document.createElement("textarea"):document.createElement("input");
 label.append(title,control);control.value=value;control.maxLength=multi?240:40;
 el("formFields").append(label);return control
}
function ask(title       ,intro       ,apply       ,render                      ){
 if(busy||current<0)return;
 voice.pause();el("formTitle").textContent=title;el("formIntro").textContent=intro;
 el("formFields").replaceChildren();el("formError").textContent="";btn("formApply").textContent=apply;
 const submit=render();
 btn("formCancel").onclick=()=>form.close();
 form.oncancel=e=>{if(busy)e.preventDefault()};
 btn("formApply").onclick=async()=>{
  if(busy)return;
  lock(true);btn("formCancel").disabled=btn("formApply").disabled=true;
  try{await submit();form.close()}
  catch(e){el("formError").textContent=e instanceof Error?e.message:String(e)}
  finally{lock(false);btn("formCancel").disabled=btn("formApply").disabled=false}
 };
 form.showModal();form.querySelector             ("input,textarea,select")?.focus()
}
function commitScenes(cards       ,index       ,message       ){
 if(!cards.length)throw Error("Keep at least one scene.");
 if(cards.length>maxScenes)throw Error(tooMany);
 if(!withinDuration(cards.reduce((n,c)=>n+(c.ms||0)+(c.hold||0),0)))throw Error(tooLong);
 if(cards.reduce((n,c)=>n+(c.image?.length||0),0)>3000000)throw Error("This change would exceed the picture limit.");
 checkProjectSize({...project,cards});
 voice.pause();remember();project.cards=cards;display(project,index);soon();feedback(message)
}
function replaceHere(count       ,items       ,after=false){
 const cards=project.cards.slice(),at=current+Number(after);
 cards.splice(at,count,...items);
 commitScenes(cards,Math.min(at,cards.length-1),items.length?"Scene "+(at+1)+" ready.":"Scene removed. Undo is available.")
}
function duplicateCard(c     ){
 const copy=structuredClone(c);copy.id=uid();copy.wordIds=copy.wordIds.map(()=>uid());delete copy.chapter;return copy
}
wire("copyCard",()=>replaceHere(0,[duplicateCard(project.cards[current])],true));
                       
                                                  
                                                                                                   
  
let sceneClipboard                         ;
wire("copySceneAcross",async()=>{
 if(busy||current<0)return;
 const card=structuredClone(project.cards[current]),samples=clips.get(card.take );
 if(!card.take||!samples)throw Error("Prepare the scene narration first.");
 lock(true);
 try{
  const art=sceneMedia(project,card);
  const motion=project.motionClips?.find(item=>item.id===card.motionClip?.id);
  if(card.motionClip&&!motion)throw Error("The scene has missing artwork.");
  const wav=await invoke             ("get_take",{project:project.id,digest:card.take});
  if(!wav?.byteLength)throw Error("This scene’s recording could not be read.");
  sceneClipboard={card,wav,background:project.backgrounds?.find(it=>it.id===card.background?.id),samples:samples.slice(),art:structuredClone(art),motion:structuredClone(motion)};
  btn("pasteSceneAcross").disabled=false;
  feedback("Scene copied. Open another lesson and choose Scene → Paste after this scene.");
 }finally{lock(false)}
});
function mergeSceneAsset                       (library    ,incoming  ,same                   ){
 const match=library.find(same);
 if(match)return match.id;
 let id=incoming.id;
 while(library.some(item=>item.id===id))id=uid().slice(0,16);
 library.push({...incoming,id});
 return id;
}
wire("pasteSceneAcross",async()=>{
 const copied=sceneClipboard;
 if(busy||current<0||!copied)return;
 const card=duplicateCard(copied.card);
 card.chapter=copied.card.chapter;
 const index=current+1,cards=project.cards.slice();
 cards.splice(index,0,card);
 if(cards.length>maxScenes)throw Error(tooMany);
 if(!withinDuration(cards.reduce((n,c)=>n+(c.ms||0)+(c.hold||0),0)))throw Error(tooLong);
 if(cards.reduce((n,c)=>n+(c.image?.length||0),0)>3000000)
  throw Error("There is no room for this scene’s picture.");
 const {media,backgrounds}=mergePictures(card,project,copied.art),motionClips=[...project.motionClips??[]];
 if(copied.motion&&card.motionClip){
  const incoming=copied.motion;
  card.motionClip.id=mergeSceneAsset(motionClips,incoming,item=>item.data===incoming.data&&item.frames===incoming.frames&&item.width===incoming.width&&item.height===incoming.height);
 }
 const next={...project,cards,media,motionClips};
 if(copied.background&&!backgrounds.some(it=>it.id===copied.background.id))backgrounds.push({...copied.background});
 if(backgrounds.length)next.backgrounds=backgrounds;
 if(!validMedia(media)||media.reduce((bytes,item)=>bytes+item.data.length,0)>3000000||!validMotionLibrary(next))
  throw Error("Remove unused artwork or animation clips to make room.");
 validate(next);checkProjectSize(next);
 lock(true);voice.pause();
 try{
  const image=mediaData(next,card);
  if(image)await pictureReady(image);
  for(const item of sceneMedia(next,card).media)await pictureReady(item.data);
  if(await storeAudio(project.id,copied.wav)!==card.take)throw Error("This scene’s recording could not be verified.");
  await loadMotion(next);
  remember();clips.set(card.take,copied.samples);
  Object.assign(project,{cards,media,motionClips});
  if(next.backgrounds)project.backgrounds=next.backgrounds;
  display(project,index);soon();
  feedback("Scene pasted with its recording and timing. Undo is available.");
 }finally{lock(false)}
});

characterStudio({
 current:()=>current,
 project:()=>project,
 pause:()=>voice.pause(),
 deviceCast:()=>{try{return readDesigns().castList}catch{return []}},
 commit:(card,castList,keep,index,original)=>{
  sceneTarget(project,index,original,card);
  const next={...project,cards:project.cards.with(index,card),castList};
  validate(next);checkProjectSize(next);
  if(keep){
   const library=readDesigns();
   const index=library.castList.findIndex(item=>item.look.name.toLowerCase()===keep.look.name.toLowerCase());
   if(index<0&&library.castList.length>=32)throw Error("The device library is full. Remove a design from My local library first.");
   library.castList[index<0?library.castList.length:index]=keep;
   localStorage.setItem(designStorage,JSON.stringify(library));
  }
  remember();Object.assign(project,{cards:next.cards,castList});display(project,index);soon();
  feedback(keep?"Character applied and kept on this device.":input("characterSave").checked?"Character applied and saved to My Cast.":"Character applied.");
 }
});

btn("deleteCard").onclick=()=>{
 if(project.cards.length<2){feedback("Add another scene before removing this one.");return}
 ask("Remove scene "+(current+1)+"?",project.cards[current].text,"Remove",()=>async()=>replaceHere(1,[]))
};
btn("createCard").onclick=()=>ask("Add a scene","Type a short line or add a silent title. A dialogue can reuse the current cast.","Add scene",()=>{
 const line=field("Words","",true);
 const voiceChoice=document.createElement("select"),l=document.createElement("label");
 l.append("Narration",voiceChoice);el("formFields").append(l);
 for(const o of el                   ("reader").options)if(o.value&&o.value!=="silent")voiceChoice.add(new Option(o.text,o.value));
 voiceChoice.add(new Option("Silent title · 4 seconds",""));
 if(input("reader").value&&input("reader").value!=="silent")voiceChoice.value=input("reader").value;
 voiceChoice.onchange=()=>{voiceChoice.dataset.touched="yes"};
 const keep=document.createElement("input");keep.type="checkbox";keep.checked=true;
 const label=document.createElement("label");label.append(keep," Reuse this scene’s stage if available");el("formFields").append(label);
 return async()=>{
  const text=line.value.trim().replace(/\s+/g," ");
  if(!text||text.length>157||text.split(/\s+/).length>25)throw Error("Enter a line up to 25 words and 157 characters.");
  const c=plan("|"+text.replaceAll("|"," "),true).cards[0];
  let reused=false;
  if(keep.checked){
    let setup                 ;
    try{setup=capture(project.cards[current],current)}catch{}
    if(setup){
     applySetup(c,setup);
     // The location is stored beside the setup, and the clothes are already right.
     const {background}=project.cards[current];
     if(background)c.background=structuredClone(background);
     reused=true
    }
  }
  if(!reused)applyCastLook(c,current,project.castAssignments);
  if(!voiceChoice.value){c.continuous=true;c.origin="import";c.heading=text.slice(0,45)}
  else{
   const preferred=castVoice(c,current,project.castAssignments);
   c.voiceId=!voiceChoice.dataset.touched&&preferred&&availableVoice(preferred)?preferred:voiceChoice.value;c.pace=1;
  }
  const clip=await take(project.id,c,voiceChoice.value?undefined:wave(new Float32Array(rate*4)),project.pronunciations);
  clips.set(c.take ,clip);replaceHere(0,[c],true)
 }
});
btn("splitCard").onclick=()=>{
 const c=project.cards[current],data=clips.get(c.take );
 if(!data||!c.continuous||c.origin!=="import"){feedback("Split is available on imported full recordings.");return}
 const cut=Math.round(((playhead.read()-times[current])/1000)*rate);
 if(cut<rate*.1||data.length-cut<rate*.1){feedback("Pause at least 0.1 s from either edge of the recording.");return}
 const words=c.untranscribed?[]:(c.caption||c.text).split(/\s+/);
 const at=Math.min(words.length-1,Math.max(1,Math.round(words.length*cut/data.length)));
 ask("Split recording at "+(cut/rate).toFixed(2)+" s","Review the words on each side. Blank fields omit captions. Both parts keep the cast and camera. Visual cues, props, walks, camera changes and animation clips follow the split. Other timing and sound effects reset.","Split recording",()=>{
  const a=field("First part",words.slice(0,at).join(" "),true),b=field("Second part",words.slice(at).join(" "),true);
  return async()=>{
   const parts       =[];
   for(const [n,value] of [a.value,b.value].entries()){
    const part=duplicateCard(c),text=value.trim();
    if(text.split(/\s+/).some(w=>w.length>42))throw Error("Break up long words or links.");
    edit(part,text||"Recorded narration");part.original=part.text;part.origin="import";part.continuous=true;
    part.untranscribed=!text;part.heading=text?headline(text):c.heading;part.hold=n?c.hold:0;
    if(!n){part.chapter=c.chapter;delete part.reflection}
    delete part.cueWindow;delete part.caption;delete part.chime;delete part.intervals;delete part.bookmarks;
    splitMarks(c,part,Math.round(cut*1000/rate),n===1);
    splitSpeech(c,part,Math.round(cut*1000/rate),n===1);
    if(n)part.transition="Cut";
    const clip=await take(project.id,part,wave(n?data.subarray(cut):data.subarray(0,cut)));
    clips.set(part.take ,clip);parts.push(part)
   }
   replaceHere(1,parts)
  }
 })
};
btn("keepSet").onclick=()=>{
 let setup       ;
 try{setup=capture(project.cards[current],current)}catch{feedback("Choose a presenter or conversation layout first.");return}
 ask("Save stage setup","Save the cast, styling, camera and movement with this project. Audio and words stay with their scenes.","Save setup",()=>{
  const name=field("Setup name","Setup "+((project.setups?.length||0)+1));
  return async()=>{
   const title=name.value.trim();if(!title)throw Error("Enter a setup name.");
   if(project.setups?.some(x=>x.name.toLowerCase()===title.toLowerCase()))throw Error("Use another name.");
   if((project.setups?.length||0)>=24)throw Error("Remove an unused setup first.");
   remember();(project.setups??=[]).push({name:title,setup});soon();feedback("Setup saved in this lesson.")
  }
 })
};
btn("useSet").onclick=()=>{
 const shelf=project.setups;
 if(!shelf?.length){feedback("Save a stage setup first.");return}
 ask("Reuse a setup","Apply a look without replacing audio, captions or script. Undo reverses a group change.","Apply",()=>{
  const list=document.createElement("select"),scope=document.createElement("select");
  shelf.forEach((x,i)=>list.add(new Option(x.name,String(i))));
  for(const x of ["Current scene","Current and following scenes","All scenes","Remove saved setup"])scope.add(new Option(x,x));
  for(const [title,control] of [["Setup",list],["Apply to",scope]]         ){
    const l=document.createElement("label");l.append(title,control);el("formFields").append(l)
  }
  return async()=>{
   const n=list.selectedIndex;
   if(scope.selectedIndex===3){remember();shelf.splice(n,1);soon();feedback("Setup removed.");return}
   const cards=structuredClone(project.cards);
   cards.forEach((c,i)=>{if(i===current||scope.selectedIndex===2||(scope.selectedIndex===1&&i>current))reuseSetup(c,i,shelf[n].setup)});
   commitScenes(cards,current,"Stage setup applied.")
  }
 })
};

import {starters as sceneStarters,arrange,matchCast,restyle} from "./director.js";
function stageList(title       ,items         ){
 const l=document.createElement('label'),list=document.createElement('select');
 items.forEach((s,i)=>list.add(new Option(s,String(i))));
 list.selectedIndex=0;l.append(title,list);el('formFields').append(l);return list
}
btn('castSwap').onclick=()=>{
 const cast=project.castList,groups=matchCast(project.cards);
 if(!cast?.length){feedback('Use Stage > Customize > Save to cast first.');btn('showStage').click();return}
 if(!groups.length){feedback('Choose a scene with a character first.');return}
 ask('Update a recurring character','Match by character name in either role. Each scene keeps its voice, movement and timing. Undo reverses the whole change.','Update character',()=>{
  const match=stageList('Replace',groups.map(g=>g.name+' · '+g.roles.length+' appearances'));
  const who=stageList('Use saved character',cast.map(c=>c.look.name));
  const scope=stageList('Apply to',['All scenes','Current and following scenes']);
  return async()=>{
   const cards=structuredClone(project.cards);
   const count=restyle(cards,groups[match.selectedIndex],cast[who.selectedIndex],scope.selectedIndex?current:0);
   if(!count)throw Error('This character does not appear in the selected scenes.');
   commitScenes(cards,current,'Character updated in '+count+' appearances.')
  }
 })
};
btn('styleLesson').onclick=()=>ask('Arrange lesson','Apply a scene starter while keeping your words, recording, cast and visual cues. This resets character entrances, positions and set timing. Pictures are hidden. Undo reverses the group change.','Arrange',()=>{
 const preset=stageList('Scene starter',sceneStarters);
 const scope=stageList('Apply to',['Current scene','Current and following scenes','All scenes']);
 const turns=stageList('Conversation speaker',['Starter default','Alternate each scene','Presenter','Partner']);
 return async()=>{
  const cards=structuredClone(project.cards),first=scope.selectedIndex===2?0:current;
  const stop=scope.selectedIndex===0?first+1:cards.length;
  for(let i=first;i<stop;i++){
   const c=cards[i];arrange(c,i,sceneStarters[preset.selectedIndex]);
   if(turns.selectedIndex){
    if((c                           ).layout!=='Workplace dialogue')throw Error('Choose a two-person scene or use the default speaker.');
    Object.assign(c,{speaker:(turns.selectedIndex===3||(turns.selectedIndex===1&&(i-first)%2===1))?'Right':'Left'})
   }
  }
  commitScenes(cards,first,'Arranged '+(stop-first)+' scenes. Audio unchanged.')
 }
});

const storyboard=el                   ("storyboard");
wire("openStoryboard",()=>{
 if(busy||current<0)return;
 voice.pause();
 const list=el("sbList"),position=el                   ("sbPosition");
 const original=project.cards.map((_,i)=>i);
 let order=original.slice(),chosen=current,drag=-1;
 const previews=story(project,()=>true,clips);
 const thumbs=project.cards.map((c,i)=>{
  const cv=document.createElement("canvas");
  cv.width=project.aspect==="tall"?162:288;
  cv.height=project.aspect==="square"||project.aspect==="tall"?288:162;
  cv.setAttribute("aria-hidden","true");
  previews(cv.getContext("2d") ,times[i]+(c.ms||1)*.6,false);
  return cv
 });
 position.replaceChildren();
 original.forEach(i=>position.add(new Option(String(i+1),String(i))));
 function refreshSelection(focus=false){
  const at=order.indexOf(chosen);
  position.selectedIndex=at;
  btn("sbEarlier").disabled=at===0;btn("sbLater").disabled=at===order.length-1;
  el("sbStatus").textContent="Scene "+(at+1)+" of "+order.length;
  Array.from(list.children).forEach((b,i)=>b.setAttribute("aria-pressed",String(i===at)));
  if(focus){
   const item=list.children[at]               ;
   item.focus({preventScroll:true});item.scrollIntoView({block:"nearest"})
  }
 }
 function move(to       ){
  if(to<0||to>=order.length)return;
  order.splice(order.indexOf(chosen),1);order.splice(to,0,chosen);paintList();refreshSelection(true)
 }
 function paintList(){
  list.replaceChildren();
  let elapsed=0;
  order.forEach((id,i)=>{
   const c=project.cards[id],b=document.createElement("button"),label=document.createElement("strong"),line=document.createElement("span");
   const duration=(c.ms||0)+(c.hold||0);
   label.textContent=(i+1)+" · "+clock(elapsed)+" · "+(duration/1000).toFixed(1)+" s";
   elapsed+=duration;line.textContent=c.caption||(c.untranscribed?c.heading:c.text);
   b.draggable=true;b.append(label,thumbs[id],line);
   b.onclick=()=>{chosen=id;refreshSelection()};
   b.ondragstart=e=>{drag=id;chosen=id;refreshSelection();e.dataTransfer?.setData("text/plain",String(id))};
   b.ondragover=e=>{if(drag>=0){e.preventDefault();b.dataset.drop="true"}};
   b.ondragleave=()=>{delete b.dataset.drop};
   b.ondrop=e=>{if(drag<0)return;e.preventDefault();chosen=drag;drag=-1;move(i)};
   b.ondragend=()=>{drag=-1;Array.from(list.children).forEach(x=>delete (x               ).dataset.drop)};
   list.append(b)
  });
  refreshSelection()
 }
 position.onchange=()=>move(position.selectedIndex);
 btn("sbEarlier").onclick=()=>move(order.indexOf(chosen)-1);
 btn("sbLater").onclick=()=>move(order.indexOf(chosen)+1);
 btn("sbReset").onclick=()=>{order=original.slice();paintList();refreshSelection(true)};
 btn("sbCancel").onclick=()=>storyboard.close();
 btn("sbApply").onclick=()=>{
  try{
   if(order.some((id,i)=>id!==i))commitScenes(order.map(i=>project.cards[i]),order.indexOf(chosen),"Scene order updated.");
   else select(chosen);
   storyboard.close()
  }catch(e){el("sbError").textContent=e instanceof Error?e.message:String(e)}
 };
 el("sbError").textContent="";paintList();storyboard.showModal();refreshSelection(true)
});

const libraryDialog=el                   ('localShelf');
                                                              
const designStorage="OpenStage.Explainer.designs.v1";
function readDesigns()             {
 const raw=localStorage.getItem(designStorage);
 const data=raw?JSON.parse(raw):{castList:[],setups:[]};
 if(!Array.isArray(data?.setups)||!Array.isArray(data?.castList)||!validShelf(data.setups,data.castList)||
    !validMedia(data.media)||data.media?.some(item=>item.originalId))
  throw Error('Could not read this device’s saved designs.');
 checkPropMedia({...data,cards:[]});
 return data
}
btn("localLibrary").onclick=()=>{
 if(busy)return;
 voice.pause();
 const message=el('shelfFeedback');
 message.textContent='';
 function fillLibrary(){
  const from=el('projectDesigns'),to=el('deviceDesigns');
  from.replaceChildren();to.replaceChildren();
  const device=readDesigns();
  function show(container            ,source             ,onDevice        ){
   function group                  (items    ,target    ,label       ,max       ,title                 ){
    items.forEach((item,i)=>{
     const row=document.createElement('div'),name=document.createElement('strong'),copy=document.createElement('button');
     name.textContent=label+' · '+title(item);
     copy.textContent=onDevice?'Add to project':'Keep on device';
     copy.setAttribute('aria-label',copy.textContent+' · '+title(item));
     const duplicate=target.some(t=>title(t).trim().toLowerCase()===title(item).trim().toLowerCase());
     if(duplicate){copy.disabled=true;copy.textContent='Name already used'}
      copy.onclick=async()=>{
      try{
        if(duplicate||copy.disabled)return;
       if(target.length>=max)throw Error('Remove an unused '+label.toLowerCase()+' first.');
        const saved=structuredClone(item),usesPictures=saved.setup&&propIds(saved.setup).length;
        let media;
        if(usesPictures){
         const sourceArt=sceneMedia(onDevice?device:project,saved.setup);
         media=mergePictures(saved.setup,onDevice?project:device,sourceArt,!onDevice).media;
         if(onDevice){
          copy.disabled=true;
          checkProjectSize({...project,media,setups:[...project.setups??[],saved]});
          for(const entry of media)await pictureReady(entry.data);
          if(!copy.isConnected||!libraryDialog.open)return;
         }else device.media=media
        }
        if(onDevice){remember();if(media)project.media=media}
        target.push(saved);
       if(onDevice){
        project.castList=lesson.castList;project.setups=lesson.setups;soon();
        syncStage(project.cards[current],current,playhead.read()-times[current],true)
       }else localStorage.setItem(designStorage,JSON.stringify(device));
       fillLibrary();message.textContent=title(item)+(onDevice?' added to this project.':' saved on this device.')
        if(usesPictures&&!onDevice)message.textContent+=' Device setups keep small picture copies. Save Project keeps the full PNGs.';
       }catch(e){copy.disabled=false;fillLibrary();message.textContent=e instanceof Error?e.message:String(e)}
     };
     row.append(name,copy);
     if(onDevice){
      const remove=document.createElement('button');remove.textContent='Remove';
      remove.setAttribute('aria-label','Remove local copy of '+title(item));
      remove.onclick=()=>{
       if(remove.textContent==='Remove'){remove.textContent='Confirm removal';remove.setAttribute('aria-label','Confirm removal of '+title(item));return}
       try{
         items.splice(i,1);
         if(device.media)device.media=device.media.filter(m=>device.setups.some(row=>propIds(row.setup).includes(m.id)));
         localStorage.setItem(designStorage,JSON.stringify(device));
        fillLibrary();message.textContent='Local copy removed. Saved lessons are unchanged.'
        }catch(e){fillLibrary();message.textContent='Could not remove the local copy.'}
      };
      row.append(remove)
     }
     container.append(row)
    })
   }
   const target=onDevice?lesson:device;
   group(source.castList,target.castList,'Character',32,x=>x.look.name);
   group(source.setups,target.setups,'Setup',24,x=>x.name);
   if(!container.childElementCount)container.textContent='No saved designs yet.'
  }
  const lesson={castList:project.castList||[],setups:project.setups||[]};
  show(from,lesson,false);show(to,device,true)
 }
 try{fillLibrary()}catch{message.textContent='Local storage is unavailable. Use Save Project to keep your designs.'}
 btn('shelfClose').onclick=()=>libraryDialog.close();libraryDialog.showModal()
};

import {startLesson} from './director.js';
const startDesign=el                   ('startDesign');
let designChoices                       =[];
const startCast=chooseStartingCast(startDesign);
function loadStartDesigns(){
 const selected=startDesign.value;
 startDesign.replaceChildren();
 for(const [title,key] of [['Automatic visuals',''],['Studio presenter','presenter'],['Two-person conversation','conversation'],['Named dialogue','named']])
  startDesign.add(new Option(title,key));
 try{
  const library=readDesigns();
  designChoices=library.setups.map(row=>({...row,media:sceneMedia(library,row.setup).media}))
 }catch{designChoices=[]}
 designChoices.forEach((s,i)=>startDesign.add(new Option('My setup · '+s.name,'local'+i)));
 startDesign.value=selected.startsWith('local')?'':selected;
 describeDesign()
}
function describeDesign(refreshTiming=true){
 const mode=startDesign.value;
 startCast.sync();
 dialogueSettings(refreshTiming);
 el('designExplanation').textContent=mode==='named'?'Start each line with a name and a colon. Use Narrator for an offstage voice.':mode==='conversation'?'Alternate speakers by scene. Choose a second voice below or import a recording.':mode==='presenter'?'One presenter opens and closes the lesson. Middle scenes can show pictures.':mode?'Use this saved setup for all scenes.':'Explainer chooses visuals from your words.'
}
startDesign.onchange=()=>{const wasNamed=!el("namedExample").hidden;if(project.draftLayout){delete project.draftLayout;btn("clearLessonTemplate").hidden=true;btn("replaceTemplateScript").hidden=true;el("templateNote").textContent="Lesson style changed. Your words are still here.";soon()}describeDesign(wasNamed!==namedMode())};
function designNewLesson(cards,target){
 const mode=startDesign.value;
 if(mode.startsWith('local')){
  const selected=designChoices[Number(mode.slice(5))];
  startLesson(cards,'custom',selected?.setup);
  if(selected?.media.length)target.media=structuredClone(selected.media)
 }
 else startLesson(cards,mode);
 applyTemplate(cards,project.draftLayout);
 applyLessonCollection(cards,project.collection,namedMode()||mode==='conversation');
 for(const [index,card] of cards.entries())applyCastLook(card,index,project.castAssignments);
 startCast.apply(cards);
}
loadStartDesigns();

import {speechPanel,splitSpeech} from "./director.js";
wire("editSpeech",()=>{
 if(busy||current<0)return;
 voice.pause();
 const index=current;
 speechPanel(project,index,clips,playhead.read()-times[index],attach,(draft,at)=>{
  const cards=project.cards.slice();cards[index]=draft;
  commitScenes(cards,index,"Speech settings applied.");
  jump(times[index]+at)
 })
});

import {releaseCuts,cutEditor,dialogue} from "./director.js";
function namedMode(){return startDesign.value==='named'}
function dialogueSettings(refreshTiming=true){
 const active=namedMode()||startDesign.value==='conversation';
 el("roleVoices").hidden=!active;el("offVoiceLabel").hidden=!namedMode();
 el("namedExample").hidden=!namedMode();
 if(active)void readersReady.then(()=>{
  for(const id of ['secondVoice','offVoice']){
   const list=el                   (id);
   if(list.options.length)continue;
   list.add(new Option('Same as main voice',''));
   for(const voiceOption of Array.from(el                   ('reader').options)){
    if(voiceOption.value&&voiceOption.value!=='silent')list.add(new Option(voiceOption.text,voiceOption.value))
   }
   list.value='';list.disabled=list.options.length===1;btn(id+"Test").hidden=list.disabled;
   if(id==='secondVoice'&&Array.from(list.options).some(o=>o.value==='avatar:am_michael')&&input('reader').value!=='avatar:am_michael')list.value='avatar:am_michael'
  }
 });
 if(refreshTiming)updateTiming()
}
function assignReader(card     ){
 const base=settings('reader');
 if(namedMode()||startDesign.value==='conversation'){
  const c=card                                                     ;
  const target=c.turns?.[0]?.[1]==='Off'?'offVoice':c.speaker==='Right'?'secondVoice':'';
  if(target&&input(target).value)base.voiceId=input(target).value
 }
 const match=castVoice(card,0,project.castAssignments);
 if(match&&availableVoice(match))base.voiceId=match;
 Object.assign(card,base)
}

for(const id of ['secondVoice','offVoice'])wire(id+'Test',async()=>{
 await readersReady;
 const config=settings('reader'),voiceId=input(id).value||config.voiceId;
 if(!voiceId||voiceId==='silent')return;
 const button=btn(id+'Test');button.disabled=true;button.textContent='Preparing…';
 try{
  stopVoiceSample();
  const token=auditionRequest;
  const bytes=await invoke('narrate',{text:previewLine,voiceId,pace:config.pace,preview:true});
  const decoded=await decode(bytes);
  if(token!==auditionRequest||el('home').hidden||busy||track)return;
  attach(audition,decoded.getChannelData(0));await audition.play()
 }finally{button.disabled=false;button.textContent='Listen'}
});


const reviewer=el                   ('reviewer');
wire('reviewLesson',()=>{
 if(busy)return;
 voice.pause();refreshLesson(project);
 const entries=pilotReview(project,clips),fields                      =[];
 const list=el('reviewList');list.replaceChildren();
 const jumpTo=(i       )=>{
   reviewer.close();select(i);btn("showScenes").click();el('edit').classList.remove('bigStage');btn('play').focus()
 };
 entries.forEach((entry,i)=>{
   const row=document.createElement('div'),label=document.createElement('label'),go=document.createElement('button');
   const field=document.createElement('textarea');
   const tag='Scene '+(i+1)+' · '+clock(entry.start)+' – '+clock(entry.end);
   label.textContent=tag;label.htmlFor='review-'+i;
   go.textContent='Go to scene';go.setAttribute('aria-label','Go to scene '+(i+1));
   field.id=label.htmlFor;field.value=entry.text;field.maxLength=1600;field.rows=2;
   field.placeholder="Enter spoken words or a description of the sound";
   fields.push(field);row.append(label,go,field);
   go.onclick=()=>{if(saveCorrections())jumpTo(i)};
   const msgs=document.createElement('p');msgs.id='review-note-'+i;msgs.textContent=entry.flags.join(' ');
   field.setAttribute('aria-describedby',msgs.id);row.append(msgs);row.dataset.issue=String(entry.flags.length>0);
   list.append(row)
 });
 function saveCorrections(){
   const values=fields.map(f=>f.value.trim().replace(/\s+/g,' '));
   const bad=values.findIndex((v,i)=>v!==entries[i].text&&((!v&&!project.cards[i].untranscribed)||v.split(/\s+/).some(w=>w.length>42)));
   if(bad>=0){el('reviewError').textContent='Scene '+(bad+1)+' needs readable text with no words over 42 characters.';input('issuesOnly').checked=false;filterRows();fields[bad].focus();return false}
   if(values.some((v,i)=>v!==entries[i].text)){
     remember();
     values.forEach((v,i)=>{
       const c=project.cards[i];
       if(v!==entries[i].text)c.caption=v&&(c.untranscribed||v!==c.text)?v:undefined
     });
     refreshLesson(project);renderer=story(project,()=>voice.paused,clips);draw();soon();
     feedback('Captions updated. Narration unchanged.')
   }
   return true
 }
 const count=entries.filter(e=>e.flags.length).length;
 el('reviewSummary').textContent=count+' of '+entries.length+' scenes flagged. Check the wording against the recording. Changes affect captions only.';
 function filterRows(){
  const query=input('reviewFind').value.trim().toLowerCase();
  let n=0;
  Array.from(list.children).forEach((node,i)=>{
    const row=node               ;
    row.hidden=(input('issuesOnly').checked&&!entries[i].flags.length)||!fields[i].value.toLowerCase().includes(query);
    if(!row.hidden)n++
  });
  el('reviewMatches').textContent=n+' shown'
 }
 input('issuesOnly').checked=false;input('reviewFind').value='';
 input('issuesOnly').onchange=filterRows;input('reviewFind').oninput=filterRows;
 filterRows();el('reviewError').textContent='';
 btn('cancelReview').onclick=()=>reviewer.close();
 btn('applyReview').onclick=()=>{if(saveCorrections())reviewer.close()};
 reviewer.showModal()
});

import {labelCaptions} from "./director.js";
function refreshLesson(p        ){rebuild(p);labelCaptions(p)}
input("speakerLabels").onchange=()=>{
 if(busy)return;
 remember();project.speakerLabels=input("speakerLabels").checked;
 refreshLesson(project);draw();soon()
};
function activeContentScene(){
 if(busy||current<0||el("edit").hidden)return;
 const card=project.cards[current];
 return card?{card,index:current,local:Math.max(0,playhead.read()-times[current]),
  characterStyle:project.characterStyle,
  customCast:'host' in card||'hostLook' in card||Boolean(card.turns?.length)}:undefined;
}
const sceneControls={
 current:activeContentScene,pause:()=>voice.pause(),
 commit:(card     ,message       )=>{
  const next={...project,cards:replaceScene(project.cards,current,card)};
  validate(next);
  commitScenes(next.cards,current,message);
 },
 render:(card     ,context                         ,still=false)=>{
  const preview={...project,aspect:"wide"         ,motion:still?"still"         :"draw"         ,cards:[card],captions:[]};
  const paint=story(preview,()=>false,clips);
  return (time       )=>paint(context,time,false);
 }
};
const openTeachingScene=sceneLibrary(sceneControls);
stageActionPanel(sceneControls);
for(const [id,file] of [
 ["openClassroomExample","Classroom.osexplain"],
 ["openWorkplaceExample","Workplace_Conversation.osexplain"],
 ["openLabExample","Lab_Demonstration.osexplain"],
 ["openWorkedExample","Worked_Example.osexplain"],
 ["openWalkthroughExample","Step_by_Step_Walkthrough.osexplain"],
 ["openDebriefExample","Scenario_Debrief.osexplain"]
]){
 wire(id,async()=>{
  if(busy)return;
  if(track||pendingText){notice("Finish or remove your import before opening an example.",true);return}
  lock(true);
  const feedback=el("editableExampleStatus");
  feedback.textContent="Opening the example…";
  try{
   if(dirty)await checkpoint();
   const embedded=(window                                                     ).explainerExamples?.[file];
   let data           ;
   if(embedded)data=Uint8Array.from(atob(embedded),char=>char.charCodeAt(0));
   else{
    const response=await fetch("./examples/"+file);
    if(!response.ok)throw Error("This example could not be opened.");
    data=new Uint8Array(await response.arrayBuffer());
   }
   const loaded=await invoke         ("import_copy",data);
   validate(loaded);
   project=loaded;dirty=false;undo=[];redo=[];btn("redo").disabled=true;clips.clear();
   loadDraftFields(loaded);
   await prepare();
   feedback.textContent="";
  }catch(error){
   feedback.textContent=error instanceof Error?error.message:String(error);
  }finally{lock(false)}
 });
}

const collectionInput=el                   ("lessonCollection");
for(const kit of lessonCollections)collectionInput.add(new Option(kit.title,kit.id));
function showCollection(){
 const selection=el                   ("lessonCollection");
 const selected=lessonCollection(project.collection);
 selection.value=selected?.id||"";
 const note=el("collectionNote");note.textContent=selected?.lead||"";note.hidden=!selected;
}
collectionInput.onchange=()=>{
 if(busy)return;
 project.collection=lessonCollection(collectionInput.value)?.id;showCollection();soon();
};

function availableVoice(id       ){
 return Array.from(el                   ("reader").options).some(item=>item.value===id&&!item.disabled);
}
const lessonCastDialog=el                   ("lessonCast");
const castCharacter=el                   ("castCharacter"),castLook=el                   ("castLook");
const castReader=el                   ("castReader"),castNote=el("castNote");
const regenerate=input("castRegenerate");
let castJob                          ;
                                                        
let looks            =[];
const castKey=(name       )=>name.trim().toLowerCase();
const trackedCharacter=()=>project.castAssignments?.find(item=>castKey(item.name)===castKey(castCharacter.value));
function loadCastChoices(){
 const current=trackedCharacter();
 const design=current?.design;
 const included=design?looks.findIndex(look=>JSON.stringify(look)===JSON.stringify(design)):-1;
 castLook.querySelector('[data-saved]')?.remove();
 if(design&&included<0){
  const option=new Option(design.look.name+" · saved assignment","assigned");option.dataset.saved="true";castLook.add(option);
 }
 castLook.value=design?(included>=0?String(included):"assigned"):"";
 castReader.querySelector('[data-missing]')?.remove();
 if(current?.voice&&!availableVoice(current.voice)){
  const missing=new Option("Assigned voice is unavailable",current.voice);missing.dataset.missing="true";missing.disabled=true;castReader.add(missing);
 }
 castReader.value=current?.voice||"";
 castNote.textContent="";
 refreshCastVoice();
}
function refreshCastVoice(){
 regenerate.hidden=el("castRegenerateChoice").hidden=!castReader.value||!availableVoice(castReader.value);
 regenerate.checked=!regenerate.hidden;
}
wire("openLessonCast",async()=>{
 if(busy||current<0)return;
 await readersReady;if(busy||current<0)return;
 const characters=castScenes(project.cards);
 if(!characters.length){feedback("Add a presenter or a conversation scene first.");return}
 voice.pause();
 castCharacter.replaceChildren(...characters.map(item=>new Option(item.name+" · "+item.scenes+(item.scenes===1?" scene":" scenes"),item.name)));
 const active=castName(project.cards[current],current);
 const match=active&&characters.find(item=>castKey(item.name)===castKey(active));
 if(match)castCharacter.value=match.name;
 let device            ;
 try{device=readDesigns().castList}catch{device=[]}
 looks=[...project.castList??[],...device];
 castLook.replaceChildren(new Option("Keep the current look",""));
 for(const [i,look] of looks.entries())castLook.add(new Option(look.look.name+(i<(project.castList?.length??0)?"":" · on this device"),String(i)));
 castReader.replaceChildren(new Option("Use the scene’s voice",""));
 for(const item of el                   ("reader").options)if(item.value&&item.value!=="silent")castReader.add(new Option(item.text,item.value));
 loadCastChoices();lessonCastDialog.showModal();
});
castCharacter.onchange=loadCastChoices;
castReader.onchange=refreshCastVoice;
btn("cancelLessonCast").onclick=()=>{if(castJob)castJob.abort();else lessonCastDialog.close()};
lessonCastDialog.oncancel=event=>{if(castJob){event.preventDefault();castJob.abort()}};
wire("applyLessonCast",async()=>{
 if(busy||!lessonCastDialog.open)return;
 const name=castCharacter.value,voiceId=castReader.value||undefined,currentAssignment=trackedCharacter();
 const design=castLook.value==="assigned"?currentAssignment?.design:castLook.value?looks[Number(castLook.value)]:undefined;
 const entry               ={name,voice:voiceId,design:design&&structuredClone(design)};
 const assignments=(project.castAssignments??[]).filter(item=>castKey(item.name)!==castKey(name));
 if(entry.voice||entry.design)assignments.push(entry);
 if(!validCastAssignments(assignments)){castNote.textContent="Keep up to 32 named character assignments.";return}
 const nextCards=structuredClone(project.cards);
 const replacements=new Map                     ();
 const index=current,owner=project.id;
 const control=new AbortController();castJob=control;lock(true);
 for(const control of [castCharacter,castLook,castReader,regenerate,btn("applyLessonCast")])control.disabled=true;
 try{
  let narrations=0,looksChanged=0;
  for(const [i,card] of nextCards.entries()){
   if(design&&applyCastLook(card,i,[entry]))looksChanged++;
   const speaker=castName(card,i);
   if(!regenerate.checked||!voiceId||!availableVoice(voiceId)||!speaker||castKey(speaker)!==castKey(name)||
    card.origin!=="device"||card.voiceId===voiceId)continue;
   control.signal.throwIfAborted();
   castNote.textContent="Preparing narration for scene "+(i+1)+"…";
   const previousMs=card.ms??0;
   card.voiceId=voiceId;delete card.take;delete card.lipKeys;delete card.cueWindow;
   const clip=await take(owner,card,undefined,project.pronunciations);
   if(card.locked&&Math.abs((card.ms??0)-previousMs)>1)throw Error("Unlock the timing in scene "+(i+1)+" to replace its narration.");
   replacements.set(card.take ,clip);narrations++;
  }
  control.signal.throwIfAborted();
  const next={...project,cards:nextCards,castAssignments:assignments};
  validate(next);checkProjectSize(next);
  for(const [digest,clip] of replacements)clips.set(digest,clip);
  commitScenes(nextCards,index, name+" · "+looksChanged+" staged, "+narrations+" narration updates.");
  project.castAssignments=assignments;lessonCastDialog.close();
 }catch(error){castNote.textContent=control.signal.aborted?"Canceled. Your lesson is ready to edit.":error instanceof Error?error.message:String(error)}
 finally{
  castJob=undefined;lock(false);
  for(const control of [castCharacter,castLook,castReader,regenerate,btn("applyLessonCast")])control.disabled=false;
 }
});


window.addEventListener('castready',()=>{ if(!el('edit').hidden && voice.paused)draw(); });
window.addEventListener('casterror',event=>report(event.detail));
setupExample(btn('animatedExample'));
for(const demo of ['animatedExample','peopleExample','filmExample','walkExample'])wire(demo,async()=>{
 if(busy)return;
 if(track||pendingText){notice('Finish or remove your import before opening the example.',true);return}
 if(dirty)await checkpoint();
 await demoLesson(demo);
 if(!el('edit').hidden)feedback('Press Play or open Stage → Character studio to change the cast.');
});
function decodeTemplate(data){
    if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data);
    const raw=atob(data),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    return bytes;
  }
  async function demoLesson(animated=false){
 if(busy)return;
 lock(true);
 try{
  const p=await invoke("import_copy",decodeTemplate(animated==="walkExample"?window.walkData:animated==="filmExample"?window.filmData:window.demoData));
  if(animated&&!['filmExample','walkExample'].includes(animated))animatedExample(p,animated==='peopleExample');
  validate(p);project=p;undo=[];redo=[];clips.clear();loadDraftFields(p);
  if(animated)await checkpoint();
  await prepare(0);
 }finally{lock(false)}
}
installNavigation(()=>busy);
await readersReady;
await home();

