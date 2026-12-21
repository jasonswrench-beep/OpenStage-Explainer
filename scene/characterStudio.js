import {isAnimated,animatedCollection,choicesFor,equipment,portraitWhenVisible,prepareActor,wireMotion,settingsFor,sceneRig,castRig} from "./animated.js";
import {isClassic} from './classicActor.js';
import {actor,palette,characterDefaults} from './cast.js';
import {design,people} from './design.js';
import {choose} from './director.js';
import {haircuts,outfits} from './look.js';
import {castCollections,characterProfile,characterSearchTerms} from './characterCatalog.js';

export function portrait(canvas,person,look,scale,style){
 if(portraitWhenVisible(canvas,person))return;
 const ctx=canvas.getContext('2d');
 ctx.clearRect(0,0,canvas.width,canvas.height);
 ctx.save();
 ctx.translate(canvas.width/2,canvas.height*.80);
 ctx.scale(scale,scale);
 actor(ctx,person,'Listen',0,0,look,{},style);
 ctx.restore();
}

export function characterStudio(api){
 const byId=id=>document.getElementById(id);
 const dialog=byId('characterStudio'),role=byId('characterRole'),saved=byId('characterSaved');
 const name=byId('characterName'),hair=byId('characterHair'),outfit=byId('characterOutfit');
 const save=byId('characterSave'),notice=byId('characterNotice'),apply=byId('applyCharacter');
 const filter=byId('characterFilter'),query=byId('characterSearch'),device=byId('characterDevice');
 const colors=['skin','hair','shirt','accent'].map(key=>[key,byId('characterColor-'+key)]);
 const accessories=['glasses','beard','earrings'].map(key=>[key,byId('character-'+key)]);
 const motion=wireMotion(dialog,notice);
 const animatedFilter=byId('animatedFilter');
 const animatedGroup=String(castCollections.indexOf(animatedCollection));
 animatedFilter.onclick=()=>{
  filter.value=filter.value===animatedGroup?'':animatedGroup;
  query.value='';filterCast();
 };
 let card,index,drafts,choices;
 for(const style of haircuts)hair.add(new Option(style));
 for(const style of outfits)outfit.add(new Option(style));
 for(const [i,group] of castCollections.entries())filter.add(new Option(group,String(i)));
 const tiles=people.map(person=>{
  const tile=document.createElement('button'),canvas=document.createElement('canvas');
  tile.type='button';tile.className='characterTile';canvas.width=76;canvas.height=76;
  canvas.setAttribute('aria-hidden','true');portrait(canvas,person,{},.32);
  tile.append(canvas,person);
  if(characterProfile(person).role){
   const description=document.createElement('small');description.textContent=characterProfile(person).role;tile.append(description);
  }
  tile.onclick=()=>{
   const old=drafts[role.value];
   drafts[role.value]={person,gesture:old.gesture,rig:old.person===person?old.rig:castRig(old.rig),look:{name:old.look.name===old.person?person:old.look.name}};
   saved.selectedIndex=0;setControls();
  };
  byId('characterChoices').append(tile);
  return {tile,canvas};
 });
 const active=()=>drafts[role.value];
 function preview(){
  const {person,look}=active();
  if(!isAnimated(person))portrait(byId('characterPreview'),person,look,1.10,api.project().characterStyle);
  for(const [i,{tile}] of tiles.entries())tile.setAttribute('aria-pressed',String(people[i]===person));
 }
 function setControls(){
  const {person,look}=active(),values=palette(person,look),defaults=characterDefaults(person);
  name.value=look.name??person;
  const fixed=isClassic(person)||isAnimated(person);
  motion(active(),card.ms+(card.hold||0),!!card.blocking?.[role.value+"Trip"]);
  for(const control of [hair,outfit,...colors.map(([,field])=>field),...accessories.map(([,field])=>field)])control.disabled=fixed;
  byId('classicCastNote').hidden=!isClassic(person);
  hair.value=look.haircut??haircuts[0];outfit.value=look.outfit??defaults.outfit;
  colors.forEach(([,control],i)=>control.value=values[i]);
  for(const [key,control] of accessories)control.checked=look[key]??defaults[key];
  preview();
 }
 function filterCast(){
  animatedFilter.setAttribute('aria-pressed',String(filter.value===animatedGroup));
  byId('characterChoices').scrollTop=0;
  const words=query.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  for(const [i,{tile}] of tiles.entries()){
   const person=people[i],profile=characterProfile(person);
   tile.hidden=(!!filter.value&&!profile.groups.includes(Number(filter.value)))||!words.every(word=>characterSearchTerms(person).includes(word));
  }
  byId('characterSearchEmpty').hidden=tiles.some(({tile})=>!tile.hidden);
 }
 filter.onchange=query.oninput=filterCast;
 byId('openCharacterStudio').onclick=()=>{
  index=api.current();if(index<0)return;
  card=api.project().cards[index];
  const setup=design(card,index);
  drafts=Object.fromEntries(['host','guest'].map(key=>{
   const person=setup[key],look=structuredClone(card[key+'Look']??{name:person});
   return [key,{person,look,gesture:card[key+'Gesture'],rig:structuredClone(sceneRig(card,key))}];
  }));
  role.value='host';save.checked=false;device.checked=false;notice.textContent='';
  filter.value=isAnimated(active().person)?animatedGroup:'';query.value='';filterCast();
  for(const [i,{canvas}] of tiles.entries())portrait(canvas,people[i],{},.32,api.project().characterStyle);
  saved.replaceChildren(new Option('Choose a saved character',''));
  choices=[];
  for(const [title,items] of [['This lesson',api.project().castList??[]],['On this device',api.deviceCast()]]){
   if(!items.length)continue;
   const group=document.createElement('optgroup');group.label=title;saved.append(group);
   for(const item of items){group.append(new Option(item.look.name,String(choices.length)));choices.push(item)}
  }
  setControls();api.pause();dialog.showModal();
 };
 role.onchange=()=>{saved.selectedIndex=0;setControls()};
 saved.onchange=()=>{
  if(!saved.value)return;
  drafts[role.value]={...structuredClone(choices[Number(saved.value)]),gesture:active().gesture,rig:castRig(active().rig,choices[Number(saved.value)].look)};
  setControls();
 };
 name.oninput=()=>{active().look.name=name.value};
 hair.onchange=()=>{active().look.haircut=hair.value;preview()};
 outfit.onchange=()=>{active().look.outfit=outfit.value;preview()};
 for(const [key,control] of colors)control.oninput=()=>{active().look[key]=control.value;preview()};
 for(const [key,control] of accessories)control.onchange=()=>{active().look[key]=control.checked;preview()};
 byId('cancelCharacter').onclick=()=>dialog.close();
 apply.onclick=async()=>{
  try{
   const {person,look}=active(),key=role.value,draft=structuredClone(card);
   const character={person,look:{...look,name:name.value.trim()||person}};
   choose(draft,index,'Characters',person,key);
   draft[key+'Look']=character.look;
   delete draft[key+'Rig'];
   if(isAnimated(person)){
    const values=settingsFor(person,active().rig);
    delete character.look.eyeStyle;
    if(values?.eyeStyle){
     character.look.eyeStyle=values.eyeStyle;
     delete values.eyeStyle;
    }
    if(values&&Object.keys(values).length)draft[key+'Rig']=values;
    const movements=choicesFor(person,values?.view);
    draft[key+'Gesture']=movements.includes(active().gesture)?active().gesture:'Default';
    if(!active().gesture&&draft.pose==='Point'&&movements.includes('Point to board'))draft[key+'Gesture']='Point to board';
   }else if(isAnimated(design(card,index)[key]))delete draft[key+'Gesture'];
   let cast=api.project().castList;
   if(save.checked||device.checked){
    cast=[...cast??[]];
    const existing=cast.findIndex(item=>item.look.name.toLowerCase()===character.look.name.toLowerCase());
    if(existing<0&&cast.length>=32)throw Error('My Cast is full. Remove a saved character first.');
    cast[existing>=0?existing:cast.length]=character;
   }
   if(isAnimated(person)){
    dialog.inert=true;
    try{await prepareActor(person,draft[key+'Rig']?.view)}finally{dialog.inert=false}
    if(!dialog.open)return;
   }
   api.commit(draft,cast,device.checked?character:undefined,index,card);dialog.close();
  }catch(error){notice.textContent=error.message}
 };
}
