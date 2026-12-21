import {actor,set} from './cast.js';
import {eligible} from './blocking.js';
import {design} from './design.js';
import {characterStyles,characterStyle} from './characterStyles.js';

export function styleMedallion(context,style){
 context.save();
 context.scale(.375,100/276);
 set(context,'Training room',1,style);
 context.restore();
 context.save();
 context.translate(77,89);context.scale(.43,.43);
 actor(context,'Leila','Explain',0,.38,undefined,{form:'Wide'},style);
 context.restore()
}

const element=id=>document.getElementById(id);
function sample(ctx,style,ms){
 const {width,height}=ctx.canvas;
 ctx.setTransform(width/400,0,0,height/276,0,0);
 set(ctx,'Training room',1,style);
 const presenting=ms<2100;
 for(const [index,person] of ['Leila','Oscar'].entries()){
  const speaks=presenting===(index===0);
  ctx.save();ctx.translate(index?315:93,242);ctx.scale(index?-.85:.85,.85);
  actor(ctx,person,speaks?'Explain':'Listen',ms,speaks?.2+.62*Math.abs(Math.sin(ms/95)):0,
   undefined,{form:Math.floor(ms/190)%3===1?'Round':'Wide'},style);
  ctx.restore()
 }
}

export function stylePicker(api){
 const dialog=element('characterStyleDialog'),apply=element('applyCharacterStyle'),replay=element('playCharacterStyle'), select=element('characterStyleChoice');
 const before=element('characterBefore'),after=element('characterAfter');
 const beforeContext=before.getContext('2d'),afterContext=after.getContext('2d');
 let originals,chosen,start,end,reduced,moving=0,currentPaint,chosenPaint,useScene;
 for(const style of characterStyles)select.add(new Option(style.name,style.id));
 function stop(){
  cancelAnimationFrame(moving);moving=0;replay.textContent='Play motion preview';
 }
 function paint(local){
  if(useScene){
   currentPaint(beforeContext,local,true);
   chosenPaint(afterContext,local,true);
  }else{
   sample(beforeContext,originals,reduced?0:local);
   sample(afterContext,chosen,reduced?0:local)
  }
 }
 function change(next){
  stop();chosen=next;
  const style=characterStyle(chosen);
  select.value=chosen;element('characterAfterLabel').textContent=style.name;
  apply.disabled=chosen===originals;
  if(useScene)chosenPaint=api.stylePainter(chosen);
  paint(start)
 }
 select.onchange=()=>change(select.value);
 element('closeCharacterStyle').onclick=()=>dialog.close();
 dialog.addEventListener('close',stop);
 replay.onclick=()=>{
  if(moving){stop();paint(start);return}
  const since=performance.now();
  replay.textContent='Stop preview';
  function step(now){
   const local=start+now-since;
   if(!dialog.open||local>=end){stop();paint(start);return}
   paint(local);moving=requestAnimationFrame(step)
  }
  moving=requestAnimationFrame(step)
 };
 apply.onclick=()=>{
  if(api.applyStyle(chosen)){dialog.close();element('browseCharacterStyles').focus()}
 };
 return (id,card,index)=>{
  api.pause();
  originals=characterStyle(api.project().characterStyle).id;
  element('characterBeforeLabel').textContent=characterStyle(originals).name;
  useScene=eligible(design(card,index));
  const project=api.project(),aspect=project.aspect;
  const w=useScene&&aspect==='tall'?216:480,h=useScene&&aspect==='tall'?384:useScene&&aspect==='square'?480:270;
  before.width=after.width=w;before.height=after.height=h;
  const duration=(card.ms||2200)+(card.hold||0);
  start=useScene?Math.min(api.local(),Math.max(0,duration-750)):0;
  end=useScene?Math.min(duration-1,start+4400):4400;
  reduced=matchMedia('(prefers-reduced-motion: reduce)').matches||project.motion==='still';
  replay.hidden=reduced||end-start<150;
  element('characterStyleNote').textContent=useScene?'Preview of this scene. Applying a style updates the cast, sets, and props across the lesson.':
   'Preview with a sample cast. Applying a style updates the lesson’s scenes with characters.';
  if(useScene)currentPaint=api.stylePainter(originals);
  change(id);
  dialog.showModal();
  select.focus()
 }
}
