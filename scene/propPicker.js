import {assetId} from './assetHistory.js';
import {wireChoices} from './firstUse.js';
import {props} from './props.js';
import {layerOf} from './propMotion.js';
import {illustrations,matchesProp,normalizeTerms,propGroups,propURL} from './propCatalog.js';
import {illustrationDraft,loadIllustration} from './propLibrary.js';

const byId=id=>document.getElementById(id);
const classic=props.map(name=>({name,group:'Classic tools'}));
const all=[...illustrations,...classic];
export const keyOf=entry=>assetId('Props',entry.no?'OS-'+entry.no:entry.name);
export const roomOf=entry=>window.openStageLocations?.[entry.room-1];
export function illustrationTile(entry){
 const image=new Image();
 image.alt='';image.decoding='async';image.loading='lazy';image.src=propURL(entry.no,'png');
 return image;
}

export function propPicker(api,catalog,classicPreview,chooseClassic,commit){
 const modal=byId('propDialog'),grid=byId('propGrid'),search=byId('propSearch'),category=byId('propCategory');
 const apply=byId('propApply'),status=byId('propStatus'),scale=byId('propScale'),star=byId('propStar');
 const shot=byId('propShot'),art=byId('propAlone'),blank=byId('propPlaceholder');
 const syncTab=wireChoices(grid,search,true);
 const tabs=Array.from(byId('propScope').children);
 let scope='all',opened,selected,preview,revision=0,saving=false,sceneMode=true,results=[];
 let resized=false;
 const put=(id,value)=>{byId(id).textContent=value};
 const roomMatch=e=>!!e.no&&!!opened.card.background&&roomOf(e)?.id===opened.card.background.id;
 const valid=token=>token===revision&&modal.open&&api.samePropScene(opened);
 const image=e=>e.no?illustrationTile(e):classicPreview(e.name);
 category.add(new Option('All categories',''));
 category.add(new Option('Illustrated props','illustrations'));
 for(const group of [...propGroups,'Classic tools'])category.add(new Option(group,group));
 function favorite(){
  const on=!!selected&&catalog.favorite(keyOf(selected));
  star.setAttribute('aria-pressed',String(on));
  star.setAttribute('aria-label',selected?'Favorite '+selected.name:'Favorite this prop');
  star.textContent=on?'★ Saved':'☆ Favorite';
  star.disabled=!selected;
 }
 function showMode(){
  byId('propInScene').setAttribute('aria-pressed',String(sceneMode));
  byId('propOnOwn').setAttribute('aria-pressed',String(!sceneMode));
  shot.hidden=!sceneMode||!preview;
  art.hidden=sceneMode||!selected;
  blank.hidden=!shot.hidden||!art.hidden;
 }
 function paint(){
  if(!preview)return;
  preview.prop.size=scale.valueAsNumber;
  put('propScaleValue',scale.value+'%');
  api.paintProps(shot,preview.next);
  shot.setAttribute('aria-label',selected.name+' in scene '+(opened.index+1));
  showMode();
 }
 function message(text,problem=false){
  status.textContent=text;
  status.classList.toggle('problem',problem);
 }
 function reset(){
  preview=null;resized=false;apply.disabled=true;
  byId('propAdjust').hidden=true;
  message('');art.replaceChildren();
  put('propGroup','');put('propName','');put('propHint','');
 }
 async function draft(entry,full){
  const {project,index}=opened;
  if(entry.no){
   const asset=await loadIllustration(project,entry,full);
   return illustrationDraft(project,index,entry,asset,960*shot.height/shot.width);
  }
  const card=structuredClone(opened.card);
  const prop=chooseClassic(card,index,entry.name);
  const next={...project,cards:project.cards.with(index,card)};
  return {next,prop};
 }
 async function select(entry){
  if(saving)return;
  const token=++revision;
  selected=entry;reset();favorite();
  for(const [i,tile] of Array.from(grid.children).entries())tile.setAttribute('aria-pressed',String(results[i]===entry));
  syncTab();
  blank.textContent=entry?'Loading preview…':'Choose a prop to preview it.';
  showMode();
  if(!entry)return;
  const detail=image(entry);
  if(entry.no)detail.loading='eager';
  art.append(detail);
  put('propGroup',entry.no?entry.group+' · '+entry.no:'Classic tools');
  put('propName',entry.name);
  const full=(opened.card.blocking?.props?.length||0)>=6;
  if(full){
   blank.textContent='Six props on stage';
   message('Remove a prop in Stage before adding another.',true);
   return;
  }
  try{
   const prepared=await draft(entry,false);
   if(!valid(token))return;
   preview=prepared;
   const p=preview.prop;
   const hint=entry.no?layerOf(p)+(p.lift?' · Lift '+p.lift+'%':'')+' · '+(roomOf(entry)?.name||entry.group):
     (p.panel&&p.panel!=='Stage'?'Pinned to the '+p.panel.toLowerCase()+' panel':'Adjust color and position in Stage.');
   put('propHint',hint);
   byId('propAdjust').hidden=!!p.panel&&p.panel!=='Stage';
   scale.min=entry.no?'10':'50';scale.max=entry.no?'250':'145';scale.value=String(p.size);
   paint();apply.disabled=false;
   if(opened.card.layout!==prepared.next.cards[opened.index].layout)message('Adding this prop switches the scene to a presenter layout.');
   else if(entry.place==='tabletop'&&!p.lift)message('Add a desk or counter first to place this on top.');
   else if(entry.no&&opened.card.blocking?.shot&&opened.card.blocking.shot!=='Wide')
    message('This keeps the current camera. Choose Wide in Stage to see the whole set.');
  }catch(e){
   if(!valid(token))return;
   preview=null;showMode();blank.textContent='Preview unavailable';message(e.message,true);
  }
 }
 function filter(preferred){
  if(saving)return;
  const text=search.value,choice=category.value,query=normalizeTerms(text).split(' ');
  results=all.filter(e=>{
   if(!catalog.matches(keyOf(e),scope))return false;
   if(choice&&(choice==='illustrations'?!e.no:e.group!==choice))return false;
   return e.no?matchesProp(e,text,roomOf(e)?.name):query.every(w=>normalizeTerms('classic tools props '+e.name).includes(w));
  });
  if(scope==='recent')results.sort((a,b)=>catalog.recentIndex(keyOf(a))-catalog.recentIndex(keyOf(b)));
  else results.sort((a,b)=>Number(roomMatch(b))-Number(roomMatch(a)));
  for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.scope===scope));
  grid.replaceChildren(...results.map(entry=>{
   const tile=document.createElement('button'),name=document.createElement('span');
   tile.type='button';name.textContent=entry.name;tile.dataset.prop=entry.no||entry.name;
   tile.setAttribute('aria-label',entry.name);
   tile.append(image(entry),name);
   tile.onclick=()=>{if(entry!==selected)void select(entry)};
   return tile;
  }));
  grid.hidden=!results.length;byId('propEmpty').hidden=!!results.length;
  put('propEmptyTitle',scope==='favorites'&&!choice&&!text?'No favorites yet':scope==='recent'&&!choice&&!text?'No recent props':'No matching props');
  put('propCount',results.length+(results.length===1?' prop':' props'));
  const item=results.includes(preferred)?preferred:results[0];
  void select(item);
  grid.scrollTop=0;
  if(item&&preferred===item)grid.children[results.indexOf(item)].scrollIntoView({block:'nearest'});
 }
 function open(initial){
  if(modal.open||saving)return;
  opened=api.beginProps();
  if(!opened)return;
  const board=byId('board');
  shot.width=board.width;shot.height=board.height;
  const count=opened.card.blocking?.props?.length||0;
  put('propScene','Scene '+(opened.index+1)+' · '+count+' of 6 props on stage');
  search.value='';category.value='';scope='all';sceneMode=true;
  modal.showModal();
  filter(initial);
  search.focus({preventScroll:true});
 }
 function cancel(){
  ++revision;
  modal.close();
  opened=selected=preview=undefined;
  grid.replaceChildren();art.replaceChildren();
 }
 search.oninput=()=>filter();
 category.onchange=()=>filter();
 for(const tab of tabs)tab.onclick=()=>{scope=tab.dataset.scope;filter()};
 byId('propReset').onclick=()=>{scope='all';search.value=category.value='';filter();search.focus()};
 byId('propClose').onclick=()=>{if(!saving)cancel()};
 modal.oncancel=e=>{e.preventDefault();if(!saving)cancel()};
 byId('propMyMedia').onclick=()=>{if(!saving){cancel();byId('openMedia').click()}};
 byId('propOnOwn').onclick=()=>{sceneMode=false;showMode()};
 byId('propInScene').onclick=()=>{sceneMode=true;showMode()};
 scale.oninput=()=>{resized=true;sceneMode=true;paint()};
 star.onclick=()=>{
  if(!selected||saving)return;
  catalog.toggle(keyOf(selected));
  if(scope==='favorites')filter();else favorite();
  api.syncProps();
 };
 search.onkeydown=e=>{
  if((e.key==='ArrowDown'||e.key==='Enter')&&!e.ctrlKey&&!e.metaKey&&results.length){
   e.preventDefault();grid.querySelector('button[aria-pressed=true]')?.focus();
  }
 };
 grid.onfocusin=e=>{
  const item=results[Array.from(grid.children).indexOf(e.target)];
  if(item&&item!==selected)void select(item);
 };
 modal.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.repeat){e.preventDefault();apply.click()}
 });
 apply.onclick=async()=>{
  if(!selected||saving||!preview||!valid(revision))return;
  const token=revision,entry=selected;
  saving=true;apply.disabled=true;
  modal.querySelector('.propLayout').inert=true;
  byId('propClose').disabled=true;
  message('Adding '+entry.name+'…');
  let result;
  try{
   result=entry.no?await draft(entry,true):preview;
   if(!valid(token))throw Error('The scene changed. Reopen the prop library.');
   if(resized)result.prop.size=scale.valueAsNumber;
   api.checkProps(result.next);
  }catch(e){
   apply.disabled=false;message(e.message,true);return;
  }finally{
   saving=false;modal.querySelector('.propLayout').inert=false;
   byId('propClose').disabled=false;
  }
  cancel();
  commit(result);
  catalog.used(keyOf(entry));
 };
 return open;
}
