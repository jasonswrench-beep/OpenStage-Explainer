import {propRange} from './backdrop.js';
import {setThemes} from './styledSets.js';
import {span,rangeFor,clamp} from './intervals.js';
import {exitOf,validPropMotion,motionRange} from './propMotion.js';
export {reveals,propMotion} from './propMotion.js';
export const props=['Whiteboard','Bar chart','Line chart','Checklist','Notice board','Signpost','Lectern','Microphone stand','Floor lamp','Planter','Bookshelf','Bench','Armchair','Side table','Clock stand','Globe','Safety cone','Waste bin','Process board','Comparison board','Demo workbench','Observation tray','Team table','Notebook'];
export const colors={Ocean:'#246784',Pine:'#126658',Clay:'#bc553b',Berry:'#973e63',Slate:'#394865',Ochre:'#b56c10'};
export const editableChart=k=>k==='Bar chart'||k==='Line chart';
export const teachingPanel=k=>['Whiteboard','Bar chart','Line chart','Checklist','Notice board','Process board','Comparison board'].includes(k);
export const headingProp=k=>teachingPanel(k)||['Signpost','Lectern','Demo workbench','Observation tray','Team table','Notebook'].includes(k);
export const itemCount=k=>editableChart(k)?4:k==='Comparison board'?2:['Checklist','Process board'].includes(k)?3:0;
export const defaultValues=[18,42,31,58];
export const defaultLabels=['A','B','C','D'];
export function validContent(p){
 return (p.panel===undefined||['Left','Right','Stage'].includes(p.panel)&&teachingPanel(p.kind))&&
 (p.values===undefined||editableChart(p.kind)&&Array.isArray(p.values)&&p.values.length===4&&p.values.every(n=>Number.isInteger(n)&&n>=0&&n<=9999))&&
 (p.labels===undefined||Array.isArray(p.labels)&&p.labels.length===(itemCount(p.kind)||4)&&p.labels.every(s=>typeof s==='string'&&s.length<=(editableChart(p.kind)||!itemCount(p.kind)?6:18)))&&
 (p.revealItems===undefined||typeof p.revealItems==='boolean')
}
const propKeys=['id','kind','x','z','size','text','color','reveal','front','values','labels','revealItems','panel',
 'behind','exit','travelMs','trim','lift','mediaId'];
export function validProps(a){
 return a===undefined||Array.isArray(a)&&a.length<=6&&new Set(a.map(x=>x?.id)).size===a.length&&a.every(p=>
  p&&validContent(p)&&validPropMotion(p)&&typeof p.id==='string'&&/^prop[0-5]$/.test(p.id)&&
  (p.kind==='Image'?typeof p.mediaId==='string'&&/^[a-f0-9]{16}$/.test(p.mediaId):props.includes(p.kind)&&p.mediaId===undefined)&&
  Number.isFinite(p.x)&&p.x>=0&&p.x<=100&&Number.isFinite(p.z)&&p.z>=0&&p.z<=100&&
  Number.isInteger(p.size)&&p.size>=(p.kind==='Image'?10:50)&&p.size<=(p.kind==='Image'?250:145)&&typeof p.text==='string'&&p.text.length<=48&&
  typeof p.color==='string'&&Object.hasOwn(colors,p.color)&&Object.keys(p).every(k=>propKeys.includes(k)))
}
export function addProp(s,kind,media){
 const items=s.props??=[];
 if(items.length>=6||!(kind==='Image'?media?.id:props.includes(kind)))return;
 const id=Array.from({length:6},(_,i)=>'prop'+i).find(k=>!items.some(x=>x.id===k));
 const used=[s.host,s.guest,...(s.showDesk?[s.desk]:[])].map(n=>[20,50,80][n%3]).concat(items.map(p=>p.x));
 const x=[50,80,20,35,65,10,90].find(t=>used.every(u=>Math.abs(t-u)>=10))??50;
 const p={id,kind,x,z:22,size:kind==='Lectern'?82:100,color:'Ocean',text:'',front:false,reveal:'Still'};
 if(kind==='Image'){p.mediaId=media.id;p.text=media.name;p.size=75}
 items.push(p);return p
}
// Square and portrait frames show a narrower stage with smaller props. Lift
// shrinks with them, so that an object stays on the counter it was placed on.
export const propScale=W=>Math.min(1,W/510);
export function propPosition(p,W,background){
 const {back,span}=propRange(background);
 const depth=p.z/100,floor=back+span*depth,scale=propScale(W);
 return {k:p.id,prop:p,x:W*p.x/100,y:floor-3*(p.lift||0)*scale,size:(.73+.38*depth)*p.size/100*scale,
  order:(p.front?1000:p.behind?-1000:0)+floor-.1}
}
export function splitProps(source,part,cut,second){
 if(!source.blocking?.props)return;
 const start=second?cut:0,end=second?span(source):cut;
 part.blocking.props=source.blocking.props.flatMap(p=>{
  const [a,b]=rangeFor(source,p.id);
  if(a>=end||b<=start){if(part.intervals)delete part.intervals[p.id];return []}
  (part.intervals??={})[p.id]=[Math.max(a-start,0),b>=end?null:b-start];
  const next=structuredClone(p);
  // A split inside a move or reveal keeps the same point in its original animation.
  if((a<start||b>end)&&(p.reveal!=='Still'||exitOf(p)!=='Still'||p.revealItems)){
   const [from,to]=motionRange(source,p);
   next.trim=[Math.max(a,start)-from,to-Math.min(b,end)]
  }
  return [next]
 })
}
export function itemPhase(c,p,t,still){
 if(!p.revealItems||still)return 1;
 const [a,b]=motionRange(c,p);
 return clamp((t-a)/Math.max(1,(b-a)*.8),0,1)
}
// A transparent margin must not make an imported prop float above the floor.
// Measure once on the decoded picture, never on every exported frame.
const boundsCache=new WeakMap();
export function measureProp(image){
 if(!image)throw Error('The artwork for this prop is missing.');
 if(boundsCache.has(image))return boundsCache.get(image);
 const canvas=document.createElement('canvas'),w=canvas.width=image.naturalWidth,h=canvas.height=image.naturalHeight;
 const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0);
 const data=ctx.getImageData(0,0,w,h).data;
 let x=w,y=h,right=-1,bottom=-1;
 // Ignore near-invisible specks left around cutouts, while drawing antialiased edges.
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(data[(j*w+i)*4+3]>=8){
  x=Math.min(i,x);right=Math.max(i,right);y=Math.min(j,y);bottom=Math.max(j,bottom)
 }
 if(right<0)throw Error('Choose artwork with a visible object.');
 const sw=right-x+1,sh=bottom-y+1,scale=Math.min(240/sw,230/sh);
 const frame={image,x,y,sw,sh,width:sw*scale,height:sh*scale};
 boundsCache.set(image,frame);return frame
}
export function drawImageProp(c,frame){
 const {image,x,y,sw,sh,width,height}=frame;
 c.drawImage(image,x,y,sw,sh,-width/2,-height,width,height)
}
export function drawProp(c,p,phase=1,style){
 const theme=setThemes[style];
 const ink=theme?.ink||'#1a3349',white=theme?.paper||'#fffdf4',honey=theme?.accent||'#f6ba4f',
  wood=theme?.wood||'#ad6840',metal=theme?.metal||'#7c9ba3',green=theme?.tone||'#269575',red='#d95842',tone=colors[p.color];
 const outline=style==='modern'?1.8:style==='expressive'?3.6:3;
 function path(d,fill,stroke=ink,w=outline){const q=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(q)}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(q)}}
 function box(x,y,w,h,f,r=3){c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function dot(x,y,r,f,h=r){c.fillStyle=f;c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.fill()}
 function pole(y){box(-5,y,10,-y,ink);box(-2,y,3,-y,metal);box(-35,-7,70,7,ink)}
 function legs(x,y){for(const i of [-x,x]){box(i-5,y,10,-y,ink);box(i-3,y+1,4,-y-1,wood)}}
 function title(y,w=174,size=17){
  if(!p.text)return;
  const parts=p.text.trim().split(/\s+/),lines=[''];
  c.font='700 '+size+'px Segoe UI, sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(const word of parts){if(lines.length<2&&lines[0]&&c.measureText(lines[0]+' '+word).width>w-12)lines.push(word);else lines[lines.length-1]+=(lines.at(-1)?' ':'')+word}
  box(-w/2,y-3,w,lines.length*(size+3)+6,ink,6);c.fillStyle=white;
  lines.forEach((t,i)=>c.fillText(t,0,y+(size+3)*(i+.5),w-10))
 }
 c.save();c.lineCap='round';c.lineJoin='round';
 const k=p.kind;
 if(teachingPanel(k)){
  legs(67,-109);box(-96,-225,192,165,ink,7);box(-92,-221,184,157,tone);box(-86,-215,172,145,k==='Notice board'?'#ce9461':white);
  box(-99,-68,198,8,ink);box(-71,-73,39,5,red);box(-22,-73,24,5,green);
  if(k==='Whiteboard'){
   if(!p.text){path('M-58-183q14-13 38 2t38 0M-55-161h32m9 0h55M-49-116l20 18 47-42','',tone,6);dot(56,-187,9,honey)}
   else title(-161,159,20)
  }else{
   title(-209,161,14);
   if(editableChart(k)){
    const data=p.values||defaultValues,labels=p.labels||defaultLabels,top=Math.max(1,...data);
    const text=(s,x,y)=>{c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.font='700 13px Segoe UI, sans-serif';c.fillText(String(s),x,y,35)};
    path('M-77-160V-96H77','',metal,2);
    for(let j=0;j<4;j++){
     const x=-57+j*38,y=-96-data[j]/top*58,u=clamp(phase*4-j,0,1);
     text(labels[j],x,-83);
     if(!u)continue;
     if(k==='Bar chart'){
      const h=(-96-y)*u;if(h>0)box(x-11,-96-h,22,h,[tone,honey,green,red][j])
     }else{
      if(j){const prev=-96-data[j-1]/top*58;path('M'+(x-38)+' '+prev+'L'+(x-38+38*u)+' '+(prev+(y-prev)*u),'',tone,4)}
      if(u===1)dot(x,y,4,red)
     }
     if(u===1)text(data[j],x,y-9)
    }
   }else if(k==='Checklist'||k==='Process board'){
    for(let j=0;j<3;j++){
     const y=-158+28*j;box(-74,y,17,17,tone);
     if(phase*3>j){
      if(k==='Checklist')path('M-71 '+(y+8)+'l5 5 10-12','',white,3);
      else{c.font='700 12px Segoe UI, sans-serif';c.fillStyle=white;c.textAlign='center';c.textBaseline='middle';c.fillText(String(j+1),-65,y+9)}
     }
     if(p.labels?.[j]&&(k==='Checklist'||phase*3>j)){c.font='700 14px Segoe UI, sans-serif';c.fillStyle=ink;c.textAlign='left';c.textBaseline='middle';c.fillText(p.labels[j],-49,y+9,124)}
     else box(-42,y+5,95-j*10,6,metal)
    }
   }else if(k==='Comparison board'){
    for(const [j,x] of [-76,4].entries()){
     box(x,-163,72,64,j?tone:'#37536b',4);
     if(phase*2<=j)continue;
     c.font='700 13px Segoe UI, sans-serif';c.fillStyle=white;c.textAlign='center';c.textBaseline='middle';
     const words=(p.labels?.[j]||['Option A','Option B'][j]).split(/\s+/);
     const first=words.slice(0,Math.ceil(words.length/2)).join(' '),second=words.slice(Math.ceil(words.length/2)).join(' ');
     c.fillText(first,x+36,second?-138:-130,64);if(second)c.fillText(second,x+36,-122,64);
    }
   }else for(let i=0;i<3;i++){const x=-71+49*i,y=-152+(i%2)*16;box(x,y,44,47,[white,honey,'#c0f0dc'][i]);dot(x+22,y+4,4,red);box(x+6,y+15,30,3,wood);box(x+6,y+23,22,3,wood)}
  }
 }else if(k==='Signpost'){
  pole(-183);path('M-100-177H65L101-143 65-109H-100Z',tone);if(p.text)title(-163,151,16);else path('M-63-143H51M30-162L52-143 30-124','',white,8)
 }else if(k==='Lectern'){
  path('M-57-143H57L44-7H-44Z',tone);box(-58,-12,116,12,ink);box(-72,-150,144,16,ink);box(-72,-147,144,7,wood);path('M17-150v-20l-24-14','',ink,4);dot(-9,-184,7,ink);
  if(p.text)title(-111,91,13);else{dot(0,-89,25,white);path('M-8-101L11-89 -8-77Z',tone,null)}
 }else if(k==='Microphone stand'){
  pole(-187);path('M0-186l42-31','',ink,5);box(22,-225,52,14,tone);dot(70,-218,14,ink);dot(72,-222,7,metal)
 }else if(k==='Floor lamp'){
  pole(-188);dot(0,-172,16,honey);path('M-28-225H28L48-166H-48Z',tone);box(-46,-174,92,6,honey);path('M22-165v34','',ink,2);dot(22,-130,4,honey)
 }else if(k==='Planter'){
  for(let i=-2;i<=2;i++){c.save();c.rotate(i*.29);box(-2,-148,4,110,green);dot(0,-139,17,i%2?green:'#176050',42);c.restore()}
  path('M-43-77H43L30-1H-30Z',tone);box(-48,-83,96,16,honey)
 }else if(k==='Bookshelf'){
  box(-76,-216,152,216,ink);box(-70,-210,140,202,wood);
  for(let y of [-151,-86,-21]){for(let j=0;j<9;j++){const h=32+((j*13-y)%23),x=-63+j*14;box(x,y-h,13,h,[honey,tone,white,green,red][j%5],1);box(x+2,y-h+6,9,3,ink)}box(-69,y,138,6,'#e6b379')}
 }else if(k==='Demo workbench'||k==='Team table'){
  const lab=k==='Demo workbench';
  legs(97,-84);box(-114,-77,228,21,ink);box(-120,-91,240,15,lab?'#d3edf0':wood);
  box(-116,-85,232,5,tone);
  if(lab){
   box(-81,-141,11,47,metal);box(-86,-98,78,8,ink);
   path('M-69-135H-30L-11-120H-63Z',tone);dot(-28,-119,9,honey,5);
   box(12,-114,67,20,4,'#a5dce4');box(17,-111,57,4,2,white);dot(81,-95,8,red,4);
  }else{
   path('M-69-97l19-19h53l8 19Z',white);path('M-34-107h29M-27-101h26','',tone,2);
   box(53,-120,21,23,3,tone);path('M73-114h8v11h-8','',ink,2);
  }
  if(p.text)title(-65,180,16)
 }else if(k==='Observation tray'||k==='Notebook'){
  const tray=k==='Observation tray';
  legs(39,-34);box(-52,-34,126,8,ink);
  path('M-72-75H48L72-39H-49Z',tray?'#aad4d2':tone,ink);
  path('M-49-39H72V-31H-49Z',tray?tone:white,ink);
  if(tray){
   dot(-37,-57,13,red,8);box(-14,-66,23,16,3,honey);path('M21-50l12-16 20 16Z',green,ink,2)
  }else{
   box(-42,-71,69,24,4,white);
   for(let i=0;i<3;i++)path('M-32 '+(-66+i*7)+'h48','',metal,2);
  }
  if(p.text)title(-31,138,13)
 }else if(k==='Bench'||k==='Side table'){
  legs(71,k==='Bench'?-129:-75);if(k==='Bench'){for(let j=0;j<3;j++)box(-94,-130+22*j,188,18,tone)}
  box(-100,-79,200,17,ink);box(-99,-78,198,9,wood);
  if(k==='Side table'){for(let j=0;j<3;j++)box(-70+j*3,-89-j*10,75,10,[tone,honey,green][j]);dot(65,-96,12,tone);dot(65,-96,7,white);box(30,-112,34,33,tone);box(28,-113,38,5,white)}
 }else if(k==='Armchair'){
  legs(56,-45);box(-65,-163,130,130,ink,22);box(-61,-159,122,110,tone,18);
  for(const x of [-32,0,32])dot(x,-128,4,white);
  box(-79,-89,158,65,ink,12);box(-75,-85,150,57,tone,9);box(-49,-83,98,25,'#f5c579',9)
 }else if(k==='Clock stand'||k==='Globe'){
  pole(-160);dot(0,-154,61,ink);dot(0,-154,56,k==='Globe'?'#84d3ea':white);
  if(k==='Globe'){path('M-47-164l29-34 30 8 7 26-24 15-10 22-14-12Z M24-152l24 12-17 23-17-7Z',green,null);path('M-54-154H54M0-207Q-43-154 0-100Q43-154 0-207','',white,2)}
  else{for(let j=0;j<12;j++)dot(Math.sin(j*Math.PI/6)*48,-154+Math.cos(j*Math.PI/6)*48,3,tone);path('M-23-179L0-154 32-171','',tone,7);dot(0,-154,6,red)}
 }else if(k==='Safety cone'){
  path('M-9-124H9L42-9H-42Z',red);path('M-15-99H15L21-79H-21Z M-26-58H26L32-37H-32Z',white,null);box(-54,-12,108,12,ink)
 }else{
  path('M-47-106H47L34-2H-34Z',tone);box(-54,-114,108,14,ink);for(let x of [-17,0,17])box(x,-90,4,73,white)
 }
 c.restore()
}
