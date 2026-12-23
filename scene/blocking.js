import {stageRoutes,orient} from './routes.js';
import {response,movingCamera,turnGesture} from './directing.js';
import {paintBackground,backgroundMark} from './backdrop.js';
import {campus} from "./cast.js";
import {drawAnimated,isAnimated,equipment,sceneRig} from "./animated.js";
import {classicActor} from './classicActor.js';
import {styledLegs} from './characterArt.js';
import {setThemes} from './styledSets.js';
import {travel,validTrip,stride} from './travel.js';
import {drawProp,drawImageProp,measureProp,itemPhase,propPosition,validProps,teachingPanel} from './props.js';
import {propMotion,viewBounds,travelOffsets} from './propMotion.js';
import {gestureAt,shape as entrancePose} from './movement.js';
import {actor,set,palette} from './cast.js';
import {visible,clamp} from './intervals.js';
import {shots,resolveCamera} from './camera.js';
export {shots};
export const marks=['Back left','Back center','Back right','Left','Center','Right','Front left','Front center','Front right'];
export const theatre=['Upstage right','Upstage center','Upstage left','Stage right','Center stage','Stage left','Downstage right','Downstage center','Downstage left'];
export const eligible=d=>['Workplace dialogue','Definition'].includes(d.layout);
export function defaults(){return {host:3,guest:5,desk:4,shot:'Wide',focus:'speaker',showDesk:true,showArt:true}}
export function validSet(s){
 if(s===undefined)return true;
 return !!s&&validProps(s.props)&&validTrip(s.hostTrip)&&validTrip(s.guestTrip)&&Object.keys(s).every(k=>['hostTrip','guestTrip','props','host','guest','desk','shot','focus','showDesk','showArt'].includes(k))&&[s.host,s.guest,s.desk].every(n=>Number.isInteger(n)&&n>=0&&n<=8)&&s.host!==s.guest&&shots.includes(s.shot)&&['speaker','guest','host'].includes(s.focus)&&typeof s.showDesk==='boolean'&&typeof s.showArt==='boolean';
}
export function geometry(h,s,background){
 if(background?.fullFrame)return {x:0,y:0,w:960,h,W:300*960/h,H:300};
 const portrait=h>1000,square=h>700,top=portrait?250:square?178:137;
 const w=!square&&s.showArt?654:880;
 const height=portrait?(s.showArt?790:1060):square?(s.showArt?438:617):266;
 return {x:40,y:top,w,h:height,W:background?300*w/height:Math.max(390,300*w/height),H:300};
}
export function positions(s,d,W,background){
 const duo=d.layout==='Workplace dialogue',both=duo&&s.host%3===s.guest%3;
 const pos=(k,i)=>{
  const n=s[k],row=Math.floor(n/3),col=n%3;
  const size=[.505,.618,.735][row]*Math.min(1,W/470);
  
  if(background){
    return {k,n,row,col,size,...backgroundMark(background,W,row,col),order:row*3+i};
  }
  if(d.place==='Campus classroom'){
    const x = W * [[.284,.5,.758],[.265,.5,.767],[.223,.5,.794]][row][col];
    return {k,n,row,col,size,x,y:[239,265,289][row],order:row*3+i};
  }
  const x=W*(.5+(col-1)*[.264,.299,.328][row]);
  return {k,n,row,col,size,x,y:[212,249,289][row],order:row*3+i};
 };
 const host=pos('host',0),guest=pos('guest',1),desk=pos('desk',2);
 if(both){
  const mid=clamp((host.x+guest.x)/2,122,W-122);
  host.x=mid-57;guest.x=mid+57;
 }
 return {host,guest,desk};
}
export function lens(s,d,p,W,t,ms,still){
 const duo=d.layout==='Workplace dialogue';
 const target=duo&&(s.focus==='guest'||(s.focus==='speaker'&&d.speaker==='Right'))?p.guest:p.host;
 const pair=['Two-shot','Push in','Pull back'].includes(s.shot)&&duo;
 const people=pair?[p.host,p.guest]:[target];
 const left=Math.min(...people.map(a=>a.x-106*a.size)),right=Math.max(...people.map(a=>a.x+106*a.size));
 const top=Math.min(...people.map(a=>a.y-357*a.size));
 const u=clamp(t/Math.max(1,ms),0,1),ease=u*u*(3-2*u);
 let z=s.shot==='Wide'?1:Math.min(W/Math.max(1,right-left),300/((s.shot==='Close-up'?184:264)*Math.max(...people.map(a=>a.size))));
 if(s.shot==='Close-up')z=300/(188*target.size);
 z=clamp(z,1,3.4);
 const blend=s.shot==='Push in'?(still?0:ease):s.shot==='Pull back'?(still?0:1-ease):1;
 const center=(left+right)/2;
 const x=clamp(center-W/(2*z),0,W-W/z),y=clamp(top-10/z,0,300-300/z);
 // Interpolate the crop bounds to keep the focus between the safe edges.
 const scale=1/(1-blend+blend/z);
 return {x:x*blend,y:y*blend,z:scale,solo:duo&&['Medium','Close-up'].includes(s.shot)?target.k:null};
}
function box(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function oval(c,x,y,w,h,color,rot=0){c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rot,0,Math.PI*2);c.fill()}
function shape(c,path,fill){const p=new Path2D(path);c.fillStyle=fill;c.fill(p);c.strokeStyle='#192b45';c.lineWidth=3;c.stroke(p)}
function backdrop(c,W,room,style){
 const theme=setThemes[style];
 const outside=['Garden','City park'].includes(room);
 if((room==='Office'&&!theme)||room==='Studio'){
  box(c,0,0,W,206,0,room==='Office'?'#d7e9e8':'#edd6cb');
  const gap=18,n=Math.max(2,Math.round(W/210)),w=(W-gap*(n+1))/n;
  for(let i=0;i<n;i++){
   const x=gap+i*(w+gap);
   box(c,x,15,w,151,5,'#fff8ed');box(c,x+6,21,w-12,137,1,'#a3d8ed');
   c.save();c.beginPath();c.rect(x+6,21,w-12,137);c.clip();
   if(i===n-1)oval(c,x+w*.67,54,21,21,'#ffe4a2');
   for(let j=0;j<8;j++){const h=22+((j*47+i*29)%53),xx=x+j*w/8;box(c,xx,158-h,w/8+1,h,0,j%2?'#72aabe':'#89bbcb');for(let k=0;k<h/15-1;k++)box(c,xx+4,163-h+k*14,5,5,0,'#c0e4ed')}
   c.restore();box(c,x+w*.48,20,5,140,0,'#fff8ed');box(c,x+5,72,w-10,5,0,'#fff8ed');
   box(c,x-2,161,w+4,6,2,'#a1b9bd');
   if(i%2===0){
    for(let y=15;y<=31;y+=5)box(c,x-3,y,w+6,4,1,'#5e8799');
   }
  }
  for(const x of [W*.24,W*.76]){
   box(c,x-1,0,2,24,0,'#244563');oval(c,x,35,10,8,'#ffeb99');
   shape(c,'M'+(x-21)+' 35q4-20 21-20t21 20Z','#33546d');
  }
 }else{
  c.save();c.scale(W/400,1);set(c,room,W/400,style);c.restore();
 }
 box(c,0,188,W,112,0,outside?'#a8d777':theme?.floor||'#eac7a1');
 if(outside)return;
 box(c,0,181,W,8,1,theme?.rail||'#a37158');box(c,0,189,W,3,0,theme?.floorLine||'#aa7b6544');
 c.strokeStyle=theme?.floorLine||'#ac735d44';c.lineWidth=1;
 for(let x=-W;x<2*W;x+=W/8){c.beginPath();c.moveTo(W/2+(x-W/2)*.55,192);c.lineTo(x,300);c.stroke()}
 for(const y of [207,233,268])box(c,0,y,W,1,0,theme?.floorLine||'#ac735d44');
}
function plant(c,x,y){
 c.save();c.translate(x,y);oval(c,1,0,24,5,'#1d32422b');
 for(let i=-2;i<=2;i++)oval(c,i*7,-40-Math.abs(i)*2,6,30-Math.abs(i)*3,i%2?'#238672':'#0f635c',i*.4);
 shape(c,'M-17-28H17L11 0H-11Z','#e48962');box(c,-19,-29,38,6,2,'#ffb780');c.restore()
}
function table(c,style){
 const theme=setThemes[style];
 if(theme){
  const {paper,wood,ink,frame,accent}=theme,comic=style==='expressive';
  box(c,-101,-106,12,105,comic?4:1,ink);box(c,89,-106,12,105,comic?4:1,ink);
  box(c,-102,-105,204,50,comic?8:2,wood);
  box(c,-111,-117,222,18,comic?8:2,ink);box(c,-107,-116,214,11,comic?5:1,paper);
  box(c,-49,-165,79,42,5,frame);box(c,-42,-159,65,29,3,theme.blue);
  box(c,-56,-126,94,5,2,ink);box(c,58,-144,21,26,5,paper);
  box(c,65,-138,8,4,2,accent);return;
 }
 shape(c,'M-100-106H-86L-91-2H-104Z','#5d4849');shape(c,'M86-106H100L104-2H91Z','#5d4849');
 shape(c,'M-98-102H98V-47H-98Z','#b76f49');box(c,-96,-92,192,6,0,'#935b44');
 shape(c,'M-106-119H106L114-109V-99H-114V-109Z','#ebaa6d');box(c,-110,-110,220,4,1,'#ffcc91');
 shape(c,'M-54-170H19L27-122H-47Z','#365872');box(c,-49,-124,99,6,3,'#182f4a');oval(c,-13,-146,5,5,'#b4ebe3');
 shape(c,'M64-145H87V-120H64Z','#fffcf2');oval(c,89,-134,6,7,'#fff');oval(c,89,-134,3,4,'#b8ced2')
}
function body(c,name,pose,t,energy,mirror,look,g,style){
 if(drawAnimated(c,name,pose,t,energy,g.direction,mirror,0,g))return;
 if(classicActor(c,name,pose,t,energy,g,{mirror,angled:g.duo||pose==='Point'||!!g.point,bob:g.walk?.bob}))return;
 c.save();c.scale(mirror?-1:1,1);c.translate(0,-151-(g.walk?.bob||0));
 if(g.walk)stride(c,g.walk,look?.pants||'#314462',style);else if(setThemes[style]){
  styledLegs(c,look,style==='expressive')
 }else{
 shape(c,'M-57 33H57L50 140H17L1 69L-11 140H-45Z',look?.pants||'#314462');
 shape(c,'M-45 132H-12L-1 140Q5 150-2 150H-48Z','#263348');
 shape(c,'M16 132H50L64 141Q70 150 62 150H14Z','#263348');
 box(c,-48,146,49,4,1,'#faf4e9');box(c,15,146,50,4,1,'#faf4e9');
 }
 if(setThemes[style]){
  actor(c,name,pose,t,energy,look,g,style);c.restore();return;
 }
 const [skin,,shirt]=palette(name,look);
 shape(c,'M-53 18Q-72 25-68 51Q-65 66-55 60L-46 44L-39 45L-42 21Z',skin);
 shape(c,'M-38-60Q-75-52-70 34L-46 37L-25-29Z',shirt);
 actor(c,name,pose,t,energy,look,g);c.restore()
}
export function stageFrame(card,d,h,local,t,still){
 const s=card.blocking,G=geometry(h,s,card.background),W=G.W,p=positions(s,d,W,card.background),duo=d.layout==='Workplace dialogue';
 const q={},finish={...s};
 for(const k of ['host','guest'])if(s[k+'Trip']&&!equipment(d[k]))finish[k]=s[k+'Trip'][0];
 const ends=positions(finish,d,W,card.background);
 for(const k of ['host','guest']){
   const trip=s[k+'Trip'];if(!trip||equipment(d[k]))continue;
   const other=k==='host'?'guest':'host';
   if(card[k+'Facing']&&isAnimated(d[k])){
     q[k]=ends[k];
     if(duo&&finish.host===finish.guest){
       // Leave conversational space without moving a seated partner.
       const side=p[k].x>p[other].x?1:-1;
       const both=s[other+'Trip']&&isAnimated(d[other])&&card[other+'Facing']&&!equipment(d[other]);
       const center=both?(ends.host.x+ends.guest.x)/2:p[other].x;
       const gap=Math.min(58,W*.118)*(both?1:2);
       q[k]={...q[k],x:clamp(center+side*gap,W*.12,W*.88)};
     }
   }else q[k]=positions({...s,[k]:trip[0]},d,W,card.background)[k];
 }
 stageRoutes(card,d,p,q,local,still,isAnimated,equipment);
 const shot=resolveCamera(card,local);
 const cam=movingCamera(shot,d,p,W,local,card,still,equipment)??lens(shot.s,d,p,W,t-shot.start,shot.length,still);
 return {G,W,p,duo,cam}
}
export function drawSet(c,card,d,h,local,t,energy,still,drawPicture,style){
 const s=card.blocking,{G,W,p,duo,cam}=stageFrame(card,d,h,local,t,still);
 c.save();c.beginPath();c.roundRect(G.x,G.y,G.w,G.h,card.background?.fullFrame?0:18);c.clip();
 c.translate(G.x,G.y);const scale=G.w/W;
 c.translate(0,(G.h-300*scale)/2);
 c.scale(scale*cam.z,scale*cam.z);c.translate(-cam.x,-cam.y);
 if(visible(card,'room',local)){
   if(card.background)paintBackground(c,card.background,W,300);
   else if(d.place==='Campus classroom')campus(c,W,300);
   else {backdrop(c,W,d.place,style);plant(c,29,205)}}
 const bounds=viewBounds(G,W,cam);
 const layers=[p.host];if(duo)layers.push(p.guest);if(s.showDesk)layers.push(p.desk);
 for(const layer of layers)layer.order=layer.y;
 for(const prop of s.props||[])if(!prop.panel||prop.panel==='Stage')layers.push(propPosition(prop,W,card.background));
 for(const obj of layers.sort((a,b)=>a.order-b.order)){
  const {k,x,y,size}=obj;if(!obj.prop&&cam.solo&&k!=='desk'&&k!==cam.solo)continue;if(!visible(card,k,local))continue;
  const art=obj.prop?.mediaId?measureProp(d.propImage?.(obj.prop.mediaId)):undefined;
  const offsets=obj.prop&&travelOffsets(bounds,x,y,(art?art.width/2:123)*size,(art?art.height:238)*size,12*size);
  const motion=obj.prop?propMotion(card,obj.prop,local,still,offsets):entrancePose(card,k,local,still);
  c.save();c.globalAlpha*=motion.alpha;c.translate(x+motion.x,y+motion.y);c.scale(size*motion.scale,size*motion.scale);
  if(!art&&!obj.prop?.lift){
   c.save();
   if(motion.shadow<1){c.globalAlpha*=motion.shadow;c.translate(0,-motion.y/(size*motion.scale))}
   oval(c,0,0,k==='desk'?132:77,10,'#13273935');c.restore()
  }
  if(art)drawImageProp(c,art);
  else if(obj.prop)drawProp(c,obj.prop,itemPhase(card,obj.prop,local,still),style);else if(k==='desk')table(c,style);
  else{
   const speaks=!duo||(d.speaker==='Left')===(k==='host'),other=k==='host'?p.guest:p.host;
   const gesture=gestureAt(card,k,local,still);
   const action=card[k+'Gesture'];
   const react=duo&&!speaks&&!['Cover face','Nod','Shoulder check'].includes(action)?response(card,k,local,still):undefined;
   if(react&&!isAnimated(d[k])){gesture.tilt=(gesture.tilt||0)+react.nod*.07+react.tilt*.017;gesture.drop=(gesture.drop||0)+react.nod*5}
   let mirror=obj.walk?.sideways?obj.walk.reverse:duo?x>other.x:x>W/2;
   if(isAnimated(d[k])&&!equipment(d[k])&&s[k+'Trip'])mirror=s[k+'Trip'][0]%3<s[k]%3;
   if(gesture.point){
    const visiblePanels=(s.props||[]).filter(prop=>teachingPanel(prop.kind)&&visible(card,prop.id,local));
    const target=visiblePanels.find(prop=>prop.id===card[k+'Point'])||visiblePanels[0];
    if(target)mirror=(target.panel==='Left'?.22:target.panel==='Right'?.78:target.x/100)*W<x;
   }
   const heading=obj.heading;
   if(heading)mirror=heading.mirror;
   const rig=sceneRig(card,k);
   const amount=duo&&card.interaction&&card.turns?.length&&!still&&(!obj.walk||heading)?
     turnGesture(card,k,local):(card.background?.fullFrame||heading)&&!still&&(!obj.walk||heading)?
       clamp(Math.min(local,(card.ms||2200)-local)/620,0,1):undefined;
   const acting=heading?orient(heading,rig,react,speaks,amount,action):{};
   body(c,d[k],speaks?d.pose:'Listen',t,speaks?energy:0,mirror,card[k+'Look'],{walk:obj.walk,...gesture,duo,headResponse:react,amount,form:d.form,direction:(react||heading)&&(!action||action==='Default')?'At rest':action,routed:!!heading,rig,voiced:speaks&&!still,gaze:duo&&!gesture.point?Math.tanh((other.x-x)/80)*(mirror?-1:1)*(speaks?.51:.82)*(react?.gaze??1):0,...acting},style);
  }
  c.restore()
 }
 c.restore();
 for(const prop of s.props||[]){
  if(!prop.panel||prop.panel==='Stage'||!visible(card,prop.id,local))continue;
  const width=Math.min(G.w*.48,G.h*1.42),height=Math.min(G.h-12,width*.70);
  const x=G.x+(prop.panel==='Left'?10:G.w-width-10),y=G.y+(G.h-height)/2;
  const edges={left:G.x,right:G.x+G.w,top:G.y,bottom:G.y+G.h};
  const motion=propMotion(card,prop,local,still,travelOffsets(edges,x+width/2,y+height/2,width/2,height/2,height/2));
  c.save();c.globalAlpha*=motion.alpha;
  c.beginPath();c.roundRect(G.x,G.y,G.w,G.h,card.background?.fullFrame?0:18);c.clip();
  c.translate(x+width/2+motion.x,y+height/2+motion.y);c.scale(motion.scale,motion.scale);
  box(c,-width/2,-height/2,width,height,10,'#17354a');box(c,5-width/2,5-height/2,width-10,height-10,7,'#fffdf4');
  c.beginPath();c.roundRect(6-width/2,6-height/2,width-12,height-12,6);c.clip();
  c.scale((width-12)/172,(height-12)/145);c.translate(0,142.5);
  drawProp(c,prop,itemPhase(card,prop,local,still),style);c.restore()
 }
 if(!card.background?.fullFrame&&s.showArt&&visible(card,'art',local)){
  const below=h>700,x=below?480:817,y=below?(G.y+G.h+h-177)/2:G.y+G.h/2,w=below?(h>1000?390:180):205;
  box(c,x-w/2,y-w*.425,w,w*.85,18,'#c2ebdf');drawPicture(x,y,w*.84,w*.72)
 }
}
