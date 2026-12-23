// Every cue is resolved from scene time. Scrubbing backwards, exporting and
// starting a rehearsal halfway through a turn all use the same footfalls.
import {maxMs} from './duration.js';
import {clamp,rangeFor,visible} from './intervals.js';
import {travel} from './travel.js';

export const facings=['Follow path','Face partner','Face audience','Face left','Face right','Face away'];
const roles=['host','guest'];
const validPercent=x=>Number.isFinite(x)&&x>=0&&x<=100;
export const validFacing=c=>roles.every(k=>{
  const mode=c[k+'Facing'],at=c[k+'TurnAt'],window=c[k+'Route'];
  return (mode===undefined||facings.includes(mode))&&(at===undefined||validPercent(at))&&
    (window===undefined||Array.isArray(window)&&[2,4].includes(window.length)&&
      window.every(n=>Number.isFinite(n)&&Math.abs(n)<=maxMs)&&window[0]<window[1]&&
      (window.length===2||validPercent(window[2])&&validPercent(window[3])&&window[2]<window[3]));
});
const sat=u=>clamp(u,0,1);
const smooth=u=>sat(u)**2*(3-2*sat(u));
const partner=k=>k==='host'?'guest':'host';
const angle={front:0,'three-quarter':1,profile:2,rear:4};
const view=a=>['front','three-quarter','profile',null,'rear'][Math.abs(a)];
const fixed={'Face audience':0,'Face left':-2,'Face right':2,'Face away':4};
const ms=(a,b,pct)=>a+(b-a)*pct/100;
export function pathAngle(n,m){
  const dx=m%3-n%3,dy=Math.floor(m/3)-Math.floor(n/3);
  if(!dx)return dy<0?4:0;
  return Math.sign(dx)*(dy>0?1:2);
}

// Decelerate into a double support pose. Both the body and the foot solver
// use the same phase, so the knees can bend without sliding a planted sole.
function phase(t,start,end){
  const x=sat((t-start)/(end-start)),r=Math.min(.2,220/(end-start));
  if(x<r)return x*x/(2*r*(1-r));
  if(x>1-r)return 1-(1-x)**2/(2*r*(1-r));
  return (x-r*.5)/(1-r);
}
function clock(c,k){
  const [a,b]=rangeFor(c,k),trip=c.blocking?.[k+'Trip'],win=c[k+'Route'];
  if(win)return win;
  if(!trip)return [a,b];
  const [dest,begin,end,first=0,last=1]=trip;
  if(last>first&&trip.length===5){
    const duration=(b-a)*(end-begin)/(100*(last-first));
    return [ms(a,b,begin)-first*duration,ms(a,b,end)+(1-last)*duration,0,100];
  }
  return [a,b,begin,end];
}
export function splitFacing(c,part,cut,second){
  for(const k of roles){
    if(!c[k+'Facing'])continue;
    const w=clock(c,k),offset=second?cut:0;
    part[k+'Route']=[w[0]-offset,w[1]-offset,...w.slice(2)];
    // A cut before the first step must keep its approach and starting view.
    if(c.blocking?.[k+'Trip']&&!part.blocking?.[k+'Trip'])
      part.blocking[k+'Trip']=[c.blocking[k+'Trip'][0],0,100,0,0];
    if(c.intervals?.[k]){
      const [a,b]=rangeFor(c,k);
      (part.intervals??={})[k]=[Math.max(0,a-offset),Math.max(1,b-offset)];
    }
  }
}

// One stop for each available drawing. Pass through front on a reversal
// and keep the same side of the body when turning to or from the back.
export function arc(from,to,side=1){
  if(from===to)return [from];
  const list=[-2,-1,0,1,2];
  if(from===4||to===4){
    const near=from===4?to:from;
    const sign=Math.sign(near)||side;
    const out=[0,sign,2*sign,4].slice(Math.abs(near));
    return from===4?out.reverse():out;
  }
  const route=list.slice(2+Math.min(from,to),3+Math.max(from,to));
  return from>to?route.reverse():route;
}
function turn(from,to,start,end,side,backtime=false){
  const steps=arc(from,to,side);
  const length=steps.length===1?0:Math.min(835,268+124*(steps.length-1));
  if(backtime)start=Math.max(start,end-length);
  else end=Math.min(end,start+length);
  return {steps,start,end};
}
function pose(event,t){
  const {steps,start,end}=event;
  if(t>=end||steps.length===1)return {angle:steps.at(-1)};
  if(t<start)return {angle:steps[0]};
  const u=sat((t-start)/(end-start)),n=steps.length-1;
  // Spend the middle of the step rotating, and leave a settling beat.
  const a=steps[0],b=steps[n];
  const direction=a===4?-Math.sign(steps[1]):b===4?Math.sign(steps[n-1]):Math.sign(b-a);
  const i=Math.round(n*sat((u-.15)/.7));
  return {angle:steps[i],pivot:{u,direction,duration:end-start}};
}
function facingAt(c,k,plan,duo,t,still,visibleOther){
  const self=plan[k],other=plan[partner(k)],mode=c[k+'Facing'];
  const {start,end,a,b,trip,from,to}=self;
  const sideAt=at=>duo?Math.sign(other.x(at)-self.x(at))||(k==='host'?1:-1):from.col===2?-1:1;
  const side=sideAt(a);
  const view0=c[k+'Rig']?.view||'front';
  const initial=view0==='rear'?4:angle[view0]*side;
  const path=trip?pathAngle(from.n,to.n):initial;
  const trigger=trip?end:ms(a,b,c[k+'TurnAt']??10);
  const follows=mode==='Face partner'&&duo;
  const aim=follows?sideAt(trigger):fixed[mode]??path;
  let now={angle:initial};
  if(!still){
    if(trip&&t<start)now=pose(turn(initial,path,a,start,side,true),t);
    else if(t<trigger)now={angle:path};
    else{
      now=pose(turn(path,aim,trigger,b,side),t);
      if(follows&&sideAt(t)!==aim){
        // Resolve when the partner went past. No history of previous frames.
        let lo=trigger,hi=t;
        for(let i=0;i<24;i++){
          const mid=(lo+hi)/2;
          if(sideAt(mid)===aim)lo=mid;else hi=mid;
        }
        now=pose(turn(aim,-aim,Math.round(hi),b,side),t);
      }
    }
  }
  const mirror=now.angle<0;
  const pivot=now.pivot;
  let gaze=duo&&visibleOther?Math.tanh((other.x(t)-self.x(t))/72):0;
  if(!still&&trip&&t>=start&&t<=end){
    const travelLook=smooth((t-start)/270)*smooth((end-t)/440);
    gaze+=((Math.sign(to.x-from.x)*.55)-gaze)*travelLook;
  }else if(!still&&t>=trigger&&!pivot&&!follows&&mode!=='Follow path'){
    gaze=Math.sign(aim)*.22;
  }
  if(pivot){
    const focus=smooth(pivot.u/.19)*smooth((1-pivot.u)/.39);
    gaze+=(pivot.direction*.96-gaze)*focus;
  }
  // Free both arms for balance while travelling. Keep one-handed cues
  // legible during the approach, then let the full gesture open on arrival.
  const travelWeight=!still&&trip?smooth((t-start+350)/540)*smooth((end+380-t)/610):0;
  const pivotWeight=pivot?Math.sin(Math.PI*pivot.u)**2:0;
  return {view:view(now.angle),mirror,pivot,gaze:mirror?-gaze:gaze,travelWeight,pivotWeight};
}

export function stageRoutes(card,d,p,q,local,still,canTurn,equipment){
  const duo=d.layout==='Workplace dialogue',s=card.blocking;
  const rolesHere=duo?roles:['host'],plan={};
  for(const k of rolesHere){
    const from=p[k],trip=s[k+'Trip'],to=q[k]||from;
    const directed=!!card[k+'Facing']&&canTurn(d[k])&&!equipment(d[k]);
    const moves=trip&&from.n!==to.n&&!equipment(d[k]);
    const [a,b,begin,finish]=clock(card,k);
    const start=ms(a,b,begin??0),end=ms(a,b,finish??100);
    const u=t=>!moves||still?0:directed?phase(t,start,end):
      (trip[3]??0)+sat((t-ms(a,b,trip[1]))/((b-a)*(trip[2]-trip[1])/100))*((trip[4]??1)-(trip[3]??0));
    plan[k]={from,to,trip:moves,directed,a,b,start,end,u,
      x(t){const f=u(t);return from.x+(to.x-from.x)*(.65*f+.35*smooth(f))}};
  }
  for(const k of rolesHere){
    const {from,to,trip,directed,u,start,end}=plan[k];
    const obj=trip?travel(card,k,from,to,local,still,directed?{u:u(local),duration:end-start}:undefined):from;
    if(directed){
      const heading=facingAt(card,k,plan,duo,local,still,duo&&visible(card,partner(k),local));
      const pivot=heading.pivot;
      // Turn with two short weight transfers. A zero-distance track lets
      // the existing two-bone leg solver lift one shoe and plant the other.
      const track=pivot?{u:pivot.u,dx:0,dy:0,startSize:obj.size,endSize:obj.size,
        duration:pivot.duration,pivot:true}:trip&&local>=start&&local<=end?obj.walk?.track:undefined;
      p[k]={...obj,heading,walk:track?{track}:undefined};
    }else p[k]=obj;
  }
}
export function orient(head,rig,react,speaks,amount,action){
  const {view,mirror,pivot}=head;
  const copy={...rig,view};
  // This renderer has fitted grips on all four drawings. The profile
  // decides when the far hand is visible and retains its saved choice.
  const value={rig:copy,gaze:head.gaze*(speaks?.66:.9)*(react?.gaze??1),headResponse:react};
  if(amount!==undefined){
    const free=['Present','Wide arms','Cross body'].includes(action);
    value.amount=amount*(1-head.travelWeight*(free?1:.12))*(1-head.pivotWeight*.65);
  }
  if(!pivot)return value;
  const sample=(u,base)=>{
    const f=sat(u),lead=Math.sin(2*Math.PI*f)*Math.sin(Math.PI*f);
    return {tilt:(base?.tilt||0)+lead*3.9*pivot.direction*(mirror?-1:1),
      nod:(base?.nod||0)+.35*Math.sin(Math.PI*f)**2};
  };
  value.headResponse={...sample(pivot.u,react),lag:sample(pivot.u-100/pivot.duration,react?.lag)};
  return value;
}

