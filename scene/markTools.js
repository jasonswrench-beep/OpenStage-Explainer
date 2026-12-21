import {directions,insertMark,normalized,paintMark,shades,styles,types,validMarks} from './marks.js';
import {rangeFor,clamp} from './intervals.js';
const id=x=>document.getElementById(x);
export function tools(api,get,showTime){
 let selected='',previous=null,drag=null;
 const board=id('board'),select=id('markChoice'),say=t=>id('markStatus').textContent=t;
 const active=()=>get()?.marksOnStage?.find(x=>x.id===selected);
 function refresh(){
  const c=get(),items=c?.marksOnStage||[];
  if(c!==previous){previous=c;drag=null;selected=items[0]?.id||'';say('Choose a cue. It appears at the playhead.')}
  if(!active())selected=items[0]?.id||'';
  const m=active(),enabled=!!m&&!id('paneNotes').hidden;
  board.classList.toggle('placing',enabled);
  board.tabIndex=enabled?0:-1;
  board.setAttribute('aria-label',enabled?'Place '+m.kind+' with arrow keys. Hold Shift for larger steps.':'Preview of your lesson');
  id('markEdit').hidden=!m;select.replaceChildren();
  if(!m)return;
  for(const item of items)select.add(new Option(item.kind+(item.text?' · '+item.text:''),item.id));
  select.value=m.id;
  id('markWords').hidden=!['Callout','Step'].includes(m.kind);id('angleField').hidden=m.kind!=='Arrow';
  for(const key of ['text','shade','style','direction','size','x','y'])id('mark'+key[0].toUpperCase()+key.slice(1)).value=String(m[key]);
  id('markPercent').textContent=m.size+'%';
  id('cueFront').disabled=items.at(-1)===m;
 }
 function jump(){
  const m=active();if(!m)return;
  const [a,b]=rangeFor(get(),m.id);api.seek(a+Math.min(340,(b-a)*.5))
 }
 function change(patch){
  const c=get(),item=active();if(!item||!c)return;
  const next={...item,...patch};
  if(!validMarks({marksOnStage:[next]})){refresh();return}
  api.edit(()=>Object.assign(item,patch))
 }
 function add(kind){
  const c=get();if(!c)return;
  if((c.marksOnStage?.length||0)>=6){say('This scene has six cues. Remove one to add another.');return}
  const at=api.local();
  api.edit(x=>{selected=insertMark(x,kind,at).id});
  say('Click or drag on the stage to place the cue. Use Timing to change when it appears.');
  if(kind==='Callout'||kind==='Step'){id('markText').focus();id('markText').select?.()}
 }
 for(const kind of types){
  const b=document.createElement('button'),cv=document.createElement('canvas');cv.width=160;cv.height=96;cv.setAttribute('aria-hidden','true');
  const g=cv.getContext('2d'),m=insertMark({},kind,0);
  m.y=kind==='Callout'?77:50;m.x=kind==='Arrow'?82:50;
  g.scale(1/6,1/6);g.translate(m.x*9.6,m.y*5.76);g.scale(3,3);g.translate(-m.x*9.6,-m.y*5.76);
  paintMark(g,m,576);b.append(cv,kind);b.onclick=()=>add(kind);
  b.setAttribute('aria-label','Add '+kind);id('markGallery').append(b)
 }
 for(const [n,choices] of [['Shade',Object.keys(shades)],['Direction',directions],['Style',styles]]){
  const s=id('mark'+n);for(const x of choices)s.add(new Option(x,x));
  s.onchange=()=>change({[n.toLowerCase()]:s.value})
 }
 select.onchange=()=>{selected=select.value;refresh();jump()};
 id('markText').onchange=e=>change({text:e.target.value.trim()});
 for(const key of ['X','Y','Size'])id('mark'+key).onchange=e=>change({[key.toLowerCase()]:e.target.valueAsNumber});
 id('markSize').oninput=e=>{id('markPercent').textContent=e.target.value+'%'};
 id('cueFront').onclick=()=>api.edit(c=>{
  const i=c.marksOnStage.indexOf(active());if(i>=0)c.marksOnStage.push(...c.marksOnStage.splice(i,1))
 });
 id('cueDelete').onclick=()=>api.edit(c=>{
  c.marksOnStage=c.marksOnStage.filter(x=>x.id!==selected);
  if(c.intervals)delete c.intervals[selected];selected=''
 });
 id('cueTime').onclick=()=>showTime(selected);
 id('cueJump').onclick=jump;
 const ready=()=>!id('paneNotes').hidden&&active()&&!id('side').inert;
 board.addEventListener('keydown',e=>{
  if(!ready())return;
  const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[e.key];
  if(!d)return;e.preventDefault();const m=active(),delta=e.shiftKey?5:1;
  change({x:clamp(m.x+d[0]*delta,0,100),y:clamp(m.y+d[1]*delta,0,100)})
 });
 board.addEventListener('pointerdown',e=>{
  if(!ready()||e.button!==0||drag)return;
  const pos=normalized(board,e.clientX,e.clientY);if(!pos)return;
  api.pause();board.setPointerCapture(e.pointerId);drag={pointer:e.pointerId,card:get(),pos};
  const [a,b]=rangeFor(get(),selected);
  if(api.local()<a||api.local()>=b)jump();
  api.preview(active(),pos)
 });
 board.addEventListener('pointermove',e=>{
  if(drag?.pointer!==e.pointerId||drag.card!==get())return;
  const pos=normalized(board,e.clientX,e.clientY);if(!pos)return;
  drag.pos=pos;api.preview(active(),pos)
 });
 board.addEventListener('pointerup',e=>{
  if(drag?.pointer!==e.pointerId)return;
  const {pos,card}=drag;drag=null;
  if(get()===card&&ready())change({x:pos[0],y:pos[1]})
 });
 board.addEventListener('lostpointercapture',()=>{if(drag){drag=null;api.repaint()}});
 return {refresh,add}
}
