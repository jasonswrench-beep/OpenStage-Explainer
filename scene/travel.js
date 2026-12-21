import {clamp,rangeFor,span} from './intervals.js';
export function validTrip(v){
 return v===undefined||Array.isArray(v)&&(v.length===3||v.length===5&&Number.isFinite(v[3])&&Number.isFinite(v[4])&&v[3]>=0&&v[3]<=v[4]&&v[4]<=1)&&Number.isInteger(v[0])&&v[0]>=0&&v[0]<=8&&Number.isFinite(v[1])&&Number.isFinite(v[2])&&v[1]>=0&&v[1]<v[2]&&v[2]<=100
}
export function splitTravel(source,part,cut,second){
 if(!source.blocking)return;
 for(const k of ['host','guest']){
  const key=k+'Trip',trip=source.blocking[key];if(!trip)continue;
  const [a,b]=rangeFor(source,k),lo=second?cut:0,hi=second?span(source):cut;
  const [dest,begin,finish,first=0,last=1]=trip;
  const from=a+(b-a)*begin/100,to=a+(b-a)*finish/100;
  const phase=t=>first+(last-first)*clamp((t-from)/(to-from),0,1);
  const position=t=>clamp(100*(t-lo)/Math.max(1,hi-lo),0,100);
  const x=position(from),y=position(to);
  if(y<=x&&phase(lo)===0){delete part.blocking[key];continue}
  part.blocking[key]=[dest,y<=x?0:x,y<=x?100:y,phase(lo),phase(hi)]
 }
}
const smooth=x=>x*x*(3-2*x);
export function travel(c,k,p,q,t,still,route){
 const trip=c.blocking[k+'Trip'];
 if(!trip||trip[0]===p.n||still)return p;
 const [a,b]=rangeFor(c,k);
 const progress=clamp(((t-a)/(b-a)*100-trip[1])/(trip[2]-trip[1]),0,1);
 const u=route?route.u:trip.length===5?trip[3]+progress*(trip[4]-trip[3]):progress;
 if(!c[k+'Rig']?.view){ if(u===0)return p; if(u===1)return q; }
 const dx=q.x-p.x,dy=q.y-p.y,distance=Math.hypot(dx,dy*2);
 const count=2*Math.max(1,Math.round(distance/(124*p.size)));
 const at=x=>.65*x+.35*smooth(x);
 const f=at(u),size=p.size+(q.size-p.size)*f;
 const feet=[0,1].map(side=>{
  const phase=u*count,step=Math.floor(phase),swing=step%2===side;
  const offset=swing?(step+smooth(phase-step)*2-0.5):(step+.5);
  const planted=at(clamp(offset/count,0,1));
  const lift=swing?Math.sin((phase-step)*Math.PI)**2:0;
  return {x:(planted-f)*Math.abs(dx)/size,y:clamp((planted-f)*dy/size,-18,18)-lift*18}
 });
 const blend=Math.min(1,u*count*2,(1-u)*count*2);
 return {...p,x:p.x+dx*f,y:p.y+dy*f,size,walk:{feet,track:{u,dx,dy,startSize:p.size,endSize:q.size,duration:route?route.duration:(b-a)*(trip[2]-trip[1])/(100*Math.max(.00001,(trip[4]??1)-(trip[3]??0)))},bob:Math.sin(Math.PI*u*count)**2*5,blend,reverse:dx<0,sideways:Math.abs(dx)>20}}
}
export function stride(c,w,tone,style){
 const ink='#192b45',outline=style==='modern'?31:37;
 for(const [i,foot] of w.feet.entries()){
  const side=i?1:-1,hip=side*24,ankle=side*30+foot.x*w.blend;
  const y=134+foot.y*w.blend+w.bob;
  const knee=(hip+ankle)/2+Math.max(0,134-y)*.72;
  for(const [color,width] of [[ink,outline],[tone,31]]){
   c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;
   c.beginPath();c.moveTo(hip,34);c.lineTo(knee,84);c.lineTo(ankle,y-7);c.stroke()
  }
  c.fillStyle=ink;c.beginPath();c.roundRect(ankle-17,y-5,48,20,7);c.fill();
  c.fillStyle='#faf4e9';c.fillRect(ankle-16,y+12,46,4)
 }
}
