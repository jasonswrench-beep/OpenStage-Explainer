// Keep immutable image bytes out of the undo stack and session checkpoints.
// The same digest can be shared safely by multiple lessons and scene copies.
const cache = new Map();
const maxFile = 12_000_000;
export const maxBackgrounds = 32;
const maxTotal = 96_000_000;
const digestPattern = /^[0-9a-f]{64}$/;
const between = (n,low,high) => Number.isInteger(n) && n>=low && n<=high;
const fields = (value,names) => value && typeof value==='object' &&
  !Array.isArray(value) && Object.keys(value).every(k=>names.includes(k));

export const imageFor = id => cache.get(id)?.image;
export const backgroundBytes = id => cache.get(id)?.bytes.length || 0;

function checkDimensions(w,h) {
  if (!between(w,1,8192) || !between(h,1,8192) || w*h>4096*4096)
    throw Error('Use a background up to 8192 pixels per side and 16 megapixels overall.');
}

// Inspect dimensions before requesting a full decode. The browser still
// verifies the actual image, including the orientation of camera JPEGs.
function inspect(bytes) {
  const view = new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const u16 = pos=>view.getUint16(pos);
  const u32 = pos=>view.getUint32(pos);
  const text = pos=>String.fromCharCode(...bytes.subarray(pos,pos+4));
  const problem = 'Choose a valid still JPEG, PNG or WebP background.';
  if (bytes.length<24) throw Error(problem);
  if (u32(0)===0x89504e47 && u32(4)===0x0d0a1a0a && text(12)==='IHDR') {
    checkDimensions(u32(16),u32(20));
    for(let p=8;p+12<=bytes.length;p+=u32(p)+12) {
      if(text(p+4)==='acTL')throw Error(problem);
      if(text(p+4)==='IDAT')break;
    }
    return 'png';
  }
  if (u16(0)===0xffd8) {
    for(let p=2;p+9<=bytes.length;) {
      if(bytes[p++]!==255)break;
      while(bytes[p]===255)p++;
      if(p+8>bytes.length)break;
      const tag=bytes[p++], size=u16(p);
      if(size<2 || p+size>bytes.length || tag===0xda)break;
      if([0xc0,0xc1,0xc2].includes(tag) && size>=8) {
        checkDimensions(u16(p+5),u16(p+3));
        return 'jpg';
      }
      p+=size;
    }
  }
  if(bytes.length>=30 && text(0)==='RIFF' && text(8)==='WEBP') {
    const little = pos=>view.getUint32(pos,true);
    switch(text(12)) {
      case 'VP8X':
        if(bytes[20]&2)throw Error(problem);
        checkDimensions(1+(little(24)&0xffffff),1+(little(26)>>>8));
        return 'webp';
      case 'VP8L':
        checkDimensions(1+(little(21)&0x3fff),1+((little(21)>>>14)&0x3fff));
        return 'webp';
      case 'VP8 ':
        checkDimensions(view.getUint16(26,true)&0x3fff,view.getUint16(28,true)&0x3fff);
        return 'webp';
    }
  }
  throw Error(problem);
}

async function decode(bytes,expectedId) {
  if(!bytes.length || bytes.length>maxFile)throw Error('Choose a background up to 12 MB.');
  const ext=inspect(bytes);
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  const id=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  if(expectedId!==undefined && id!==expectedId)throw Error('Damaged background in this project.');
  if(cache.has(id))return cache.get(id);
  const image=new Image();
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/'+(ext==='jpg'?'jpeg':ext)}));
  try {
    image.src=url;
    await image.decode();
  } catch {
    throw Error('The background could not be decoded. Try another JPEG, PNG or WebP file.');
  } finally {
    URL.revokeObjectURL(url);
  }
  const {naturalWidth:width,naturalHeight:height}=image;
  checkDimensions(width,height);
  return {id,bytes,image,width,height,ext};
}

export async function importBackground(file) {
  if(!file?.size || file.size>maxFile)throw Error('Choose a background up to 12 MB.');
  const asset=await decode(new Uint8Array(await file.arrayBuffer()));
  cache.set(asset.id,asset);
  const name=file.name.replace(/\.(?:jpe?g|png|webp)$/i,'')
    .replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,80) || 'Background';
  const {id,width,height}=asset;
  return {id,name,width,height};
}

function metadata(project) {
  const list=project.backgrounds===undefined?[]:project.backgrounds;
  if(!Array.isArray(list) || list.length>maxBackgrounds)throw Error('Use up to 32 backgrounds per project.');
  const ids=new Set();
  let pixels=0;
  for(const entry of list) {
    if(!fields(entry,['id','name','width','height']) ||
       typeof entry.id!=='string' || !digestPattern.test(entry.id) || ids.has(entry.id) ||
       typeof entry.name!=='string' || !entry.name.trim() || entry.name.length>80)
      throw Error('Invalid or duplicate project background.');
    checkDimensions(entry.width,entry.height);
    pixels+=entry.width*entry.height;
    ids.add(entry.id);
  }
  if(pixels>maxBackgrounds*4096*1024)throw Error('These backgrounds exceed the 134 megapixel project limit.');
  for(const item of project.media||[]){
    if(item.originalId!==undefined&&!ids.has(item.originalId))throw Error('The original image for a prop is missing.');
  }
  for(const card of project.cards||[]) {
    const b=card.background;
    if(b!==undefined && (!fields(b,['id','x','y','floor','fullFrame','title']) || !ids.has(b.id) ||
      (b.fullFrame!==undefined && typeof b.fullFrame!=='boolean') ||
      (b.title!==undefined && (typeof b.title!=='boolean'||!b.fullFrame)) ||
      !between(b.x,0,100) || !between(b.y,0,100) || !between(b.floor,50,80)))
      throw Error('A scene has a missing background or invalid framing.');
  }
  return list;
}

function checkTotal(size) {
  if(size>maxTotal)throw Error('These backgrounds exceed the 96 MB project limit.');
}

function checkAsset(entry,asset) {
  if(!asset || asset.width!==entry.width || asset.height!==entry.height)
    throw Error('Missing background or incorrect image dimensions.');
}

export function validateBackgrounds(project) {
  let size=0;
  for(const entry of metadata(project)) {
    const asset=cache.get(entry.id);
    checkAsset(entry,asset);
    size+=asset.bytes.length;
  }
  checkTotal(size);
}

const pathFor=asset=>'backgrounds/'+asset.id+'.'+asset.ext;
export function backgroundFiles(project) {
  validateBackgrounds(project);
  return (project.backgrounds||[]).map(({id})=>{
    const asset=cache.get(id);
    return [pathFor(asset),asset.bytes];
  });
}

export async function restoreBackgrounds(project,entries) {
  const list=metadata(project);
  const files=new Map();
  let size=0;
  for(const [path,bytes] of entries) {
    if(!path.startsWith('backgrounds/'))continue;
    size+=bytes.length;
    const id=path.slice(12,76);
    if(files.has(id))throw Error('Duplicate background file.');
    files.set(id,{path,bytes});
  }
  checkTotal(size);
  if(files.size!==list.length)throw Error('The background library is incomplete.');
  const pending=[];
  for(const entry of list) {
    const file=files.get(entry.id);
    if(!file)throw Error('Missing background file.');
    const asset=await decode(file.bytes,entry.id);
    if(pathFor(asset)!==file.path)throw Error('Incorrect background file type.');
    checkAsset(entry,asset);
    pending.push(asset);
  }
  for(const asset of pending)cache.set(asset.id,asset);
}
