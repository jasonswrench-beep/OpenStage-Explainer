import {imageFor} from './backgroundAssets.js';

export const mediaLimit=24;
export const pictureName=name=>(name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').trim()||'Artwork').slice(0,48);

export function validMedia(list){
 return list===undefined||Array.isArray(list)&&list.length<=mediaLimit&&
  new Set(list.map(x=>x?.id)).size===list.length&&list.every(x=>x&&
   typeof x.id==='string'&&/^[a-f0-9]{16}$/.test(x.id)&&
   typeof x.name==='string'&&x.name.length>0&&x.name.length<=48&&
   typeof x.data==='string'&&x.data.length<=550000&&x.data.startsWith('data:image/png;base64,iVBORw0KGgo')&&
   typeof x.credit==='string'&&x.credit.length<=80&&
   (x.description===undefined||typeof x.description==='string'&&x.description.length<=160)&&
   (x.originalId===undefined||typeof x.originalId==='string'&&/^[a-f0-9]{64}$/.test(x.originalId))&&
   (x.sharedBackground===undefined||x.sharedBackground===true&&!!x.originalId)&&
   Object.keys(x).every(k=>['id','name','data','credit','description','originalId','sharedBackground'].includes(k)))
}

export function propPicture(item,pictures){
 return item?.originalId?imageFor(item.originalId):pictures.get(item?.data)
}
export function propIds(card){
 return (card.blocking?.props??[]).filter(p=>p.kind==='Image').map(p=>p.mediaId)
}
export function checkPropMedia(project){
 const ids=new Set((project.media??[]).map(m=>m.id));
 for(const c of [...project.cards,...(project.setups??[]).map(x=>x.setup)]){
  if(propIds(c).some(id=>!ids.has(id)))throw Error('A prop refers to missing artwork in My media.')
 }
}

export function mediaData(project,card){
 if(card.image)return card.image;
 return card.mediaId?project.media?.find(x=>x.id===card.mediaId)?.data:undefined
}

export function usedMedia(project,id){
 return project.cards.filter(c=>c.mediaId===id||propIds(c).includes(id)).length+
   (project.setups||[]).filter(x=>propIds(x.setup).includes(id)).length+(project.brand?.logoId===id?1:0)
}

export function removeMedia(project,id){
 if(usedMedia(project,id))return false;
 const i=project.media?.findIndex(x=>x.id===id)??-1;
 if(i<0)return false;
 const [item]=project.media.splice(i,1);
 if(item.originalId&&!item.sharedBackground&&!project.cards.some(c=>c.background?.id===item.originalId)&&!project.media.some(m=>m.originalId===item.originalId)){
  project.backgrounds=project.backgrounds?.filter(b=>b.id!==item.originalId)
 }
 return true
}

export function propOriginals(project){
 const ids=new Set((project.media??[]).filter(m=>m.originalId&&!m.sharedBackground).map(m=>m.originalId));
 for(const c of project.cards)ids.delete(c.background?.id);
 return (project.backgrounds??[]).filter(b=>ids.has(b.id))
}

// Copy only the referenced pictures. A scene can use one illustration plus six
// independently placed props, and several props can share a single PNG.
export function sceneMedia(project,card){
 const ids=new Set(propIds(card));
 if(card.mediaId)ids.add(card.mediaId);
 const media=(project.media??[]).filter(item=>ids.has(item.id));
 if(media.length!==ids.size)throw Error('The scene has missing artwork.');
 const originals=new Set(media.map(m=>m.originalId).filter(Boolean));
 const images=(project.backgrounds??[]).filter(b=>originals.has(b.id));
 if(images.length!==originals.size)throw Error('The scene has a missing original PNG.');
 return {media,images}
}

export function mergePictures(card,target,source,compact=false){
 const media=[...target.media??[]],backgrounds=[...target.backgrounds??[]];
 const remap=new Map();
 for(const incoming of source.media){
  const m={...incoming};
  if(compact){delete m.originalId;delete m.sharedBackground}
  const same=media.find(item=>item.data===m.data&&item.name===m.name&&item.credit===m.credit&&
   item.description===m.description&&(!m.originalId||item.originalId===m.originalId));
  if(same){remap.set(m.id,same.id);continue}
  if(m.originalId){
   const original=source.images.find(b=>b.id===m.originalId);
   if(!original)throw Error('The original PNG is missing.');
   delete m.sharedBackground;
   if(!backgrounds.some(b=>b.id===m.originalId))backgrounds.push({...original});
   else if(!media.some(item=>item.originalId===m.originalId))m.sharedBackground=true
  }
  while(media.some(entry=>entry.id===m.id))m.id=crypto.randomUUID().replaceAll('-','').slice(0,16);
  remap.set(incoming.id,m.id);media.push(m)
 }
 if(!validMedia(media)||media.reduce((total,item)=>total+item.data.length,0)>3_000_000)
  throw Error('Remove unused artwork to make room for these props.');
 if(card.mediaId)card.mediaId=remap.get(card.mediaId)??card.mediaId;
 for(const p of card.blocking?.props??[])if(p.mediaId)p.mediaId=remap.get(p.mediaId)??p.mediaId;
 return {media,backgrounds}
}

export function sanitizeSvg(source){
 if(typeof source!=='string'||source.length>1_000_000)throw Error('Choose an SVG smaller than 1 MB.');
 if(!/^\s*<svg[\s>]/i.test(source)||!/<\/svg>\s*$/i.test(source))throw Error('Choose a complete SVG file.');
 if(/<\s*(?:script|foreignObject|iframe|object|embed|audio|video|canvas|style|link|meta)\b/i.test(source))throw Error('This SVG contains unsupported active content.');
 if(/\bon[a-z]+\s*=|\b(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|file:|javascript:|data:text)/i.test(source))throw Error('This SVG contains an external link or script.');
 if(/url\s*\(\s*["']?\s*(?:https?:|\/\/|file:|javascript:|data:)/i.test(source))throw Error('This SVG contains an external resource.');
 const size=source.match(/<svg\b[^>]*\b(?:width|height)\s*=\s*["']?([\d.]+)/ig)||[];
 if(size.some(x=>Number(x.match(/[\d.]+/)?.[0])>4096))throw Error('Use SVG artwork no larger than 4096 pixels.');
 return source.replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/gi,'').trim()
}

export async function artwork(file,original){
 if(!original&&file.size>(file.type==='image/svg+xml'?1_000_000:10_000_000))throw Error('Use an SVG under 1 MB or a JPEG or WebP under 10 MB.');
 let source=file;
 let url;
 if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)){
  const clean=sanitizeSvg(await file.text());
  source=new Blob([clean],{type:'image/svg+xml'});url=URL.createObjectURL(source)
 }
 let im=original;
 try{im??=await createImageBitmap(source)}
 catch{throw Error('This artwork could not be opened.')}
 finally{if(url)URL.revokeObjectURL(url)}
 try{
  // Store a small, proportional preview. A PNG prop renders from its original bytes.
  for(const limit of [480,360,240]){
   const scale=Math.min(1,limit/im.width,limit/im.height),cv=document.createElement('canvas');
   cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
   const c=cv.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(im,0,0,cv.width,cv.height);
   const data=cv.toDataURL('image/png');
   if(data.length<=550000)return data
  }
  throw Error('This artwork remains too detailed after resizing. Simplify it or use a smaller image.')
 }finally{if(!original)im.close()}
}

