import {backgroundMark} from './backdrop.js';
import {resolveCamera} from './camera.js';
import {defaults,eligible,stageFrame,marks,theatre} from './blocking.js';
import {design} from './design.js';
import {turnAt} from './speech.js';
import {visible} from './intervals.js';
import {normalized} from './marks.js';
export function reposition(s,k,n){
 const other=k==='host'?'guest':'host';
 if(k!=='desk'&&s[other]===n)s[other]=s[k];
 if(k==='desk')s.showDesk=true;
 s[k]=n
}
export function snapPoints(G,cam,background){
 const scale=G.w/G.W;
 return marks.map((name,n)=>{
  const row=Math.floor(n/3),col=n%3;
  const {x,y}=background ? backgroundMark(background,G.W,row,col) : {x:G.W*(.5+(col-1)*[.264,.299,.328][row]),y:[212,249,289][row]};
  return {n,x:G.x+(x-cam.x)*scale*cam.z,y:G.y+(G.h-300*scale)/2+(y-cam.y)*scale*cam.z}
 })
}
export function nearest(points,x,y){
 return points.reduce((prev,p)=>Math.hypot(p.x-x,p.y-y)<Math.hypot(prev.x-x,prev.y-y)?p:prev).n
}
export function directStage(api,get,activate){
 const cv=document.getElementById('board'),ctx=cv.getContext('2d');
 let drag=null;
 function point(e){
  const pt=normalized(cv,e.clientX,e.clientY);
  return pt&&{x:pt[0]*9.6,y:pt[1]*9.6*cv.height/cv.width}
 }
 function hint(text){document.getElementById('actionNote').textContent=text}
 function draw(){
  api.repaint();
  if(!drag)return;
  const {points,n,origin,labels}=drag,p=points[n];
  ctx.save();ctx.setTransform(cv.width/960,0,0,cv.width/960,0,0);
  ctx.beginPath();ctx.moveTo(origin.x,origin.y);ctx.lineTo(p.x,p.y);ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#005748';ctx.stroke();
  for(const q of points){
   ctx.beginPath();ctx.arc(q.x,q.y,q.n===n?10:6,0,2*Math.PI);ctx.fillStyle=q.n===n?'#ffb234':'#006451';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke()
  }
  ctx.fillStyle='#102f43';ctx.font='bold 15px Segoe UI, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const w=ctx.measureText(labels[n]).width+24;
  ctx.beginPath();ctx.roundRect(p.x-w/2,p.y-43,w,26,7);ctx.fill();ctx.fillStyle='white';ctx.fillText(labels[n],p.x,p.y-30);ctx.restore()
 }
 cv.addEventListener('pointerdown',e=>{
  const {c,i,active,theatrical}=get();
  if(!active||drag||e.button!==0||!c)return;
  const d=design(c,i);if(!eligible(d))return;
  const spot=point(e);if(!spot)return;
  const local=api.local(),h=960*cv.height/cv.width,s=c.blocking||defaults();
  if(!c.blocking||resolveCamera(c,local).s.shot!=='Wide'){hint('Use the Wide camera to drag a character, or position them with the grid.');return}
  const role=turnAt(c,d,local);if(role!=='Off')d.speaker=role;
  const {G,cam,p,duo}=stageFrame(c,d,h,local,local,api.project().motion==='still'||local<1);
  const scale=G.w/G.W,points=snapPoints(G,cam,c.background);
  const x=(spot.x-G.x)/scale,y=(spot.y-G.y-(G.h-300*scale)/2)/scale;
  const hit=(duo?[p.host,p.guest]:[p.host]).sort((a,b)=>b.y-a.y).find(o=>visible(c,o.k,local)&&Math.abs(x-o.x)<=85*o.size&&y>=o.y-350*o.size&&y<=o.y+5);
  if(!hit)return;
  api.pause();e.preventDefault();cv.setPointerCapture(e.pointerId);
  drag={c,points,n:hit.n,origin:points[hit.n],labels:theatrical?theatre:marks,role:hit.k,ptr:e.pointerId,spot,moved:false};
  draw()
 });
 cv.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.ptr||get().c!==drag.c)return;
  const pt=point(e);if(!pt)return;
  const {origin,spot,points}=drag;
  if(!drag.moved&&Math.hypot(pt.x-spot.x,pt.y-spot.y)<5)return;
  drag.moved=true;
  drag.n=nearest(points,origin.x+pt.x-spot.x,origin.y+pt.y-spot.y);draw()
 });
 cv.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.ptr)return;
  const {role,n,c,labels,moved}=drag;drag=null;
  if(c!==get().c||!get().active||!point(e)){api.repaint();return}
  activate(role);
  if(moved&&n!==c.blocking[role])api.edit(card=>reposition(card.blocking,role,n));
  api.repaint();hint(moved?'Starting position · '+labels[n]:'Character selected. Open Animate to choose a destination.')
 });
 cv.addEventListener('lostpointercapture',()=>{if(drag){drag=null;api.repaint()}})
}
