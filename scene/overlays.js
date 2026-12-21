import {clamp,rangeFor,visible} from './intervals.js';

export const overlayKinds=['Title card','Lower third','Section label','Quote card'];
export const overlayStyles=['Brand','Soft','Outline'];
export const overlayMoves=['Fade','Slide','Pop','Still'];

export function validOverlay(c){
 const o=c.overlay;
 return o===undefined||!!o&&typeof o==='object'&&!Array.isArray(o)&&
  overlayKinds.includes(o.kind)&&overlayStyles.includes(o.style)&&overlayMoves.includes(o.move)&&
  typeof o.title==='string'&&o.title.length>0&&o.title.length<=70&&
  typeof o.subtitle==='string'&&o.subtitle.length<=100&&
  Object.keys(o).every(k=>['kind','style','move','title','subtitle'].includes(k))
}

function lines(ctx,text,width,max=2){
 const out=[''];
 for(const word of text.trim().split(/\s+/)){
  const next=(out.at(-1)+' '+word).trim();
  if(out.at(-1)&&ctx.measureText(next).width>width&&out.length<max)out.push(word);else out[out.length-1]=next
 }
 return out
}
function fill(ctx,x,y,w,h,r,color,stroke){
 ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();
 if(stroke){ctx.lineWidth=3;ctx.strokeStyle=stroke;ctx.stroke()}
}
function text(ctx,value,x,y,size,width,color,weight=700){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px "Segoe UI",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(value,x,y,width)
}
export function paintOverlay(ctx,c,height,t,still,theme){
 const o=c.overlay;if(!o||!visible(c,'overlay',t))return;
 const [start,end]=rangeFor(c,'overlay'),age=Math.max(0,t-start),tail=Math.max(0,end-t),enter=still||o.move==='Still'?1:clamp(Math.min(age,tail)/260,0,1);
 ctx.save();ctx.globalAlpha*=o.move==='Fade'?enter:1;
 let dx=0,scale=1;if(o.move==='Slide')dx=-44*(1-enter);if(o.move==='Pop')scale=.82+.18*enter;
 const primary=theme.primary,accent=theme.accent,ink=theme.ink,paper=theme.paper;
 if(o.kind==='Lower third'){
  const w=600,h=o.subtitle?103:77,x=58+dx,y=height-181;
  ctx.translate(x+w/2,y+h/2);ctx.scale(scale,scale);ctx.translate(-x-w/2,-y-h/2);
  fill(ctx,x,y,w,h,13,o.style==='Outline'?paper:primary,o.style==='Outline'?primary:undefined);
  fill(ctx,x,y,11,h,6,accent);ctx.textAlign='left';
  ctx.fillStyle=o.style==='Outline'?ink:paper;ctx.font='700 31px "Segoe UI",sans-serif';ctx.fillText(o.title,x+31,y+31,w-54);
  if(o.subtitle){ctx.font='400 20px "Segoe UI",sans-serif';ctx.fillText(o.subtitle,x+31,y+70,w-54)}
 }else if(o.kind==='Section label'){
  const w=Math.min(620,Math.max(260,o.title.length*18+70)),h=o.subtitle?88:58,x=888-w+dx,y=190;
  fill(ctx,x,y,w,h,12,o.style==='Soft'?paper+'ee':primary,o.style==='Outline'?primary:undefined);
  ctx.fillStyle=o.style==='Soft'||o.style==='Outline'?ink:paper;ctx.textAlign='left';ctx.font='700 28px "Segoe UI",sans-serif';ctx.fillText(o.title,x+24,y+29,w-48);
  if(o.subtitle){ctx.font='400 18px "Segoe UI",sans-serif';ctx.fillText(o.subtitle,x+24,y+61,w-48)}
 }else{
  const quote=o.kind==='Quote card',w=quote?760:780,h=o.subtitle?190:142,x=(960-w)/2+dx,y=(height-h)/2;
  ctx.translate(480,y+h/2);ctx.scale(scale,scale);ctx.translate(-480,-y-h/2);
  fill(ctx,x,y,w,h,20,o.style==='Outline'?paper:o.style==='Soft'?paper+'ee':primary,o.style==='Outline'?primary:undefined);
  if(quote)text(ctx,'“',x+52,y+54,72,60,accent,700);
  const color=o.style==='Brand'?paper:ink,titleSize=quote?34:44;
  ctx.font='700 '+titleSize+'px "Segoe UI",sans-serif';const rows=lines(ctx,o.title,w-(quote?150:90),2);
  rows.forEach((row,i)=>text(ctx,row,480,y+54+i*(titleSize+7),titleSize,w-90,color));
  if(o.subtitle)text(ctx,o.subtitle,480,y+h-36,21,w-90,o.style==='Brand'?paper:ink,400)
 }
 ctx.restore()
}

export function overlayPanel(api){
 const id=x=>document.getElementById(x),dialog=id('overlayDialog');
 function load(){
  const o=api.get().overlay||{kind:'Lower third',style:'Brand',move:'Fade',title:'Key idea',subtitle:''};
  for(const key of ['Kind','Style','Move','Title','Subtitle'])id('overlay'+key).value=o[key.toLowerCase()]
 }
 id('editOverlay').onclick=()=>{load();id('overlayNotice').textContent='';dialog.showModal()};
 id('cancelOverlay').onclick=()=>dialog.close();
 id('removeOverlay').onclick=()=>{api.remove();dialog.close()};
 id('applyOverlay').onclick=()=>{
  const value={kind:id('overlayKind').value,style:id('overlayStyle').value,move:id('overlayMove').value,title:id('overlayTitle').value.trim(),subtitle:id('overlaySubtitle').value.trim()};
  if(!validOverlay({overlay:value})){id('overlayNotice').textContent='Add a short title before applying the overlay.';return}
  api.apply(value);dialog.close()
 }
}
