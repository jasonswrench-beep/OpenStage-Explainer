import {applySceneCollection,sceneCollections,sceneCollection,sceneSearchTerms} from './sceneCollections.js';
import {design} from './design.js';
import {displayName} from './look.js';

export function sceneLibrary(api){
 const byId=id=>document.getElementById(id);
 const dialog=byId('sceneLibrary'),grid=byId('sceneCollectionChoices'),keep=byId('sceneKeepCast');
 const search=byId('sceneLibrarySearch'),canvas=byId('sceneLibraryPreview'),context=canvas.getContext('2d');
 const applied=byId('applySceneCollection'),message=byId('sceneLibraryNote');
 let current,selected,afterApply;
 const tiles=sceneCollections.map(scene=>{
  const button=document.createElement('button'),title=document.createElement('strong'),place=document.createElement('small');
  button.type='button';button.className='sceneCollectionTile';
  button.setAttribute('aria-label',scene.name);title.textContent=scene.name;place.textContent=scene.place;
  button.append(title,place);grid.append(button);
  button.onclick=()=>pick(scene);
  return {button,scene,terms:sceneSearchTerms(scene)};
 });
 function draft(){
  return applySceneCollection(structuredClone(current.card),current.index,selected.name,keep.checked);
 }
 function pick(scene){
  selected=scene;
  for(const tile of tiles)tile.button.setAttribute('aria-pressed',String(tile.scene===scene));
  const empty=!scene;
  applied.disabled=empty;keep.disabled=empty;canvas.hidden=empty;
  byId('sceneLibraryDetails').hidden=empty;
  if(empty)return;
  const staged=draft(),view=design(staged,current.index);
  const cast=[displayName(staged,view,'host')];
  if(view.layout==='Workplace dialogue')cast.push(displayName(staged,view,'guest'));
  byId('sceneLibrarySelected').textContent=scene.name;
  byId('sceneLibraryDescription').textContent=scene.description;
  byId('sceneLibraryCast').textContent=cast.join(' and ');
  api.render(staged,context,true)(current.local);
 }
 function filter(preferred){
  const words=search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const visible=[];
  for(const tile of tiles){
   tile.button.hidden=!words.every(word=>tile.terms.includes(word));
   if(!tile.button.hidden)visible.push(tile.scene)
  }
  byId('sceneLibraryEmpty').hidden=visible.length>0;
  pick(visible.includes(preferred)?preferred:visible[0]);
 }
 function open(name,callback){
  current=api.current();if(!current)return;
  api.pause();afterApply=callback;
  keep.checked=current.customCast;message.textContent='';
  search.value='';filter(sceneCollection(name));dialog.showModal();search.focus();
  if(name)tiles.find(tile=>tile.scene===selected)?.button.scrollIntoView({block:'nearest'})
 }
 search.oninput=()=>filter(selected);
 keep.onchange=()=>pick(selected);
 byId('openSceneLibrary').onclick=()=>open();
 byId('cancelSceneLibrary').onclick=()=>dialog.close();
 applied.onclick=()=>{
  try{
   if(!current||current.card!==api.current()?.card)throw Error('Open the library from the scene you want to change.');
   if(!selected)return;
   api.commit(draft(),selected.name+' applied. Undo is available.');
   afterApply?.();dialog.close();
  }catch(e){message.textContent=e.message}
 };
 return open;
}
