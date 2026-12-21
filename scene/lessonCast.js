import {design,people} from './design.js';
import {displayName,validLook} from './look.js';

const key=name=>name.trim().toLowerCase();
const visibleRoles=d=>d.layout==='Workplace dialogue'?['host','guest']:d.layout==='Definition'?['host']:[];

export function validCastAssignments(items){
 if(items===undefined)return true;
 return Array.isArray(items)&&items.length<=32&&items.every(item=>{
  return item&&typeof item.name==='string'&&item.name.trim()&&item.name.length<=28&&
   (item.voice===undefined||typeof item.voice==='string'&&item.voice.length>0&&item.voice.length<=2048)&&
   (item.design===undefined||item.design&&people.includes(item.design.person)&&!!item.design.look?.name&&validLook(item.design.look))&&
   (item.voice!==undefined||item.design!==undefined);
 })&&new Set(items.map(item=>key(item.name))).size===items.length;
}

export function castName(card,index){
 const d=design(card,index),roles=visibleRoles(d);
 const first=card.turns?.findLast(([at])=>at===0)?.[1]||d.speaker;
 if(!roles.length||first==='Off'||card.turns?.some(([at,role])=>at>0&&at<(card.ms??Infinity)&&role!=='Off'&&role!==first))return;
 return displayName(card,d,roles.length>1&&first==='Right'?'guest':'host');
}

export function castVoice(card,index,items){
 const name=castName(card,index);
 return name&&items?.find(item=>key(name)===key(item.name))?.voice;
}

export function castScenes(cards){
 const names=new Map();
 for(const [i,card] of cards.entries()){
  const d=design(card,i);
  for(const role of visibleRoles(d)){
   const name=displayName(card,d,role);
   const current=names.get(key(name));
   if(current)current.scenes.add(i);
   else names.set(key(name),{name,scenes:new Set([i])});
  }
 }
 return Array.from(names.values(),item=>({name:item.name,scenes:item.scenes.size}));
}

export function applyCastLook(card,index,items){
 if(!items?.length)return false;
 const d=design(card,index);
 let applied=false;
 for(const role of visibleRoles(d)){
  const name=displayName(card,d,role),saved=items.find(item=>key(item.name)===key(name))?.design;
  if(saved){
   card[role]=saved.person;card[role+'Look']={...saved.look,name};applied=true;
  }
 }
 return applied;
}
