const ink='#19343b',paper='#fffaf1',cream='#f3e7ce',teal='#0d6a5e',gold='#d69238',clay='#b45946',shadow='#26372f23';
const levelNames=['Reaction','Learning','Behavior','Results'];
const colors=['#eed1a5','#cfe3d2','#f0c8b5','#b8d9d5'];
const label=(c,s,x,y,size=25,color=ink,max=240)=>{
 c.textAlign='center';c.textBaseline='middle';c.font='700 '+size+'px Segoe UI, sans-serif';c.fillStyle=color;c.fillText(s,x,y,max)
};
function box(c,x,y,w,h,color,r=8){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function path(c,shape,fill,stroke,width=4){
 const p=new Path2D(shape);
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineCap='round';c.lineJoin='round';c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
function tile(c,x,y,w,h,fill=paper){
 box(c,x+5,y+6,w,h,shadow,13);box(c,x,y,w,h,fill,13)
}
function arrow(c,x,y,dx,dy,fill=teal){
 const ax=x+dx,ay=y+dy,n=Math.hypot(dx,dy)||1,ux=dx/n,uy=dy/n;
 path(c,'M'+x+' '+y+'L'+ax+' '+ay+'l'+(-ux*13-uy*10)+' '+(-uy*13+ux*10)+'M'+ax+' '+ay+'l'+(-ux*13+uy*10)+' '+(-uy*13-ux*10),'',fill,5)
}
function cafe(c,x,y){
 c.save();c.translate(x,y);
 tile(c,0,30,180,144,'#fbefcf');
 box(c,17,69,61,56,'#b9dcd2',5);box(c,106,74,48,100,teal,5);
 for(let i=0;i<6;i++)box(c,-4+i*31,36,31,32,i%2?'#faeddb':clay,5);
 box(c,27,17,122,30,ink,5);label(c,'CAFÉ',89,32,17,paper,75);
 path(c,'M45 73v46M20 95h52','',paper,3);circle(c,143,124,4,gold);
 c.restore()
}
function cup(c,x,y,heart){
 c.save();c.translate(x,y);
 path(c,'M111 42q40-13 32 22q-4 18-35 20','',ink,8);
 path(c,'M12 42h105v41q-13 39-54 39T12 83Z',paper,ink,4);
 c.beginPath();c.ellipse(64,37,53,22,0,0,2*Math.PI);c.fillStyle='#ad6f47';c.fill();c.strokeStyle=ink;c.lineWidth=4;c.stroke();
 path(c,heart?'M64 51q-31-11-18-22q9-7 18 3q9-11 18-3q13 11-18 22Z':'M48 40q-11-16 16-13q14-9 23 6q11 12-18 16q-5 3-21-9Z','#fae0b5');
 c.restore()
}
function survey(c,x,y){
 tile(c,x,y,213,164,'#fff7e7');
 box(c,x+58,y-8,97,25,teal,5);label(c,'TEAM SURVEY',x+106,y+34,17,ink,160);
 for(const [i,n] of ['Useful','Clear'].entries()){
  const yy=y+75+i*52;
  box(c,x+25,yy-13,27,27,colors[i],4);
  path(c,'M'+(x+30)+' '+yy+'l6 6l11-14','',teal,4);
  label(c,n,x+118,yy,21,ink,100)
 }
}
function graph(c,x,y){
 path(c,'M'+x+' '+(y-97)+'v97h182','',ink,4);
 for(const [i,h] of [35,57,86].entries())box(c,x+21+i*49,y-h,27,h,[gold,clay,teal][i],5)
}
function person(c,x,y,fill){
 circle(c,x,y,25,'#b98060');box(c,x-34,y+25,68,69,fill,23)
}
function staircase(c,reverse){
 for(const [i,name] of levelNames.entries()){
  const x=67+i*177,y=235-i*49;tile(c,x,y,153,70,colors[i]);
  label(c,String(i+1),x+18,y+22,17,teal,28);
  label(c,name,x+77,y+47,21,ink,138);
  if(i&&!reverse)arrow(c,x-28,y+52,23,-24);
 }
 if(reverse){
  path(c,'M693 56Q394 4 116 155','',teal,6);
  arrow(c,150,140,-41,22);
  label(c,'START HERE',667,31,15,teal,144)
 }
}

export function paintBeat(c,beat,opts={}){
 c.save();
 const {width=800,height=320,clock=0,still=true,marks=[],words=''}=opts;
 c.scale(width/800,height/320);
 box(c,0,0,800,320,'#ede7d9',21);
 box(c,16,16,768,288,'#f7efdd',15);
 for(let x=29;x<780;x+=22)for(let y=28;y<300;y+=22)circle(c,x,y,.75,'#c8c0ab');
 const reveal=(regex,initial,draw)=>{
  const match=regex.exec(words);
  const i=match?words.slice(0,match.index).trim().split(/\s+/).filter(Boolean).length:-1;
  const at=Number.isFinite(marks[i])?marks[i]:initial;
  const progress=still?1:Math.max(0,Math.min(1,(clock-at+75)/390));
  if(!progress)return;
  c.save();c.globalAlpha*=progress;c.translate(0,(1-progress)*19);draw();c.restore()
 };
 if(beat==='cafe'){
  cafe(c,86,82);person(c,331,145,teal);
  label(c,'Dana',331,266,20);
  reveal(/cost money/i,250,()=>{
   tile(c,431,64,123,112,colors[0]);label(c,'$',492,110,57,clay,85);label(c,'Cost',493,151,19);
  });
  reveal(/full day/i,480,()=>{
   tile(c,577,64,139,112,colors[3]);circle(c,646,108,26,paper);path(c,'M646 91v17l14 8','',ink,4);label(c,'1 day',646,153,20)
  })
 }else if(beat==='contrast'){
  tile(c,90,49,270,220,colors[0]);circle(c,225,137,48,gold);
  for(const x of [209,241])circle(c,x,126,4,ink);
  path(c,'M204 146q20 28 41 0','',ink,4);label(c,'Enjoyed it',225,228,28);
  reveal(/improving a/i,400,()=>{
   tile(c,440,49,270,220,colors[3]);graph(c,482,181);label(c,'Improved?',575,228,28);arrow(c,374,158,48,0)
  })
 }else if(beat==='stairs'||beat==='reverse'){
  staircase(c,beat==='reverse')
 }else if(beat==='survey'){
  person(c,231,137,teal);
  reveal(/short survey/i,430,()=>survey(c,403,75))
 }else if(beat==='cups'){
  tile(c,90,54,270,208,colors[3]);cup(c,157,78,true);label(c,'Clear heart',225,233,24);
  reveal(/hearts look|blobs/i,410,()=>{
   tile(c,440,54,270,208,colors[0]);cup(c,512,78,false);label(c,'Keep practicing',575,233,24)
  })
 }else if(beat==='counter'){
  person(c,229,116,teal);person(c,412,115,clay);
  box(c,92,175,449,27,ink);box(c,116,202,402,56,'#c49053');
  c.save();c.translate(311,119);c.scale(.44,.44);cup(c,0,0,true);c.restore();
  for(const [i,s] of ['Practice','Coach','Reminder'].entries())
   reveal([/practice time/i,/a coach/i,/reminder/i][i],400+i*180,()=>{
    tile(c,570,59+i*68,151,48,colors[i]);label(c,s,646,83+i*68,20)
   })
 }else if(beat==='results'){
  tile(c,86,56,143,200,ink);box(c,96,71,123,157,paper);
  reveal(/posting photos/i,300,()=>{c.save();c.translate(106,102);c.scale(.73,.73);cup(c,0,0,true);c.restore()});
  reveal(/sales are up/i,650,()=>{tile(c,268,55,250,205,colors[3]);graph(c,300,207);label(c,'Sales trend',394,235,19)});
  reveal(/months before/i,910,()=>{
   tile(c,547,78,171,156,paper);box(c,547,78,171,38,teal);
   label(c,'COMPARE',632,98,17,paper);label(c,'Before',587,156,17);label(c,'After',676,156,17);arrow(c,608,184,49,0)
  })
 }else if(beat==='recap'){
  for(const [i,name] of levelNames.entries()){
   const x=50+i*179;tile(c,x,72,165,115,colors[i]);
   circle(c,x+82,104,16,teal);label(c,String(i+1),x+82,104,16,paper);
   label(c,name,x+82,151,23,ink,150)
  }
  label(c,'Did it show up in the café?',400,239,27,teal,490)
 }
 c.restore()
}
