// Evaluate the performance from scene time. No mutable animation state, so
// scrubbing, playing from the middle and export all agree.
import {clamp,visible} from './intervals.js';
export const responses=['No added motion','Attentive','Nod','Double nod','Curious tilt'];
export const moves=['Push to speaker','Reveal both','Pan to listener','Pan to speaker','Follow dialogue'];
export const forLayout=(shots,duo,selected)=>duo?shots:shots.filter(s=>
  !moves.includes(s)||s===moves[0]||s===selected);
export const validResponse=c=>(c.interaction===undefined||responses.slice(1).includes(c.interaction))&&
  (c.reactionWord===undefined||Number.isSafeInteger(c.reactionWord)&&c.reactionWord>=0&&c.reactionWord<300000);
const sat=x=>clamp(x,0,1);
function ease(x){
  const u=sat(x);
  return u*u*u*(10+u*(-15+6*u));
}
const peak=(x,up,down)=>ease(1-Math.abs(x)/(x<0?up:down));
export function eventAt(card,index){
  const aligned=card.alignment;
  const marks=aligned?.take===card.take&&aligned?.text===card.text?aligned?.starts:card.marks;
  return Number.isInteger(index)?marks?.[index]:undefined;
}

// Keep a chosen hand gesture with its speaker when one take contains several
// voices. Returning to neutral before each handoff avoids two raised hands.
function speakerKey(card){
  if(card.speaker)return card.speaker;
  return card.art==='Listen'||card.voiceId==='avatar:am_michael'?'Right':'Left';
}
export function turnGesture(card,role,time){
  const turns=card.turns||[];
  const i=turns.findLastIndex(e=>e[0]<=time);
  const who=turns[i]?.[1]??speakerKey(card);
  if(who==='Off'||(who==='Left')!==(role==='host'))return 0;
  const start=turns[i]?.[0]??0,end=Math.min(card.ms||2200,turns[i+1]?.[0]??Infinity);
  return sat(Math.min(time-start,end-time)/clamp((end-start)*.29,100,620));
}

export function response(card,role,time,still){
  if(!card.interaction||still||time<0)return;
  const end=card.ms||2200;
  if(time>=end||!visible(card,'host',time)||!visible(card,'guest',time))return;
  const turns=card.turns||[];
  const index=turns.findLastIndex(e=>e[0]<=time);
  const who=turns[index]?.[1]??speakerKey(card);
  if(who==='Off'||(who==='Left')===(role==='host'))return;
  const start=turns[index]?.[0]||0,stop=Math.min(end,turns[index+1]?.[0]??end);
  const span=stop-start;
  if(span<280)return;
  const when=eventAt(card,card.reactionWord);
  // A word cue triggers only the listener in that turn. Stale word indices
  // revert to automatic timing if the narration has been shortened.
  if(when!==undefined&&(when<start||when>=stop))return;
  const kind=card.interaction;
  const second=kind==='Double nod';
  const slow=kind==='Curious tilt';
  const attentive=kind==='Attentive';
  const scale=Math.min(1,span/(second?1380:slow?1470:1020));
  const at=when===undefined?start+span*(second?.55:slow?.61:.73):
    clamp(when+190*scale,start+215*scale,stop-(second?615:170)*scale);
  const profile=ms=>{
    const t=(ms-at)/scale;
    const envelope=ease((ms-start)/(175*scale))*ease((stop-ms)/(180*scale));
    const dip=u=>peak(u,218,285)-.14*peak(u+222,168,147)-.09*peak(u-258,123,182);
    const lean=peak(t+66,506,680);
    let nod=dip(t)+(second?.71*dip(t-434):0);
    let tilt=0;
    if(slow){tilt=5.6*lean;nod=.18*nod}
    else if(attentive){tilt=1.9*lean;nod*=.64}
    return {nod:envelope*nod,tilt:envelope*tilt};
  };
  const now=profile(time),lag=profile(time-128);
  const gaze=peak(time-at+222*scale,180*scale,240*scale);
  return {...now,lag,gaze:1-(slow?.42:.2)*gaze};
}

export function splitResponse(original,part,cut,second){
  if(original.reactionWord===undefined)return;
  const at=eventAt(original,original.reactionWord);
  if(at===undefined){delete part.reactionWord;return}
  if((at>=cut)!==second){delete part.reactionWord;delete part.interaction;return}
  if(second)part.reactionWord=Math.max(0,original.reactionWord-
    (original.marks||[]).filter(ms=>ms<cut).length);
}

// Interpolate the actual crop rectangles, including their dimensions. This
// keeps the corners inside the set throughout the move and along a walk.
function blend(a,b,u){
  return {x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:1/((1-u)/a.z+u/b.z)};
}
function speakerAt(card,at,defaultRole){
  const turn=card.turns?.findLast(([t,who])=>t<=at&&who!=='Off');
  return (turn?turn[1]==='Left':defaultRole==='host')?'host':'guest';
}
const other=k=>k==='host'?'guest':'host';
export function movingCamera(shot,d,p,W,local,card,still,equipment){
  const {s,start,length}=shot;
  if(!moves.includes(s.shot))return;
  const duo=d.layout==='Workplace dialogue';
  const wide={x:0,y:0,z:1};
  const roles=duo?['host','guest']:['host'];
  const person=k=>{
    const a=p[k];
    const height=equipment(d[k])==='wheelchair'?.76:1;
    return {...a,top:a.y-348*a.size*height,unit:a.size*height};
  };
  const players=roles.map(person);
  const frame=(z,cx,top,pad)=>({
    z,x:clamp(cx-W/(2*z),0,W-W/z),y:clamp(top-pad/z,0,300-300/z)
  });
  const left=Math.min(...players.map(a=>a.x-a.size*125));
  const right=Math.max(...players.map(a=>a.x+a.size*125));
  const top=Math.min(...players.map(a=>a.top));
  const pair=frame(clamp(Math.min(W/(right-left),244/Math.max(...players.map(a=>a.y-top)),1.42),1,3.6),
                   (left+right)/2,top,24);
  const close=k=>{
    const a=person(k);
    const z=clamp(Math.min(300/(215*a.unit),W/(210*a.size)),1,3.45);
    // Give the speaking character room to look towards their partner.
    const gap=duo?p[other(k)].x-a.x:0;
    const lead=Math.sign(gap)*Math.min(Math.abs(gap)*.21,W/z*.105);
    return frame(z,a.x+lead,a.top,32);
  };
  const mode=duo?s.shot:moves[0];
  const fallback=speakerKey(card)==='Right'?'guest':'host';
  const initial=duo?(s.focus==='speaker'?speakerAt(card,start,fallback):s.focus):'host';
  if(still)local=start;
  const t=sat((local-start)/length);
  const finish=close(initial);
  // Travel through a looser crop at mid-pan to avoid lingering on an empty
  // wall between widely separated players. Use a shorter arc for near marks.
  const pan=(a,b,u)=>{
    const center=blend(a,b,u);
    const distance=Math.abs(p.host.x-p.guest.x)/W;
    const widen=sat((distance-.28)/.35)*.66*(4*u*(1-u))**2;
    return blend(center,pair,widen);
  };
  if(mode==='Push to speaker')return blend(duo?pair:wide,finish,ease((t-.08)/.8));
  if(mode==='Reveal both')return blend(finish,pair,ease((t-.1)/.74));
  if(mode==='Pan to listener')return pan(finish,close(other(initial)),ease((t-.24)/.51));
  if(mode==='Pan to speaker')return pan(close(other(initial)),finish,ease((t-.11)/.5));
  // Follow a change in voice without a hard cut, even for rapid replies.
  let role=initial,current=finish;
  for(const [at,who] of card.turns||[]){
    if(at<=start||who==='Off')continue;
    if(at>local)break;
    const next=who==='Right'?'guest':'host';
    if(next===role)continue;
    const following=card.turns.find(([t,v])=>t>at&&v!==who&&v!=='Off');
    const room=Math.min(start+length,following?.[0]??Infinity)-at;
    const u=ease((local-at)/Math.min(950,Math.max(1,room*.88)));
    if(u<1)return pan(current,close(next),u);
    current=close(next);role=next;
  }
  return current;
}
