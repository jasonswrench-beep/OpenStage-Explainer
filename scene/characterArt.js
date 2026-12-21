const white='#fffaf3';
const charcoal='#233448';
const lineArt='#263047';
const shoe='#192941';

function art(c,cartoon){
 const outline=cartoon?3.1:0;
 function path(d,fill,stroke='',width=2){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
 }
 function shape(d,fill,width=outline){path(d,fill,width?lineArt:'',width)}
 function ellipse(x,y,rx,ry,fill,stroke='',width=2){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  c.fillStyle=fill;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
 }
 function box(x,y,w,h,r,fill){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill()
 }
 return {path,shape,ellipse,box}
}

export function styledLegs(c,look,cartoon){
 const {shape,box}=art(c,cartoon),pants=look?.pants||'#354863';
 shape(cartoon?'M-52 26Q0 17 51 28L45 139H13L1 75L-13 139H-46Z':
  'M-44 30H45L39 83L40 137H16L6 83L0 67L-11 88L-19 138H-42L-40 77Z',pants);
 const soles=cartoon?'#f2dfbe':'#d6d2cb';
 shape('M-43 133H-19Q-12 137-6 143Q-3 149-10 150H-48Q-53 144-43 133Z',shoe);
 shape('M17 133H39Q48 135 58 143Q61 149 54 150H13Q9 144 17 133Z',shoe);
 box(-48,146,39,3,1,soles);box(14,146,41,3,1,soles)
}

function clothes(c,cartoon,outfit,skin,shirt,accent){
 const {path,shape,ellipse,box}=art(c,cartoon);
 shape(cartoon?'M-56 39Q-61 8-56-37Q-54-61-24-68L20-69Q58-64 57-31L55 39Z':
  'M-44 40L-50-31Q-51-57-25-66L23-68Q48-61 48-34L44 40Z',outfit==='Lab coat'?'#f1f3ee':shirt);
 shape('M-12-110H13L18-59Q2-47-18-59Z',skin);
 if(outfit==='Blazer'||outfit==='Lab coat'){
  const lab=outfit==='Lab coat',edge=lab?'#dae5ed':accent;
  path('M-20-64L0 15L22-66L0-54Z',lab?shirt:edge);
  shape('M-22-66L-38-47L-27-43L-33-34L0 15ZM23-66L38-48L28-43L34-34L0 15Z',lab?white:accent,cartoon?2:0);
  box(-37,-14,19,14,2,edge);box(-33,-11,11,2,1,lab?shirt:white);
 }else if(outfit==='Cardigan'){
  path('M-24-64L-7-40L-4 33H4L8-40L24-64L14-66L0-51L-14-66Z',accent);
  for(const y of [-25,-9,7,23])ellipse(0,y,1.8,1.8,white);
 }else if(outfit==='Utility jacket'){
  path('M-24-65L0-49L24-65M0-49V36','',accent,3);
  for(const x of [-33,14]){box(x,-18,19,16,3,accent);path('M'+x+' -12h19','',shirt,2)}
 }else if(outfit==='Scrubs'){
  path('M-22-64L0-45L23-64','',accent,4);box(-39,-20,19,15,2,accent);
 }else if(outfit==='Pullover'){
  path('M-21-64Q0-48 21-64','',accent,4);
  if(cartoon)path('M-49 20Q-4 28 49 19L48 32H-49Z',accent)
 }else{
  shape('M-19-65L-3-53L-14-39L-26-61ZM20-66L4-53L16-39L28-61Z',accent,cartoon?2:0);
  path('M0-48V34','',cartoon?lineArt:accent,1.7);
  for(const y of [-27,-10,7,24])ellipse(4,y,1.8,1.8,white);
 }
}

function hairBack({shape,ellipse},hair,index){
 if(index===0){for(const [x,y,r] of [[-32,-27,17],[-19,-42,19],[2,-48,18],[23,-39,18],[35,-26,17]])ellipse(x,y,r,r,hair)}
 if(index===2)shape('M-40-20Q-39-54 0-56Q40-56 43-18L48 16L27 61Q1 59-11 42L-37 43Z',hair);
 if(index===5){ellipse(-30,-41,18,18,hair);ellipse(-37,-45,13,13,hair)}
}

function hairFront({shape,path,ellipse},i,hair,accent,cartoon){
 const w=cartoon?2.4:0;
 if(i===0){
  shape('M-37-12Q-48-23-36-31Q-40-45-22-45Q-17-58 1-50Q14-58 24-44Q43-44 39-23L35-13L25-29Q16-21 6-31Q-4-21-15-27Q-23-17-32-23Z',hair,w)
 }else if(i===1||i===5){
  shape('M-37-10Q-48-38-20-48Q-4-58 18-47Q43-47 39-17L31-8L27-29Q6-21-12-31Q-22-17-33-16Z',hair,w)
 }else if(i===2){
  shape('M-38 10Q-50-10-36-33Q-19-58 15-52Q40-50 44-28L42 18L34 36L32-6Q27-26 7-34Q-10-25-27-5L-27 27Z',hair,w);
  path('M-31-24Q-17-43 8-44','',accent,2.5)
 }else if(i===3){
  shape('M-37-9Q-44-36-22-47Q2-54 23-44Q45-37 38-13L30-18L28-30H-26L-28-14Z',hair,w);
  for(const [x,y] of [[-27,-34],[-16,-44],[-3,-45],[11,-44],[25,-38],[33,-30]])ellipse(x,y,8,7,hair,cartoon?lineArt:'',1.5);
 }else if(i===4){
  shape('M-36-12Q-45-44-17-47Q10-55 32-38L40-31L34-14L29-29Q7-39-23-30L-28-12Z',hair,w)
 }
}

function face(c,cartoon,profile,look,colors,i,g,pose,time,energy){
 const [skin,hair,,accent]=colors;
 const {path,shape,ellipse,box}=art(c,cartoon);
 const scale=cartoon?1.13:.94;
 c.save();
 c.translate((g.turn||0)*.74,-131+(g.drop||0));
 c.rotate((pose==='Think'?-.095:.012)+(g.tilt||0)*(cartoon?1.05:.68));
 c.scale(scale*(profile.face?.[0]??1),scale*(profile.face?.[1]??1));
 hairBack({shape,ellipse},hair,i);
 ellipse(-34,3,7,10,skin,cartoon?lineArt:'',2.6);
 ellipse(34,3,7,10,skin,cartoon?lineArt:'',2.6);
 shape(cartoon?'M-35-12Q-41-45-9-49Q21-56 35-34Q45-13 30 22Q16 43 0 43Q-24 42-33 24Q-38 13-35-12Z':
  'M-33-17Q-31-42-8-46Q16-51 30-32L33 13Q23 36 4 40Q-19 41-31 20Z',skin);
 hairFront({shape,path,ellipse},i,hair,accent,cartoon);
 if(look.earrings){ellipse(-37,12,3.5,4,'#e4a943',cartoon?lineArt:'',1.5);ellipse(36,13,3.4,3.6,'#e4a943',cartoon?lineArt:'',1.5)}
 if(look.beard)shape('M-30 11Q-25 17-19 21Q-9 14 2 16Q12 16 19 24L30 12Q27 37 4 41Q-19 42-29 26Z',hair,cartoon?1.7:0);
 const blink=time>0&&(time+i*317)%3490<100,brow=(g.brow||0)*(cartoon?1.08:.58);
 for(const side of [-1,1]){
  const x=side*(cartoon?16:14);
  const y=-13-brow+(pose==='Think'&&side===1?-3:0);
  path('M'+(x-6)+' '+y+' Q'+x+' '+(y-(cartoon?5:3))+' '+(x+6)+' '+y,'',charcoal,cartoon?3.1:2);
  if(blink)path('M'+(x-6)+' 0q6 3 12 0','',charcoal,2);
  else if(cartoon){
   ellipse(x,0,7.7,9.2,white,charcoal,1.7);
   ellipse(x+1.6,1,3.1,5.5,charcoal);ellipse(x+2.5,-1.2,1,1.25,white);
  }else ellipse(x,0,2.9,4.35,charcoal);
 }
 if(look.glasses){
  for(const x of [-15,15])ellipse(x,0,cartoon?12.3:10.4,cartoon?12.3:8.5,'#ffffff10',charcoal,cartoon?2.3:1.7);
  path('M-5-1Q0-5 5-1M-26-3L-33-5M26-3L33-5','',charcoal,cartoon?2.1:1.7)
 }
 path('M1 4L5 11Q4 13 0 12','',cartoon?lineArt:'#764337',cartoon?2:1.3);
 if(cartoon&&!look.beard){
  ellipse(-21,12,5,2.8,'#c65b674f');ellipse(22,12,5,2.8,'#c65b674f');
 }
 if(profile.mature)path('M-25 10q3 4 7 3m37 0q4 0 7-3M-9-24q8-2 16-1','',cartoon?'#78605a':'#815e58',1.2);
 const smile=g.smile||0,lips=cartoon?1.17:.84,open=energy>.07,form=g.form;
 if(open){
  const w=(form==='Round'?4.6+energy*2.2:form==='Wide'?10.1:8.3)*lips;
  const h=(form==='Teeth'?3.4:form==='Consonants'?3.7:2.4+energy*(form==='Round'?9:form==='Wide'?5:7.2))*lips;
  const y=23+energy;
  if(look.beard)ellipse(2,y,w+1.8,h+1.3,skin);
  ellipse(2,y,w,h,'#382635');
  c.save();c.beginPath();c.ellipse(2,y,w-.55,h-.5,0,0,Math.PI*2);c.clip();
  if(form!=='Round')box(2-w,y-h,2*w,Math.min(4,h*.75),1,white);
  if(h>4||form==='Tongue')ellipse(2,y+(form==='Tongue'?h*.48:h),w*.72,h*.44,'#de7b83');
  c.restore()
 }else{
  const rgb=Number.parseInt(hair.slice(1),16);
  const brightness=.2126*(rgb>>16)+.7152*((rgb>>8)&255)+.0722*(rgb&255);
  path('M-5 23Q2 '+(27+smile*(cartoon?8:5))+' 9 22','',look.beard&&brightness<130?white:charcoal,cartoon?2.6:1.8);
 }
 c.restore()
}

function arms(c,cartoon,pose,t,g,palette){
 const [skin,,shirt,accent]=palette;
 const {path,shape}=art(c,cartoon);
 const sm=cartoon?1:.70,wave=Math.sin(t/320);
 shape('M-39-52Q-58-54-61-31L-61 20L-45 20L-40-2L-35-43Z',shirt);
 shape('M-60 13L-46 14Q-42 22-45 32L-48 36Q-52 40-58 34L-62 26Z',skin);
 const [bx,by,base]=pose==='Point'?[60,-31,-.52]:pose==='Think'?[57,-23,-1.72]:
  pose==='Listen'?[51,-10,1.02]:[57,-22,-.66];
 const weight=(g.arm||0)*sm;
 const x=bx+((g.reach||75)-bx)*weight,y=Math.max(-47,by+((g.height??-28)-by)*weight);
 const angle=base+(g.angle===undefined?0:(g.angle-base)*weight)+(pose==='Think'?.015:.08*sm)*wave;
 const pointing=g.point||pose==='Point';
 // Elbow stays below the chin and the forearm travels outwards on presenting poses.
 if(cartoon)path('M35-48Q51-44 '+x+' '+y,'',lineArt,26);
 path('M35-48Q51-44 '+x+' '+y,'',shirt,cartoon?20:17);
 c.save();
 c.translate(x,y);c.rotate(angle);
 const hand=pointing?'L31-6Q37-5 41-5H50Q55-5 55-1Q55 2 50 2H41Q45 7 40 10Q34 13 27 8L0 7Z':
  'L25-6Q30-8 33-13Q40-17 41-12Q41-9 38-7L45-8Q49-7 49-4L49 2Q48 8 39 10L32 9L0 7Z';
 shape('M0-7'+hand,skin,cartoon?2.1:0);
 if(cartoon)path('M35 3q5 1 9-1','',lineArt,1.4);
 path('M0 0H10','',accent,cartoon?17:14);
 c.restore()
}

export function styledActor(c,style,profile,defaults,look,colors,i,pose,time,energy,g){
 const cartoon=style==='expressive';
 const custom={...defaults,...look};
 const rise=Math.sin(time/540)*(cartoon?2.8:1.2);
 c.save();c.lineCap='round';c.lineJoin='round';
 c.translate(0,rise);c.scale(profile.build??1,1);
 clothes(c,cartoon,custom.outfit,colors[0],colors[2],colors[3]);
 arms(c,cartoon,pose,time,g,custom.outfit==='Lab coat'?[colors[0],colors[1],'#f1f3ee',colors[3]]:colors);
 face(c,cartoon,profile,custom,colors,i,g,pose,time,energy);
 c.restore()
}
