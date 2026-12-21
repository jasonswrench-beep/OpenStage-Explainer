import {extraGestures,validRig} from "./animated.js";
import {rangeFor,clamp} from './intervals.js';
export const motions=['None','Fade','Rise','Slide left','Slide right','Pop'];
export const mouthModes=['Natural','Subtle','Expressive','Closed'];
export const motionOK=c=>['host','guest'].every(k=>validRig(c[k+'Rig'])&&(c[k+'Gesture']===undefined||gestures.includes(c[k+'Gesture'])||extraGestures.includes(c[k+'Gesture']))&&
 (c[k+'Point']===undefined||typeof c[k+'Point']==='string'&&/^prop[0-5]$/.test(c[k+'Point']))&&
 ['In','Out'].every(dir=>c[k+dir]===undefined||motions.includes(c[k+dir])))&&
 (c.lip===undefined||mouthModes.includes(c.lip))&&
 (c.lag===undefined||[-160,-80,0,80,160].includes(c.lag));
export function shape(c,k,time,still){
 const [start,end]=rangeFor(c,k);
 const dur=Math.min((end-start)/2,({Quick:220,Normal:420,Gentle:680})[c.speed||'Normal']);
 const entry=time-start<=end-time;
 const preset=c[k+(entry?'In':'Out')];
 const u=clamp((entry?time-start:end-time)/dur,0,1),ease=1-(1-u)**3;
 const r={x:0,y:0,alpha:1,scale:1};
 if(still||!preset||preset==='None'||u===1)return r;
 r.alpha=u*u*(3-2*u);
 if(preset==='Rise')r.y=55*(1-ease);
 if(preset.startsWith('Slide'))r.x=(preset==='Slide left'?1:-1)*120*(1-ease);
 if(preset==='Pop')r.scale=.65+.35*ease+.09*Math.sin(Math.PI*u);
 return r;
}
export function strength(c,x){
 return Math.min(1,x*({Natural:1,Subtle:.56,Expressive:1.55,Closed:0}[c.lip||'Natural']));
}

export const gestures=['Default','Wave','Nod','Shake head','Present','Ask','Agree','Point to board','Listen and nod'];
export function gestureAt(c,k,time,still){
 const name=c[k+'Gesture'],[a,b]=rangeFor(c,k);
 if(!name||still||name==='Default'||extraGestures.includes(name))return {};
 const duration=Math.min((b-a)*.86,({Gentle:2550,Quick:1300,Normal:1900})[c.speed||'Normal']);
 const u=clamp((time-a-Math.min(320,(b-a)*.09))/duration,0,1);
 const blend=Math.sin(Math.PI*u)**2,cycle=Math.sin(u*4*Math.PI);
 if(name==='Point to board'){
  const reach=clamp(u*5,0,1)*clamp((1-u)*4,0,1);
  return {arm:reach,reach:91,height:-73,angle:-.25,tilt:-.06*reach,point:reach>.2?1:0}
 }
 if(name==='Listen and nod')return {tilt:.12*cycle*blend,drop:4*cycle*blend,turn:2*blend,smile:.34*blend};
 if(name==='Nod')return {tilt:.18*cycle*blend,drop:6*cycle*blend};
 if(name==='Shake head')return {turn:9*cycle*blend,tilt:.06*cycle*blend};
 if(name==='Agree')return {tilt:.21*blend,drop:6*blend,smile:blend};
 if(name==='Ask')return {tilt:-.18*blend,brow:5*blend,arm:blend,angle:-.78};
 if(name==='Wave')return {arm:blend,angle:-1.48+.29*cycle,tilt:.09*blend,smile:blend};
 return {arm:blend,angle:-.33,tilt:-.06*blend}
}
