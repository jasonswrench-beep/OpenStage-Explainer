import {propByDigest,propURL} from './propCatalog.js';
import {importBackground,validateBackgrounds} from './backgroundAssets.js';
import {mediaLimit,propPicture,usedMedia,removeMedia} from './media.js';
import {pictureReady,pictures} from './composition.js';
import {addProp,measureProp,propPosition,propScale} from './props.js';
import {defaults,eligible,geometry,positions} from './blocking.js';
import {design} from './design.js';
import {clamp} from './intervals.js';

const previews=new Map();
export function existingMedia(project,entry){
 return project.media?.find(m=>m.originalId===entry.id||m.originalId===entry.source);
}
async function readFile(entry,ext){
 const url=propURL(entry.no,ext);
 const response=await fetch(url);
 if(!response.ok)throw Error('Could not load '+entry.name+'. Check your copy of OpenStage.');
 return new Uint8Array(await response.arrayBuffer());
}
async function thumbnail(entry){
 if(previews.has(entry.id))return previews.get(entry.id);
 const bytes=await readFile(entry,'png');
 const digest=await crypto.subtle.digest('SHA-256',bytes);
 if(Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')!==entry.thumb)
  throw Error('The prop thumbnail is damaged.');
 let binary='';
 for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
 const data='data:image/png;base64,'+btoa(binary);
 await pictureReady(data);
 previews.set(entry.id,data);
 return data;
}
// Preview from the small PNG. Only the final choice brings its WebP into
// the portable project, using the same media references as imported props.
export async function loadIllustration(project,entry,full){
 const saved=existingMedia(project,entry);
 if(saved){await pictureReady(saved.data);return {item:saved}}
 const data=await thumbnail(entry);
 let id=entry.id.slice(0,16);
 while(project.media?.some(m=>m.id===id))id=crypto.randomUUID().replaceAll('-','').slice(0,16);
 const item={id,name:entry.name,data,credit:''};
 if(!full)return {item};
 if((project.media?.length||0)>=mediaLimit)throw Error('My media is full. Remove unused artwork before adding another prop.');
 if((project.media||[]).reduce((n,m)=>n+m.data.length,0)+data.length>3_000_000)
  throw Error('This lesson has reached its artwork limit. Remove unused pictures in My media.');
 let original=project.backgrounds?.find(b=>b.id===entry.id||b.id===entry.source);
 if(original)item.sharedBackground=true;
 else{
  const bytes=await readFile(entry,'webp');
  original=await importBackground(new File([bytes],entry.name+'.webp',{type:'image/webp'}));
  if(original.id!==entry.id)throw Error('This prop is damaged. Check your copy of OpenStage.');
 }
 item.originalId=original.id;
 return {item,original};
}

export function disposeLibraryItem(project,item){
 // Preserve user imports, edited credits, other scenes, logos and saved setups.
 const m=project.media?.find(m=>m.id===item.mediaId);
 const entry=propByDigest.get(m?.originalId);
 if(entry&&m.originalId===entry.id&&m.id===entry.id.slice(0,16)&&m.name===entry.name&&
   !m.credit&&!m.description&&!m.sharedBackground&&!usedMedia(project,m.id))removeMedia(project,m.id);
}

export function placeIllustration(card,index,project,prop,entry,h,frame){
 const s=card.blocking,d=design(card,index),{W}=geometry(h,s,card.background);
 const {host,guest,desk}=positions(s,d,W,card.background);
 const people=d.layout==='Workplace dialogue'?[host.x,guest.x]:[host.x];
 const placed=s.props.filter(p=>p!==prop);
 const artOf=p=>propByDigest.get(project.media?.find(m=>m.id===p.mediaId)?.originalId);
 const table=placed.slice().reverse().find(p=>artOf(p)?.surface);
 const front=entry.place==='counter'||entry.place==='barrier';
 const back=entry.place==='back';
 const top=entry.place==='tabletop';
 const edge=entry.place==='edge';
 prop.size=entry.size;
 prop.front=front||top;
 if(back)prop.behind=true;
 prop.z=front?91:top?97:back?14:edge?27:60;
 const fit=()=>{
  const at=propPosition(prop,W,card.background);
  const k=Math.min(1,(W-16)/(frame.width*at.size),(at.y-8)/(frame.height*at.size));
  prop.size=Math.max(10,Math.floor(prop.size*k));
  return Math.ceil((frame.width*propPosition(prop,W,card.background).size/2+6)/W*100);
 };
 let margin=fit();
 const inside=x=>Math.round(clamp(x,margin,100-margin));
 if(top&&table){
  const m=project.media.find(x=>x.id===table.mediaId);
  const surface=measureProp(propPicture(m,pictures));
  const at=propPosition(table,W,card.background);
  prop.z=Math.min(100,table.z+4);
  const base=propPosition(prop,W,card.background).y;
  const level=at.y-surface.height*at.size*artOf(table).surface;
  prop.lift=clamp(Math.round((base-level)/(3*propScale(W))),0,100);
  margin=fit();
  const offset=Math.min(8,Math.round(surface.width*at.size/W*23));
  const slots=[offset,-offset,0].map(v=>inside(table.x+v));
  prop.x=slots.find(x=>placed.every(p=>artOf(p)?.place!=='tabletop'||Math.abs(x-p.x)>4))??slots[0];
  return;
 }
 if(top&&s.showDesk){
  // The built-in desk includes a laptop on the left and a cup on the right.
  const at=propPosition(prop,W,card.background);
  prop.lift=clamp(Math.round((at.y-desk.y+112*desk.size)/(3*propScale(W))),0,100);
  margin=fit();
  prop.x=inside((desk.x+42*desk.size)*100/W);
  return;
 }
 if(front&&placed.every(p=>!p.front)){
  prop.x=inside(entry.place==='barrier'||people.length===2?50:host.x*100/W);
  return;
 }
 const occupied=[...people,...(s.showDesk?[desk.x]:[])].map(x=>x*100/W).concat(placed.map(p=>p.x));
 const options=(edge?[100,0,80,20]:[74,26,50,90,10,63,37]).map(inside);
 const clearance=x=>Math.min(...occupied.map(v=>Math.abs(x-v)));
 // Reserve space for the presenter even with a wide freestanding object.
 const gap=Math.max(20,margin+9);
 prop.x=options.find(x=>clearance(x)>=gap)??options.sort((a,b)=>clearance(b)-clearance(a))[0];
 if(entry.place==='floor'&&clearance(prop.x)<margin+6&&
    frame.height*propPosition(prop,W,card.background).size>110)prop.behind=true;
}

export function illustrationDraft(project,index,entry,asset,h){
 const card=structuredClone(project.cards[index]);
 if((card.blocking?.props?.length||0)>=6)throw Error('Six props are already on this stage. Remove one before adding another.');
 if(!eligible(design(card,index)))card.layout='Definition';
 const s=card.blocking??={...defaults(),showDesk:false,showArt:false};
 const {item,original}=asset;
 const next={...project,cards:project.cards.slice()};
 next.cards[index]=card;
 if(!project.media?.includes(item))next.media=[...project.media??[],item];
 if(original&&!item.sharedBackground)next.backgrounds=[...project.backgrounds??[],original];
 if(original)validateBackgrounds(next);
 const prop=addProp(s,'Image',item);
 if(card.intervals)delete card.intervals[prop.id];
 placeIllustration(card,index,next,prop,entry,h,measureProp(propPicture(item,pictures)));
 return {next,prop};
}
