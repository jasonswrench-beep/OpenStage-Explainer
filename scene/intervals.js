import {maxMs} from "./duration.js";
// Scene-local milliseconds. An omitted end follows the end of the scene.
export const span=c=>Math.max(1,Math.round((c.ms||2200)+(c.hold||0)));
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export function validTiming(c){
 const x=c.intervals;
 return (c.bookmarks===undefined||Array.isArray(c.bookmarks)&&c.bookmarks.length<=32&&c.bookmarks.every(b=>b&&typeof b.name==="string"&&b.name.length<=36&&Number.isInteger(b.at)&&b.at>=0&&b.at<=maxMs))&&
 (c.chime===undefined||['Bell','Click'].includes(c.chime))&&
 (x===undefined||(x&&typeof x==='object'&&!Array.isArray(x)&&Object.entries(x).every(([id,r])=>
 /^(host|guest|desk|room|art|item[012]|heading|fx|sound|overlay|motionClip|prop[0-5]|note[0-5])$/.test(id)&&Array.isArray(r)&&r.length===2&&Number.isInteger(r[0])&&r[0]>=0&&r[0]<maxMs&&(r[1]===null||Number.isInteger(r[1])&&r[1]>r[0]&&r[1]<=maxMs))));
}
export function rangeFor(c,k){
 const end=span(c),ms=c.ms||2200;
 const at=k==='fx'?Math.round(Math.min(650,ms*.3)):0;
 const def=k==='fx'?at+Math.round(Math.min(900,ms*.45)):k==='sound'?(c.chime==='Click'?120:500):end;
 const [a,b]=c.intervals?.[k]||[at,def];
 const start=clamp(a,0,Math.max(0,end-34));return [start,clamp(b??end,start+1,end)];
}
export function timingAnchors(c,cues,offset){
 const end=span(c),start=Math.round(offset);
 return [0,end,...cues.filter(cue=>cue.start>=start&&cue.start<start+end)
  .flatMap(cue=>[cue.start-start,cue.end-start]).filter(time=>time>=0&&time<=end)];
}
export function edgeAt(c,key,edge,time,anchors=[]){
 const end=span(c),[inTime,outTime]=rangeFor(c,key);
 const minimum=edge==='in'?0:inTime+1;
 const maximum=edge==='in'?Math.min(outTime-1,Math.max(0,end-34)):end;
 let at=Math.round(time),nearest=351;
 for(const value of anchors){
  const target=Math.round(value),distance=Math.abs(target-time);
  if(target>=minimum&&target<=maximum&&distance<nearest){at=target;nearest=distance}
 }
 if(!Number.isFinite(at)||at<minimum||at>maximum)return;
 return [edge==='in'?at:inTime,edge==='out'?(at===end?null:at):(outTime===end?null:outTime)];
}
export function visible(c,key,t){
 if(!c.intervals?.[key])return true;
 const [a,b]=rangeFor(c,key),time=clamp(t,0,span(c)-.001);
 return time+.00001>=a&&time+.00001<b;
}
export function addCue(out,c,rate){
 if(!c.chime)return out;
 const [a,b]=rangeFor(c,'sound'),start=Math.round(rate*a/1000),stop=Math.min(out.length,Math.round(rate*b/1000));
 const bell=c.chime==='Bell';
 for(let j=start;j<stop;j++){
  const s=(j-start)/rate,x=2*Math.PI*s;
  const tone=bell?Math.sin(x*660)+.32*Math.sin(x*990):Math.sin(x*1380);
  const env=Math.min(1,s*400,(stop-1-j)/rate*150)*Math.exp(-s*(bell?7:48));
  out[j]=clamp(out[j]+.115*tone*env,-1,1);
 }
 return out;
}
