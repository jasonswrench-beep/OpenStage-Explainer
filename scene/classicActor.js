import {classicAssets} from './classicAssets.js';

const names={'Classic Instructor':'instructor','Classic Coach':'coach'};
export const isClassic=person=>Object.hasOwn(names,person);
const decoded=new Map();
if(typeof Image!=='undefined'){
 await Promise.all(Object.entries(classicAssets).flatMap(([view,assets])=>
  Object.entries(assets.images).map(async ([part,source])=>{
   const image=new Image();
   image.src=source;
   try{await image.decode();decoded.set(view+'/'+part,image)}catch{/* The procedural cast remains available for damaged images. */}
  })));
}

const mouthArt={Closed:'mbp',Round:'oh',Wide:'eh',Teeth:'fv',Consonants:'cons',Tongue:'thl'};
const rad=Math.PI/180;

export function classicActor(c,name,pose,time,energy,g={},options={}){
 if(!isClassic(name))return false;
 const person=names[name],view=person+'/'+(options.angled?'three-quarter':'front');
 const rig=classicAssets[view],body=decoded.get(view+'/body');
 if(!body)return false;
 function draw(part){
  const source=decoded.get(view+'/'+part.file);
  if(source)c.drawImage(source,...part.offset)
 }
 function drawArm(side){
  const arm=rig.arms[side],rest=rig.rest[side],near=side==='near';
  const outward=arm.shoulder[0]<rig.width/2?1:-1;
  const explain=pose==='Explain',point=pose==='Point'||g.point,think=pose==='Think';
  const motion=g.arm||0,wave=Math.sin(time/350);
  let shoulder=rest.shoulder*rad,elbow=0,hand='relaxed';
  if(point&&!near){
   shoulder+=outward*(.90+motion*.27);elbow=outward*.32;hand='point';
  }else if(think&&near){
   shoulder-=outward*.28;elbow=-outward*1.72;hand='index-up';
  }else if(explain||motion>.05){
   shoulder+=outward*(near?.14:.22)*(1+.20*wave);
   elbow=outward*((near?.47:.32)+.27*wave*Math.max(energy,.16));
   if(motion&&near){shoulder+=outward*motion*.50;elbow+=outward*motion*.32}
   hand='open-palm';
  }
  c.save();c.translate(...arm.shoulder);c.rotate(shoulder);
  if(person!=='coach')draw(arm.upper);
  else c.save();
  c.translate(...arm.elbowOffset);c.rotate(elbow);
  draw(arm.forearm);draw(arm.elbowPatch);
  c.translate(...arm.wristOffset);
  draw(arm.hands[hand]);
  if(person==='coach'){c.restore();draw(arm.upper)}
  c.restore();
  c.save();c.translate(...arm.shoulder);draw(arm.shoulderPatch);c.restore();
 }
 function overlay(part){
  const offset=rig.overlays[part],image=decoded.get(view+'/'+part);
  if(offset&&image)c.drawImage(image,...offset)
 }
 c.save();
 c.translate(0,(options.ground??0)-(options.bob??0));
 const scale=345/rig.height;c.scale(options.mirror?-scale:scale,scale);
 c.translate(-rig.width/2,-rig.height);
 if(person==='coach')coachLining(c,options.angled);
 drawArm('far');c.drawImage(body,0,0);drawArm('near');
 if(g.form==='Closed'||energy>.05)overlay('head-mouth-'+(mouthArt[g.form]??(energy>.42?'ah':'cons')));
 const blink=(time+(person==='coach'?510:0))%3400;
 if(blink>3290)overlay('head-lids-'+(blink>3315&&blink<3375?'closed':'half-open'));
 c.restore();
 return true
}

// Fill only behind the original upper sleeve and jacket. The moving PNGs
// and the overlap patch remain on top, including for mirrored placements.
function coachLining(c,turned){
  c.save();
  c.lineCap='round';
  c.lineJoin='round';
  c.lineWidth=2.25;
  c.strokeStyle='#121323';
  c.fillStyle='#303550';
  // Follow the two shoulder edges of each source drawing down to the sleeve.
  const ends=turned?[
    ['M29 175 Q32 161 51 155 L68 147','L85 173 L81 193 L51 187 Z'],
    ['M169 154 Q175 163 193 166 Q208 167 212 181','L200 192 L178 193 Z']
  ]:[
    ['M37 171 Q40 160 55 156 L84 145','L83 187 L48 187 Z'],
    ['M200 145 L228 156 Q244 160 247 171','L234 187 L201 187 Z']
  ];
  for(const [edge,inner] of ends){
    c.fill(new Path2D(edge+' '+inner));
    c.stroke(new Path2D(edge));
  }
  c.restore();
}
