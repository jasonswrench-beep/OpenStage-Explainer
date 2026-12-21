import {audioAlignment} from './production.js';
import {labelCaptions} from './dialogue.js';
import {rebuild as refreshText} from './lesson.js';
import {speechAt,turnAt,lips,envelope} from './speech.js';
import {design} from './design.js';
import {displayName} from './look.js';
import {mouthModes} from './movement.js';
import {story} from './composition.js';
import {defaults,eligible} from './blocking.js';
const id=k=>document.getElementById(k);
function button(s,fn){
 const b=document.createElement('button');b.textContent=s;b.onclick=fn;return b
}
function dropdown(key,items,initial,onchange){
 const el=id(key);el.replaceChildren();
 for(const [value,title] of items)el.add(new Option(title,value));
 el.value=String(initial);el.onchange=()=>onchange(el.value)
}
export function speechPanel(project,index,clips,start,attach,save){
 const draft=structuredClone(project.cards[index]),pcm=clips.get(draft.take);
 if(!pcm)throw Error('This scene needs a recording first.');
 const panel=id('speechDialog'),audio=id('linePlayer'),cv=id('facePreview'),wave=id('speechWave'),slider=id('speechScrub');
 const max=Math.max(1,Math.floor(draft.ms)-1),message=id('speechNotice'),items=id('speechItems');
 const original=design(draft,index);
 const hasStage=eligible(original);
 const d=design(draft,index),duo=d.layout==='Workplace dialogue';
 const names={Left:displayName(draft,d,'host'),Right:displayName(draft,d,'guest'),Off:'Offstage'};
 if(names.Left===names.Right){names.Left+=' · presenter';names.Right+=' · partner'}
 const choices=(duo?['Left','Right','Off']:['Left','Off']).map(k=>[k,names[k]]);
 const copy={...project,cards:project.cards.slice()};copy.cards[index]=draft;
 let at=Math.min(max,Math.max(0,Math.round(start))),frame=0,stop=Infinity,paint,closed=false;
 const offset=project.cards.slice(0,index).reduce((s,c)=>s+c.ms+(c.hold||0),0);
 const cueTime=t=>(t/1000).toFixed(2)+' s';
 const clamp=t=>Math.min(max,Math.max(0,Math.round(t)));
 const seek=t=>{pause();at=clamp(t);redraw()};
 cv.width=project.aspect==='tall'?405:768;cv.height=project.aspect==='tall'?720:project.aspect==='square'?768:432;
 const env=envelope(pcm),g=wave.getContext('2d'),width=wave.width;
 const peaks=Array.from({length:width},(_,i)=>{
  let peak=0;for(let j=Math.floor(i*env.length/width);j<(i+1)*env.length/width;j++)peak=Math.max(peak,env[j]||0);
  return Math.min(45,1+Math.sqrt(peak)*85)
 });
 const marks=audioAlignment(draft)??draft.marks;
 const words=id('wordSeek');words.replaceChildren();
 id('spokenLine').textContent=draft.caption||(draft.untranscribed?'Recording without transcript':draft.text);
 if(!draft.untranscribed)draft.text.split(/\s+/).forEach((word,i)=>{
  const pos=marks?.[i];if(!Number.isFinite(pos))return;
  const b=button(word,()=>seek(pos));b.title=(audioAlignment(draft)?'Matched timing · ':'Estimated start · ')+cueTime(pos);words.append(b)
 });
 slider.max=String(max);slider.oninput=()=>seek(Number(slider.value));
 wave.onclick=e=>{const r=wave.getBoundingClientRect();seek((e.clientX-r.left)/r.width*max)};
 function redraw(){
  if(closed)return;
  slider.value=String(at);
  paint(cv.getContext('2d'),offset+at,true);
  const role=turnAt(draft,design(draft,index),at);
  const form=speechAt(draft,pcm,at,role==='Off'||project.motion==='still').form;
  id('speechTime').textContent=cueTime(at)+' / '+cueTime(max)+' · '+names[role]+' · '+form;
  g.fillStyle='#e5eff0';g.fillRect(0,0,width,104);
  const x=at*width/max;
  for(let i=0;i<width;i++){g.fillStyle=i<=x?'#076b61':'#719aa8';g.fillRect(i,52-peaks[i],1,2*peaks[i])}
  for(const [t] of draft.turns||[]){g.fillStyle='#483ba0';g.fillRect(t/max*width,0,4,104)}
  for(const [t,,ms] of draft.lipKeys||[]){g.fillStyle='#ba5328';g.fillRect(t/max*width,95,Math.max(3,ms/max*width),8)}
  g.fillStyle='#172942';g.fillRect(x-2,0,4,104);
  const wi=Array.isArray(marks)?marks.findLastIndex(t=>t<=at):-1;
  Array.from(words.children).forEach((b,i)=>b.setAttribute('aria-current',String(i===wi)))
 }
 function rebuild(){
  refreshText(copy);labelCaptions(copy);paint=story(copy,()=>false,clips);items.replaceChildren();
  const all=['turns','lipKeys'].flatMap(k=>(draft[k]||[]).map(([time,value,dur],i)=>({k,time,value,dur,i}))).sort((a,b)=>a.time-b.time);
  for(const {k,time,value,dur,i} of all){
   const row=document.createElement('div'),title=cueTime(time)+' · '+(k==='turns'?names[value]:value+' '+dur+' ms');
   const remove=button('Remove',()=>{draft[k].splice(i,1);rebuild()});
   remove.setAttribute('aria-label','Remove '+title);row.append(button(title,()=>seek(time)),remove);items.append(row)
  }
  id('clearSpeech').disabled=!all.length;redraw()
 }
 function put(k,v){
  pause();const a=draft[k]??=[],i=a.findIndex(([t])=>t===at);
  if(i<0&&a.length>=128){message.textContent='Remove a change before adding another.';return}
  const e=k==='turns'?[at,v]:[at,v,Number(id('shapeLength').value)];
  a[i<0?a.length:i]=e;a.sort((x,y)=>x[0]-y[0]);rebuild()
 }
 function pause(){audio.pause();cancelAnimationFrame(frame);id('playSpeech').textContent='Play'}
 function tick(){
  if(closed||audio.paused)return;
  at=clamp(audio.currentTime*1000);
  if(at>=stop){pause();at=clamp(stop)}
  redraw();if(!audio.paused)frame=requestAnimationFrame(tick)
 }
 async function play(from,end){
  pause();stop=end;audio.currentTime=from/1000;
  try{await audio.play();if(!closed&&!audio.paused){id('playSpeech').textContent='Pause';tick()}}
  catch{if(!closed)message.textContent='Playback could not start. Try Play again.'}
 }
 attach(audio,pcm);audio.volume=Math.min(1,draft.gain??1);audio.onended=()=>{pause();at=max;redraw()};
 id('playSpeech').onclick=()=>audio.paused?play(at>=max-20?0:at,Infinity):pause();
 id('repeatSpeech').onclick=()=>{const left=Math.max(0,Math.min(at-500,max-1000));play(left,left+1000)};
 id('previewSpeechLine').onclick=()=>{
  const line=copy.captions.find(c=>c.start<=offset+at&&c.end>offset+at)||
   copy.captions.find(c=>c.start>=offset+at&&c.start<offset+max);
  if(!line){play(at,Math.min(max,at+3300));return}
  play(Math.max(0,line.start-offset-120),Math.min(max,line.end-offset+180));
 };
 id('nextFrame').onclick=()=>seek(at+50);id('backFrame').onclick=()=>seek(at-50);
 dropdown('firstTalker',choices.slice(0,-1),duo?d.speaker:'Left',v=>{draft.speaker=v;rebuild()});
 dropdown('mouthPower',mouthModes.map(v=>[v,v]),draft.lip||'Natural',v=>{draft.lip=v;rebuild()});
 dropdown('speechGate',[['Quiet','Quiet voice'],['Normal','Normal'],['Noisy','Background noise']],draft.gate||'Normal',v=>{draft.gate=v;rebuild()});
 dropdown('speechLag',[-160,-80,0,80,160].map(n=>[String(n),n?Math.abs(n)+' ms '+(n<0?'earlier':'later'):'With audio']),draft.lag||0,v=>{draft.lag=Number(v);rebuild()});
 dropdown('shapeLength',[80,150,250,500,1000,2000].map(n=>[String(n),n+' ms']),150,()=>{});
 const scope=id('speakerScope'),starting=id('startingSpeakerChoice');
 scope.value=draft.turns?.some(([position])=>position>0)?'point':'whole';
 scope.onchange=()=>{starting.hidden=scope.value==='whole'};
 scope.onchange();
 id('turnButtons').replaceChildren(...choices.map(([k,title])=>button(title,()=>{
  if(k!=='Off'&&!hasStage&&draft.layout!=='Definition'){
   draft.layout='Definition';draft.blocking??=defaults()
  }
  if(scope.value==='point'){put('turns',k);return}
  pause();
  if(k==='Off')draft.turns=[[0,'Off']];
  else{draft.speaker=k;delete draft.turns;id('firstTalker').value=k}
  message.textContent=title+' speaks throughout this scene.';
  rebuild();
 })));
 id('shapeButtons').replaceChildren(...lips.map(v=>button(v,()=>put('lipKeys',v))));
 id('clearSpeech').onclick=()=>{delete draft.lipKeys;delete draft.turns;rebuild()};
 message.textContent=[!eligible(original)?'Choose a presenter to add one, or select Offstage for narration.':'',project.motion==='still'?'Reduced motion is on. Mouth animation is disabled.':'',draft.gain===0?'Narration is muted.':''].filter(Boolean).join(' ');
 function finish(){
  if(closed)return;
  closed=true;pause();audio.onended=null;
  if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);
  audio.removeAttribute('src');audio.load();
  panel.oncancel=panel.onclose=null;
  for(const k of ['playSpeech','backFrame','nextFrame','repeatSpeech','previewSpeechLine','clearSpeech','discardSpeech','keepSpeech'])id(k).onclick=null;
  for(const k of ['firstTalker','mouthPower','speechGate','speechLag','shapeLength','speakerScope'])id(k).onchange=null;
  for(const k of ['turnButtons','shapeButtons','wordSeek','speechItems'])id(k).replaceChildren();
  slider.oninput=null;wave.onclick=null;
  cv.getContext('2d').clearRect(0,0,cv.width,cv.height);g.clearRect(0,0,wave.width,wave.height)
 }
 panel.oncancel=finish;panel.onclose=finish;
 id('discardSpeech').onclick=()=>{finish();panel.close()};
 id('keepSpeech').onclick=()=>{pause();save(draft,at);finish();panel.close()};
 rebuild();panel.showModal()
}
