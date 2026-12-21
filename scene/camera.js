import {maxMs} from "./duration.js";
import {moves,forLayout} from './directing.js';
export const shots=['Wide','Two-shot','Medium','Close-up','Push in','Pull back',...moves];
export const targets=['speaker','host','guest'];
export function validCuts(c){
 const list=c.cameras;
 return list===undefined||Array.isArray(list)&&list.length<=12&&list.every((entry,i)=>Array.isArray(entry)&&entry.length===3&&Number.isInteger(entry[0])&&entry[0]>=0&&entry[0]<maxMs&&(!i||list[i-1][0]<entry[0])&&shots.includes(entry[1])&&targets.includes(entry[2]))
}
export function resolveCamera(c,local){
 const i=c.cameras?.findLastIndex(([at])=>at<=local)??-1;
 const start=i>=0?c.cameras[i][0]:0;
 const end=c.cameras?.[i+1]?.[0]??(c.ms||2200)+(c.hold||0);
 const s=i<0?c.blocking:{...c.blocking,shot:c.cameras[i][1],focus:c.cameras[i][2]};
 return {s,start,length:Math.max(1,end-start)}
}
export function setCut(c,at,shot,focus){
 const list=c.cameras??=[],place=list.findIndex(e=>e[0]===at);
 if(place<0&&list.length>=12)return false;
 list[place<0?list.length:place]=[at,shot,focus];list.sort((a,b)=>a[0]-b[0]);return true
}
export function splitCamera(c,part,cut,second){
 if(!c.cameras?.length)return;
 part.cameras=c.cameras.filter(([at])=>second?at>cut:at<cut).map(([at,s,f])=>[second?at-cut:at,s,f]);
 if(second){
  const carry=c.cameras.findLast(([t])=>t<=cut);if(carry)part.cameras.unshift([0,carry[1],carry[2]])
 }
}
export function cameraTools(panel,card,api,names,duo,node,button,select,defaults){
 const labels=duo?['Speaker',...names.slice(0,2)]:['Speaker'];
 const at=()=>Math.max(0,Math.min(Math.round(api.local()),Math.round((card.ms||2200)+(card.hold||0))-1));
 const active=resolveCamera(card,at()).s||defaults();
 let shot=active.shot,focus=duo?active.focus:'speaker';
 const info=node('p','Pause where you want to change shots. The new view lasts until the next change.');
 info.setAttribute('role','status');
 panel.append(info,select('New shot',forLayout(shots,duo,shot),shot,v=>shot=v));
 if(duo)panel.append(select('Follow',labels,labels[targets.indexOf(focus)],v=>focus=targets[labels.indexOf(v)]));
 panel.append(button('Cut here',()=>{
  const t=at();
  if(card.cameras?.length>=12&&!card.cameras.some(e=>e[0]===t)){info.textContent='Remove one of the 12 shots first.';return}
  api.edit(c=>{c.blocking??=defaults();setCut(c,t,shot,focus)})
 }));
 for(const [i,[time,type,who]] of (card.cameras||[]).entries()){
  const title=(time/1000).toFixed(2)+' s · '+type+(duo?' · '+labels[targets.indexOf(who)]:'');
  const row=node('div'),remove=button('Remove',()=>api.edit(c=>c.cameras.splice(i,1)));
  remove.setAttribute('aria-label','Remove '+title);row.append(button(title,()=>api.seek(time)),remove);panel.append(row)
 }
 if(card.cameras?.length)panel.append(button('Clear shot changes',()=>api.edit(c=>delete c.cameras)),button('Replay scene',()=>document.getElementById('replayScene').click()))
}
