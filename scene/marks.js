import {splitFacing} from './routes.js';
import {splitResponse} from './directing.js';
import {splitTravel} from './travel.js';
import {splitCamera} from './camera.js';
import {splitMotion} from './motionClips.js';
import {clamp,rangeFor,span,visible} from './intervals.js';
export const types=['Arrow','Ring','Highlight','Callout','Step','Check','Underline','Spotlight'];
export const shades={Teal:'#00685e',Berry:'#a12254',Indigo:'#354bac',Amber:'#9a5000',Ink:'#142d46'};
export const styles=['Draw','Fade','Pulse','Still'];
export const directions=['Right','Down right','Down','Down left','Left','Up left','Up','Up right'];
export function validMarks(c){
 return c.marksOnStage===undefined||Array.isArray(c.marksOnStage)&&c.marksOnStage.length<=6&&
 new Set(c.marksOnStage.map(m=>m?.id)).size===c.marksOnStage.length&&c.marksOnStage.every(m=>m&&typeof m.id==="string"&&typeof m.shade==="string"&&/^note[0-5]$/.test(m.id)&&
 types.includes(m.kind)&&styles.includes(m.style)&&Object.hasOwn(shades,m.shade)&&directions.includes(m.direction)&&
 [m.x,m.y].every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&Number.isInteger(m.size)&&m.size>=50&&m.size<=200&&
 typeof m.text==='string'&&m.text.length<=54);
}
export function insertMark(c,kind,ms){
 const a=c.marksOnStage??=[];
 if(!types.includes(kind)||a.length>=6)return null;
 const id=Array.from({length:6},(_,i)=>'note'+i).find(key=>!a.some(m=>m.id===key));
 const m={id,kind,x:50,y:38+(a.length%3)*9,size:100,shade:'Teal',direction:'Right',text:kind==='Step'?String(a.length+1):kind==='Callout'?'Key idea':'',style:kind==='Spotlight'?'Fade':'Draw'};
 const start=clamp(Math.round(ms),0,Math.max(0,span(c)-400));
 (c.intervals??={})[id]=[start,null];a.push(m);return m
}
export function normalized(canvas,x,y){
 const rect=canvas.getBoundingClientRect(),ratio=Math.min(rect.width/canvas.width,rect.height/canvas.height);
 const w=canvas.width*ratio,h=canvas.height*ratio;
 if(!w||!h)return null;
 const left=rect.left+(rect.width-w)/2,top=rect.top+(rect.height-h)/2;
 if(x<left||y<top||x>left+w||y>top+h)return null;
 return [Math.round((x-left)/w*1000)/10,Math.round((y-top)/h*1000)/10];
}
function path(ctx,p,color,w,outline=true){
 ctx.lineJoin='round';ctx.lineCap='round';
 if(outline){ctx.strokeStyle='#fffdf6';ctx.lineWidth=w+5;ctx.stroke(p)}
 ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke(p);
}
function pill(ctx,x,y,w,h,r,fill,outline){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
 if(outline){ctx.lineWidth=3;ctx.strokeStyle=outline;ctx.stroke()}
}
function type(ctx,s,x,y,w,size){
 ctx.font='700 '+size+'px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';ctx.fillText(s,x,y,w)
}
export function paintMark(ctx,m,h,f=1,pulse=1){
 const col=shades[m.shade],x=m.x*9.6,y=h*m.y/100,k=m.size/100*pulse;
 ctx.save();ctx.translate(x,y);ctx.scale(k,k);
 if(m.kind==='Arrow'){
  ctx.rotate(directions.indexOf(m.direction)*Math.PI/4);
  const end=-106+106*f;
  const p=new Path2D();p.moveTo(-106,0);p.lineTo(end-8,0);p.moveTo(end-27,-19);p.lineTo(end,0);p.lineTo(end-27,19);path(ctx,p,col,10);
 }else if(m.kind==='Ring'||m.kind==='Spotlight'){
  if(m.kind==='Spotlight'){
   ctx.beginPath();ctx.rect(-x/k,-y/k,960/k,h/k);ctx.ellipse(0,0,90,68,0,0,2*Math.PI);ctx.fillStyle='#081f38a6';ctx.fill('evenodd')
  }
  const p=new Path2D();p.ellipse(0,0,90,68,0,-Math.PI/2,2*Math.PI*f-Math.PI/2);path(ctx,p,col,6)
 }else if(m.kind==='Highlight'){
  pill(ctx,-106,-22,212*f,44,7,'#ffda4188',col)
 }else if(m.kind==='Check'){
  const p=new Path2D();p.moveTo(-32,-2);p.lineTo(-9,23);p.lineTo(37,-33);ctx.setLineDash([115*f,150]);path(ctx,p,col,12)
 }else if(m.kind==='Underline'){
  const p=new Path2D();p.moveTo(-100,0);p.quadraticCurveTo(-100+100*f,-9*f,-100+200*f,-3*f);path(ctx,p,col,7)
 }else if(m.kind==='Step'){
  ctx.beginPath();ctx.arc(0,0,27,0,Math.PI*2);ctx.fillStyle=col;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle='white';ctx.stroke();type(ctx,m.text||'1',0,1,42,27)
 }else{
  const text=m.text.trim()||'Key idea';
  const lines=[''];
  for(const word of text.split(/\s+/)){
   if(lines.at(-1)&&lines.at(-1).length+1+word.length>25&&lines.length<3)lines.push('');
   lines[lines.length-1]+=(lines.at(-1)?' ':'')+word
  }
  ctx.font='700 23px "Segoe UI",sans-serif';
  const w=Math.min(330,Math.max(102,...lines.map(s=>ctx.measureText(s).width+36))),height=30*lines.length+18;
  const dx=clamp(0,(10-x)/k+w/2,(950-x)/k-w/2);
  const above=y>(height+35)*k,dy=above?-height-25:25;
  const p=new Path2D();p.moveTo(0,0);p.lineTo(dx,above?-29:29);path(ctx,p,col,6);
  pill(ctx,dx-w/2,dy,w,height,13,col,'#fffdf6');
  lines.forEach((s,i)=>type(ctx,s,dx,dy+24+30*i,w-26,23))
 }
 ctx.restore()
}
export function paintMarks(ctx,c,h,t,still){
 for(const m of c.marksOnStage||[]){
  if(!visible(c,m.id,t))continue;
  const [start,end]=rangeFor(c,m.id),age=Math.max(0,t-start),speed=Math.min(320,(end-start)*.35);
  const f=still||m.style==='Still'?1:clamp(age/speed,0,1);
  ctx.save();ctx.globalAlpha*=f;
  paintMark(ctx,m,h,m.style==='Draw'?1-(1-f)**3:1,still||m.style!=='Pulse'?1:1+.055*Math.sin(age/140));
  ctx.restore()
 }
}

import {splitProps} from './props.js';
export function splitMarks(source,part,cut,second){
 splitTravel(source,part,cut,second);
 splitFacing(source,part,cut,second);
 splitCamera(source,part,cut,second);
 splitResponse(source,part,cut,second);
 splitProps(source,part,cut,second);
 splitMotion(source,part,cut,second);
 const start=second?cut:0,end=second?span(source):cut;
 delete part.marksOnStage;
 for(const mark of source.marksOnStage||[]){
  const [a,b]=rangeFor(source,mark.id);
  if(a>=end||b<=start)continue;
  (part.marksOnStage??=[]).push({...mark});
  (part.intervals??={})[mark.id]=[Math.max(0,a-start),b>=end?null:b-start];
 }
 if(source.overlay){
  const [a,b]=rangeFor(source,'overlay');
  if(a<end&&b>start){part.overlay={...source.overlay};(part.intervals??={}).overlay=[Math.max(0,a-start),b>=end?null:b-start]}
  else delete part.overlay
 }
}
