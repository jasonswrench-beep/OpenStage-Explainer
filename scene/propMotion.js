import {clamp,rangeFor} from './intervals.js';
import {maxMs} from './duration.js';

export const reveals=['Still','Fade','Rise','Pop','Left','Right','Above','Below'];
export const durations=[200,320,600,1000,1500,2000];
const slide=effect=>['Left','Right','Above','Below'].includes(effect);
export const exitOf=p=>p.exit??p.reveal;
export const durationOf=p=>p.travelMs??(slide(p.reveal)||slide(exitOf(p))?600:320);
export const layerOf=p=>p.front?'In front of characters':p.behind?'Behind characters':'Use depth';
export const layers=['Use depth','Behind characters','In front of characters'];

export function validPropMotion(p){
 return typeof p.front==='boolean'&&(p.behind===undefined||typeof p.behind==='boolean'&&!(p.front&&p.behind))&&
  reveals.includes(p.reveal)&&(p.exit===undefined||reveals.includes(p.exit))&&
  (p.travelMs===undefined||durations.includes(p.travelMs))&&
  (p.trim===undefined||Array.isArray(p.trim)&&p.trim.length===2&&p.trim.every(n=>Number.isInteger(n)&&n>=0&&n<=maxMs))&&
  (p.lift===undefined||Number.isInteger(p.lift)&&p.lift>=0&&p.lift<=100)
}

// Keep the old single Appearance animation at both ends until either end is edited.
export function changeEffect(p,edge,effect){
 if(edge==='reveal'&&p.exit===undefined)p.exit=p.reveal;
 p[edge]=effect;delete p.trim
}
export function setRange(card,id,range){
 if(range)(card.intervals??={})[id]=range;
 else if(card.intervals)delete card.intervals[id];
 const prop=card.blocking?.props?.find(p=>p.id===id);
 if(prop)delete prop.trim
}
export function motionRange(card,p){
 const [a,b]=rangeFor(card,p.id);
 return p.trim?[a-p.trim[0],b+p.trim[1]]:[a,b]
}
export function holdTime(card,p){
 const [a,b]=rangeFor(card,p.id),[start,end]=motionRange(card,p);
 return clamp((start+end)/2,a,Math.max(a,b-1))
}
export function moving(card,p,t){
 const [a,b]=motionRange(card,p),ms=Math.min(durationOf(p),(b-a)/2);
 return (p.reveal!=='Still'&&t<a+ms)||(exitOf(p)!=='Still'&&t>b-ms)
}

// Coordinates are relative to the floor anchor. Clearing the whole silhouette,
// including its contact shadow, also works with a cropped or moving camera.
export function viewBounds(G,W,cam){
 const scale=G.w/W,pad=(G.h-300*scale)/2,zoom=scale*cam.z;
 return {left:cam.x,right:cam.x+G.w/zoom,top:cam.y-pad/zoom,bottom:cam.y+(G.h-pad)/zoom}
}
export function travelOffsets(bounds,x,y,halfWidth,above,below){
 return {
  Left:Math.min(0,bounds.left-x-halfWidth-2),
  Right:Math.max(0,bounds.right-x+halfWidth+2),
  Above:Math.min(0,bounds.top-y-below-2),
  Below:Math.max(0,bounds.bottom-y+above+2)
 }
}
export function propMotion(card,p,t,still,offsets){
 const [a,b]=motionRange(card,p);
 const entering=t-a<=b-t,effect=entering?p.reveal:exitOf(p);
 const u=still||effect==='Still'?1:clamp(Math.min(t-a,b-t)/Math.min(durationOf(p),(b-a)/2),0,1);
 if(slide(effect)){
  const distance=(offsets?.[effect]??0)*(1-u*u*(3-2*u));
  const vertical=effect==='Above'||effect==='Below';
  return {alpha:1,x:vertical?0:distance,y:vertical?distance:0,scale:1,shadow:vertical?u**3:1}
 }
 return {alpha:u,x:0,y:effect==='Rise'?28*(1-u)**2:0,scale:effect==='Pop'?1-.42*(1-u)**3+.06*Math.sin(u*Math.PI):1,shadow:1}
}
