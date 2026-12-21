import {envelope} from './speech.js';
import {clamp} from './intervals.js';
export function quietGap(pcm,at,lo,hi){
 const env=envelope(pcm),center=Math.round(at/441);
 let best=Infinity,pick=at;
 for(let j=Math.max(0,center-55,Math.ceil(lo/441));j<=Math.min(env.length-1,center+55,Math.floor(hi/441));j++){
  let score=0;for(let k=-4;k<=4;k++)score+=env[j+k]||0;
  score=score/9+.006*Math.abs(j-center)/55;
  if(score<best){best=score;pick=j*441}
 }
 return clamp(pick,lo,hi)
}
export function cutEditor(pcm,positions,audio,list){
 const id=k=>document.getElementById(k),cv=id('cutTrace'),ctx=cv.getContext('2d'),w=cv.width,h=cv.height;
 const label=id('cutHint'),choose=id('cutPick'),rate=44100,pad=4410;
 const envelopeData=envelope(pcm),n=positions.length-1;
 const peaks=Array.from({length:w},(_,x)=>{
  let m=0;
  for(let i=Math.floor(x*envelopeData.length/w);i<(x+1)*envelopeData.length/w;i++)m=Math.max(m,envelopeData[i]||0);
  return Math.min(h*.42,1+Math.sqrt(m)*h*.8)
 });
 let active=1,drag=false;
 const at=x=>x/pcm.length*w;
 const bounds=()=>[positions[active-1]+pad,positions[active+1]-pad];
 function paint(){
  ctx.fillStyle='#e6efef';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#c1e7db';ctx.fillRect(at(positions[active]),0,at(positions[active+1]-positions[active]),h);
  ctx.fillStyle='#236573';
  peaks.forEach((p,i)=>ctx.fillRect(i,h/2-p,1,2*p));
  for(let i=1;i<n;i++){
   const x=at(positions[i]);ctx.fillStyle=i===active?'#aa4017':'#485480';
   ctx.fillRect(x-1,0,3,h);ctx.fillRect(x-6,0,12,13)
  }
  ctx.fillStyle='#192942';ctx.fillRect(at(audio.currentTime*rate),0,2,h);
  label.textContent='Scene '+(active+1)+' starts at '+(positions[active]/rate).toFixed(3)+' s'
 }
 choose.replaceChildren();
 for(let i=1;i<n;i++){
  choose.add(new Option('Scene '+(i+1),String(i)));
  const field=list.children[i].children[1];
  field.onfocus=()=>{active=i;choose.value=String(i);paint()};
  field.onchange=()=>{
   active=i;choose.value=String(i);
   set(Number.isFinite(field.valueAsNumber)?Math.round(field.valueAsNumber*rate):positions[i])
  };
  list.children[i].children[3].onclick=()=>{active=i;choose.value=String(i);set(Math.round(audio.currentTime*rate))};
 }
 choose.value='1';choose.onchange=()=>{active=Number(choose.value);paint()};
 const history=[];
 function set(sample,record=true){
  const [lo,hi]=bounds(),safe=clamp(sample,lo,hi);
  if(record&&positions[active]!==safe){history.push([active,positions[active]]);if(history.length>90)history.shift()}
  positions[active]=safe;
  list.children[active].children[1].value=(safe/rate).toFixed(3);
  id('cutUndo').disabled=!history.length;paint()
 }
 id('cutUndo').disabled=true;
 id('cutUndo').onclick=()=>{if(history.length){const [i,p]=history.pop();active=i;choose.value=String(i);set(p,false)}};
 id('cutPause').onclick=()=>set(quietGap(pcm,positions[active],...bounds()));
 id('cutMinus').onclick=()=>set(positions[active]-2205);
 id('cutPlus').onclick=()=>set(positions[active]+2205);
 const sample=e=>{const r=cv.getBoundingClientRect();return Math.round((e.clientX-r.left)*pcm.length/r.width)};
 let original=0;
 cv.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  const s=sample(e);let best=Infinity;
  for(let i=1;i<n;i++)if(Math.abs(positions[i]-s)<best){active=i;best=Math.abs(positions[i]-s)}
  choose.value=String(active);original=positions[active];paint();
  if(best/pcm.length*cv.getBoundingClientRect().width>15){audio.currentTime=clamp(s/rate,0,pcm.length/rate);return}
  audio.pause();drag=true;cv.setPointerCapture(e.pointerId)
 };
 cv.onpointermove=e=>{if(drag)set(sample(e),false)};
 cv.onpointerup=e=>{if(drag){drag=false;positions[active]=original;set(sample(e))}};
 cv.onlostpointercapture=()=>{if(drag){drag=false;set(original,false)}};
 audio.ontimeupdate=paint;paint()
}
export function releaseCuts(){
 const cv=document.getElementById('cutTrace');
 cv.onpointerdown=cv.onpointermove=cv.onpointerup=cv.onlostpointercapture=null;
 for(const k of ['cutMinus','cutPlus','cutUndo','cutPause'])document.getElementById(k).onclick=null;
 document.getElementById('cutPick').onchange=null;
 cv.getContext('2d').clearRect(0,0,cv.width,cv.height)
}
