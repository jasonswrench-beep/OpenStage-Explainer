import {defaults,drawSet,eligible} from './blocking.js';
import {design} from './design.js';
import {displayName} from './look.js';
const scenes=[
 ['Welcome','Auditorium','Medium','Wave'],
 ['Class discussion','Classroom','Two-shot','Ask','Nod'],
 ['Office feedback','Office','Two-shot','Present','Agree',true],
 ['Coffee break','Cafe','Wide','Nod','Present'],
 ['Patient visit','Clinic','Two-shot','Present','Nod'],
 ['Lab demonstration','Laboratory','Push in','Present',null,true],
 ['Safety briefing','Workshop','Medium','Ask'],
 ['Gallery tour','Museum','Wide','Present'],
 ['Park interview','City park','Two-shot','Ask','Shake head'],
 ['Study session','Library','Wide','Present','Agree',true],
 ['Garden lesson','Garden','Wide','Wave'],
 ['Wrap-up','Studio','Pull back','Agree']
];
export const starters=scenes.map(s=>s[0]);
export function arrange(c,index,name){
 const row=scenes.find(s=>s[0]===name);if(!row)throw Error('Choose a scene starter.');
 const [,place,shot,hostGesture,guestGesture,showDesk]=row;
 const d=design(c,index);
 c.layout=guestGesture?'Workplace dialogue':'Definition';
 c.host=d.host;c.guest=d.guest;c.place=place;
 c.speaker=name==='Coffee break'?'Right':'Left';
 c.pose=hostGesture==='Ask'?'Think':'Explain';
 const objects=c.blocking?.props;
 c.blocking={...defaults(),...(objects?{props:objects}:{}),shot,showDesk:!!showDesk,showArt:false,host:guestGesture?3:4};
 c.hostGesture=hostGesture;c.guestGesture=guestGesture||'Default';
 for(const k of ['host','guest']){
  delete c[k+'In'];delete c[k+'Out'];
  if(c.intervals)delete c.intervals[k]
 }
 if(c.intervals){delete c.intervals.room;delete c.intervals.desk}
}
export function sceneThumb(ctx,name,style){
 const card={text:'Example',ms:3000};arrange(card,0,name);
 ctx.save();ctx.scale(150/880,150/880);ctx.translate(-40,20);
 drawSet(ctx,card,design(card,0),540,1200,1200,0,false,()=>{},style);ctx.restore()
}
export function matchCast(cards){
 const groups=new Map();
 cards.forEach((c,i)=>{
  const d=design(c,i);if(!eligible(d))return;
  for(const role of d.layout==='Definition'?['host']:['host','guest']){
   const name=displayName(c,d,role),group=groups.get(name)||[];
   group.push({i,role});groups.set(name,group)
  }
 });
 return [...groups].map(([name,roles])=>({name,roles}))
}
export function restyle(cards,group,item,start){
 let count=0;
 for(const {i,role} of group.roles){
  if(i<start)continue;
  const c=cards[i],d=design(c,i);
  c.host=d.host;c.guest=d.guest;
  c[role]=item.person;c[role+'Look']={...item.look};count++
 }
 return count
}

export function startLesson(cards,mode,setup){
 if(!mode)return;
 cards.forEach((c,i)=>{
  if(mode==='conversation'){
   arrange(c,i,'Class discussion');
   const second=i%2===1;
   c.speaker=second?'Right':'Left';
   const ask=c.text.trim().endsWith('?');
   c.pose=ask?'Think':'Explain';
   c[second?'guestGesture':'hostGesture']=ask?'Ask':'Present';
   c[second?'hostGesture':'guestGesture']=i%3?'Nod':'Agree';
   if(i%4===2)c.blocking.shot='Medium';
  }else if(mode==='presenter'){
   const first=i===0,last=i===cards.length-1;
   arrange(c,i,first?'Welcome':last?'Wrap-up':'Garden lesson');
   c.place='Studio';c.blocking.host=first||last?4:3;
   c.blocking.showArt=!(first||last)&&c.art!=='Text';
   c.hostGesture=first?'Wave':last?'Agree':c.text.endsWith('?')?'Ask':i%2?'Present':'Default';
   if(c.hostGesture==='Ask')c.pose='Think'
  }else if(mode==='custom'&&setup){
   Object.assign(c,structuredClone(setup))
  }
 })
}
