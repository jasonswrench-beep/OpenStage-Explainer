import {artwork,mediaLimit,pictureName,removeMedia,usedMedia} from './media.js';
import {brandDefaults,brandIssues} from './brand.js';
import {importBackground,imageFor,validateBackgrounds} from './backgroundAssets.js';

const id=k=>document.getElementById(k);
const button=(text,fn)=>{const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b};

export function mediaPanel(api){
 const dialog=id('mediaDialog'),list=id('mediaList'),notice=id('mediaNotice'),file=id('mediaFile');
 async function render(){
  list.replaceChildren();
  const p=api.project(),items=p.media||[];
  id('mediaCount').textContent=items.length+' of '+mediaLimit+' saved';
  for(const item of items){
   const card=document.createElement('article'),image=document.createElement('img'),body=document.createElement('div'),name=document.createElement('strong'),usage=document.createElement('small'),credit=document.createElement('input'),description=document.createElement('input');
   image.src=item.data;image.alt='';name.textContent=item.name;
   const count=usedMedia(p,item.id);
   usage.textContent=count+' use'+(count===1?'':'s')+(item.originalId?' · Original saved':'');
   credit.placeholder='Credit (optional)';credit.value=item.credit||'';credit.maxLength=80;
   description.placeholder='Visual description for accessibility';description.value=item.description||'';description.maxLength=160;
   credit.onchange=()=>{item.credit=credit.value.trim();api.changed()};
   description.onchange=()=>{item.description=description.value.trim()||undefined;api.changed()};
   const use=button('Use in scene',()=>api.apply(item));
   const prop=button('Use as prop',async()=>{
    try{
     await api.ready(item.data);
     if(api.project()!==p||!dialog.open)return;
     api.addMediaProp(item);
     dialog.close()
    }catch(e){notice.textContent=e.message}
   });
   const remove=button('Remove',()=>{
    if(usedMedia(p,item.id)){notice.textContent='Remove this artwork from its scenes, saved setups or logo first.';return}
    api.remember();removeMedia(p,item.id);
    api.changed();render();notice.textContent='Artwork removed from this project.'
   });
   body.className='media-body';body.append(name,credit,description,usage);card.append(image,body,prop,use,remove);list.append(card)
  }
  if(!items.length)list.textContent='No imported artwork in this project.'
 }
 id('openMedia').onclick=()=>{notice.textContent='';render();dialog.showModal()};
 id('closeMedia').onclick=()=>dialog.close();
 id('importMedia').onclick=()=>file.click();
 file.onchange=async()=>{
  const picked=file.files?.[0];file.value='';if(!picked)return;
  try{
   const p=api.project();
   if((p.media?.length||0)>=mediaLimit)throw Error('Remove unused artwork before importing another item.');
   notice.textContent='Preparing '+picked.name+'…';
   const original=picked.type==='image/png'||/\.png$/i.test(picked.name)?await importBackground(picked):undefined;
   const data=await artwork(picked,original&&imageFor(original.id));await api.ready(data);
   if(api.project()!==p||!dialog.open)return;
   if((p.media||[]).reduce((n,x)=>n+x.data.length,0)+data.length>3_000_000)throw Error('This project has reached its 3 MB artwork limit.');
   const duplicate=p.media?.find(x=>original?x.originalId===original.id:x.data===data);
   if(duplicate){notice.textContent='That artwork is already saved as '+duplicate.name+'.';return}
   const item={id:crypto.randomUUID().replaceAll('-','').slice(0,16),name:pictureName(picked.name),data,credit:''};
   const media=[...(p.media??[]),item],next={...p,media};
   if(original){
    item.originalId=original.id;
    if(p.backgrounds?.some(b=>b.id===original.id))item.sharedBackground=true;
    else next.backgrounds=[...p.backgrounds??[],original];
    validateBackgrounds(next)
   }
   api.checkSize(next);
   api.remember();p.media=media;if(original)p.backgrounds=next.backgrounds;
   api.changed();await render();notice.textContent=item.name+' added. Choose Use as prop to place it with the characters.'
  }catch(e){notice.textContent=e instanceof Error?e.message:String(e)}
 };
}

export function brandPanel(api){
 const dialog=id('brandDialog'),notice=id('brandNotice'),keys=['Name','Primary','Accent','Ink','Paper'];
 function values(){const value=Object.fromEntries(keys.map(k=>[k.toLowerCase(),id('brand'+k).value]));const logoId=id('brandLogo').value;if(logoId)value.logoId=logoId;return value}
 function preview(){
  const b=values(),box=id('brandPreview');
  box.style.background=b.paper;box.style.color=b.ink;id('brandPreviewName').textContent=b.name||'My lessons';
  box.querySelector('button').style.background=b.primary;box.querySelector('button').style.color=b.paper;
  notice.textContent=brandIssues(b).join(' ')
 }
 function load(value={}){
  const b={...brandDefaults,...value};for(const k of keys)id('brand'+k).value=b[k.toLowerCase()];preview()
  const select=id('brandLogo');select.replaceChildren(new Option('No logo',''));
  for(const item of api.project().media||[])select.add(new Option(item.name,item.id));select.value=b.logoId||'';
 }
 id('openBrand').onclick=()=>{load(api.project().brand);dialog.showModal()};
 id('cancelBrand').onclick=()=>dialog.close();
 id('resetBrand').onclick=()=>load();
 for(const k of keys)id('brand'+k).oninput=preview;
 id('brandLogo').onchange=preview;
 id('applyBrand').onclick=()=>{
  const value=values(),issues=brandIssues(value);if(issues.length){notice.textContent=issues.join(' ');return}
  api.remember();api.project().brand=value;api.changed(true);dialog.close()
 }
}
