import {facings,pathAngle} from './routes.js';
import {rangeFor,clamp} from './intervals.js';
import {tripTools} from './propTools.js';
import {prepareActor,isAnimated,equipment} from './animated.js';

const looks={front:'Front','three-quarter':'Three-quarter',profile:'Profile',rear:'Back'};
function warm(name){
  Promise.all(Object.keys(looks).map(v=>prepareActor(name,v)))
    .then(()=>window.dispatchEvent(new Event('castready')))
    .catch(error=>window.dispatchEvent(new CustomEvent('casterror',{detail:error})));
}
const seconds=ms=>(ms/1000).toFixed(2)+' s';
function diagram(s,k,marks,duo){
  const cv=document.createElement('canvas');
  cv.width=550;cv.height=164;
  const ctx=cv.getContext('2d');ctx.scale(2,2);
  const point=n=>[44+93*(n%3),14+Math.floor(n/3)*27];
  const dot=(n,r,color)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(...point(n),r,0,2*Math.PI);ctx.fill();
  };
  for(let n=0;n<9;n++)dot(n,3,'#b5ccc7');
  const items=[];
  for(const role of (duo?[k==='host'?'guest':'host',k]:[k])){
    const from=s[role],to=s[role+'Trip']?.[0]??from,sel=role===k;
    const color=sel?'#075e50':'#b35920';
    const [x,y]=point(from),[a,b]=point(to);
    if(from!==to){
      const angle=Math.atan2(b-y,a-x);
      ctx.save();ctx.translate(a,b);ctx.rotate(angle);
      ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(-Math.hypot(a-x,b-y),0);ctx.lineTo(-5,0);ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(-10,-5);ctx.lineTo(-10,5);ctx.fill();ctx.restore();
    }
    dot(from,7,color);dot(from,3,'#fff');
    items.push((sel?'Selected':'Partner')+' · '+marks[from]+(from!==to?' to '+marks[to]:''));
  }
  cv.setAttribute('role','img');cv.title=items.join('. ');cv.setAttribute('aria-label',cv.title);
  return cv;
}

export function walkTools({box,card,k,d,api,marks,node,button,select,defaults,duo}){
  box.id='walkDirection';
  const s=card.blocking||defaults(),name=d[k],mode=card[k+'Facing'],stay='Keep selected view';
  const trip=s[k+'Trip'],walk=trip&&s[k]!==trip[0],rig=card[k+'Rig'];
  const startView=rig?.view||'front';
  const edit=fn=>api.edit(c=>{
    c.blocking??=defaults();delete c[k+'Route'];fn(c);
    if(c[k+'Facing'])warm(name);
  });
  const [a,b]=rangeFor(card,k),at=card[k+'TurnAt']??10;
  box.append(diagram(s,k,marks,duo));
  const caption=node('p',duo?'Green shows this character. Orange shows the other character.':'The circle marks the starting position.');
  caption.className='walkKey';box.append(caption);
  box.append(select('Start facing',Object.values(looks),looks[startView],v=>edit(c=>{
    const view=Object.keys(looks).find(key=>looks[key]===v);
    const r=c[k+'Rig']??={};
    if(view==='front')delete r.view;else r.view=view;
    if(!Object.keys(r).length)delete c[k+'Rig'];
    warm(name);
  })));
  const tripApi={...api,edit:fn=>edit(c=>{
    fn(c);
    if(!trip&&!mode&&c.blocking[k+'Trip'])c[k+'Facing']=duo?'Face partner':'Follow path';
  })};
  tripTools(box,card,k,tripApi,marks,node,button,select,defaults);
  if(trip){
    const controls=node('div');controls.className='walkButtons';
    const buttons=box.querySelectorAll(':scope > button');
    if(buttons.length){
      buttons[0].before(controls);
      controls.append(...buttons);
    }
  }
  const choices=facings.filter(f=>f===mode||((duo||f!=='Face partner')&&(walk||f!=='Follow path')));
  box.append(select('Turn to',[stay,...choices],mode||stay,v=>edit(c=>{
    if(v===stay){delete c[k+'Facing'];delete c[k+'TurnAt']}
    else c[k+'Facing']=v;
  })));
  if(mode&&walk){
    const view=pathAngle(s[k],trip[0]);
    const path=({0:'front',1:'three-quarter',2:'profile',4:'back'})[Math.abs(view)];
    box.append(node('p','Walk in '+path+' view.'+(mode==='Follow path'?' Keep facing that way.':' Turn after the last step.')));
    const duration=(trip[2]-trip[1])*(b-a)/100;
    if(duration<Math.max(950,1500*Math.abs(s[k]%3-trip[0]%3)))
      box.append(node('p','For a more relaxed pace, allow about 2–3 seconds per column.'));
    if(trip[1]*(b-a)<35000||mode!=='Follow path'&&(100-trip[2])*(b-a)<35000)
      box.append(node('p','Leave about half a second on each side of the walk to see the turn.'));
  }else if(mode&&mode!=='Follow path'){
    const time=a+(b-a)*at/100;
    box.append(node('p','Start turning at '+seconds(time)+'. Move the playhead to retime the turn.'));
    box.append(button('Turn here',()=>edit(c=>c[k+'TurnAt']=clamp(100*(api.local()-a)/(b-a),0,100))),
      button('Preview turn',()=>api.seek(Math.min(b-1,time+330))));
  }else if(!mode)box.append(node('p','Keep this angle throughout, or choose where to turn.'));
  if(!trip)box.append(button('Replay scene',()=>document.getElementById('replayScene').click()));
  if(duo&&['host','guest'].every(key=>isAnimated(d[key])&&!equipment(d[key]))){
    const meet=button('Meet in the middle',()=>api.edit(c=>{
      const s=c.blocking??=defaults();
      const left=s.host%3<=s.guest%3?'host':'guest';
      for(const key of ['host','guest']){
        s[key]=key===left?3:5;
        s[key+'Trip']=[4,key===left?12:17,key===left?74:81];
        c[key+'Facing']='Face partner';delete c[key+'Route'];warm(d[key]);
      }
    }));
    meet.title='Start both characters at opposite sides and have them walk in to talk.';
    const pass=button('Walk past',()=>api.edit(c=>{
      const s=c.blocking??=defaults(),other=k==='host'?'guest':'host';
      s[other]=1;s[k]=s[k]%3===2?5:3;
      s[k+'Trip']=[s[k]===5?3:5,10,81];delete s[other+'Trip'];
      c[other+'TurnAt']=7;
      for(const key of ['host','guest']){
        c[key+'Facing']='Face partner';delete c[key+'Route'];warm(d[key]);
      }
    }));
    pass.title='Walk across the stage and turn back. The other character turns to follow.';
    const choices=node('div');choices.className='walkButtons';
    choices.append(meet,pass);box.append(node('strong','Pair movements'),choices);
  }
}

