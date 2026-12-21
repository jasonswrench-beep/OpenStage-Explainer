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
   Object.keys(x).every(k=>['id','name','data','credit','description'].includes(k)))
}

export function mediaData(project,card){
 if(card.image)return card.image;
 return card.mediaId?project.media?.find(x=>x.id===card.mediaId)?.data:undefined
}

export function usedMedia(project,id){
 return project.cards.filter(c=>c.mediaId===id).length+(project.brand?.logoId===id?1:0)
}

export function removeMedia(project,id){
 if(usedMedia(project,id))return false;
 const i=project.media?.findIndex(x=>x.id===id)??-1;
 if(i<0)return false;
 project.media.splice(i,1);return true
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

export async function artwork(file){
 if(file.size>(file.type==='image/svg+xml'?1_000_000:10_000_000))throw Error('Use an SVG under 1 MB or a PNG, JPEG or WebP under 10 MB.');
 let source=file;
 let url;
 if(file.type==='image/svg+xml'||/\.svg$/i.test(file.name)){
  const clean=sanitizeSvg(await file.text());
  source=new Blob([clean],{type:'image/svg+xml'});url=URL.createObjectURL(source)
 }
 let im;
 try{im=await createImageBitmap(source,{resizeWidth:480,resizeHeight:480,resizeQuality:'high'})}
 catch{throw Error('This artwork could not be opened.')}
 finally{if(url)URL.revokeObjectURL(url)}
 const scale=Math.min(1,480/im.width,480/im.height),cv=document.createElement('canvas');
 cv.width=Math.max(1,Math.round(im.width*scale));cv.height=Math.max(1,Math.round(im.height*scale));
 cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.close();
 const data=cv.toDataURL('image/png');
 if(data.length>550000)throw Error('This artwork remains too detailed after resizing. Simplify it or use a smaller image.');
 return data
}

