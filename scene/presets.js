import {people,design,validDesign} from './design.js';
import {displayName,validLook} from './look.js';
import {validSet,eligible,defaults} from './blocking.js';
import {motionOK} from './movement.js';
const keys=['hostRig','guestRig','hostGesture','guestGesture','hostPoint','guestPoint','layout','host','guest','speaker','place','pose','hostLook','guestLook','blocking','hostIn','hostOut','guestIn','guestOut','lip','lag','speed'];
export function capture(c,i){
 const d=design(c,i),s={};
 if(!eligible(d))throw Error('Choose a presenter or conversation first.');
 for(const k of keys)if((d[k]??c[k])!==undefined)s[k]=structuredClone(d[k]??c[k]);
 s.blocking??=defaults();
 return s;
}
export function validSetup(s){
 return s&&typeof s==='object'&&Object.keys(s).every(k=>keys.includes(k))&&eligible(s)&&validDesign(s)&&motionOK(s)&&validSet(s.blocking)&&validLook(s.hostLook)&&validLook(s.guestLook);
}
export function applySetup(c,s){
 if(!validSetup(s))throw Error('Choose a saved setup.');
 if(c.intervals)for(const key of Object.keys(c.intervals))if(key.startsWith('prop'))delete c.intervals[key];
 for(const k of keys){delete c[k];if(s[k]!==undefined)c[k]=structuredClone(s[k])}
}
// A saved setup knows who spoke when it was saved. The words and recording
// stay with the scene, so the same person must go on speaking, on whichever
// side the setup puts them.
export function reuseSetup(c,index,s){
 const before=design(c,index),duo=before.layout==='Workplace dialogue';
 const key=name=>name.trim().toLowerCase();
 const name=eligible(before)&&key(displayName(c,before,duo&&before.speaker==='Right'?'guest':'host'));
 applySetup(c,s);
 const after=design(c,index);
 if(!name||after.layout!=='Workplace dialogue')return;
 const sides=[['Left','host'],['Right','guest']].filter(([,role])=>key(displayName(c,after,role))===name);
 const side=sides.length===1?sides[0][0]:duo?before.speaker:after.speaker;
 c.speaker=side;
 if(c.turns)c.turns=c.turns.map(([at,who])=>[at,who==='Off'?who:!duo?side:
  side===before.speaker?who:who==='Left'?'Right':'Left']);
}
export function validShelf(list,cast){
 if(cast!==undefined&&(!Array.isArray(cast)||cast.length>32||!cast.every(item=>item&&Object.keys(item).every(k=>["person","look"].includes(k))&&people.includes(item.person)&&item.look?.name&&validLook(item.look))))return false;
 return list===undefined||Array.isArray(list)&&list.length<=24&&list.every(x=>x&&Object.keys(x).every(k=>["name","setup"].includes(k))&&typeof x.name==='string'&&x.name.length<=40&&validSetup(x.setup));
}
