import {setThemes} from './styledSets.js';

export const kitRooms=['Advising office','Coaching room','Practice studio'];

export function paintKitRoom(name,{path,box,dot},style){
 if(!kitRooms.includes(name))return false;
 const theme=setThemes[style]??setThemes.modern;
 const index=kitRooms.indexOf(name),comic=style==='expressive';
 const {paper,ink,frame,blue,wood,rail,tone,accent,metal,floor}=theme;
 const walls=comic?['#f2dfcc','#f9e4ba','#dfeaf3']:['#e8e5ed','#e8ede2','#dce8ed'];
 box(0,0,400,276,0,walls[index]);
 box(0,180,400,96,0,floor);
 box(0,175,400,8,0,rail);
 function frameRect(x,y,w,h,fill,edge=frame){
  box(x,y,w,h,comic?8:3,edge);
  box(x+4,y+4,w-8,h-8,comic?5:1,fill)
 }
 function window(x,y,w,h){
  frameRect(x,y,w,h,blue);
  const left=x+4,bottom=y+h-4;
  path('M'+left+' '+bottom+'l0 -22q'+(w*.27)+' -25 '+(w*.44)+' 6q'+(w*.17)+' -23 '+(w*.56-8)+' -30v46Z',comic?'#86c5b6':'#a6bdbc');
  box(x+w*.51,y+4,3,h-8,0,paper);
  box(x+3,y+h*.53,w-6,3,0,paper)
 }
 function shelf(x,y,w){
  frameRect(x,y,w,33,paper,wood);
  for(let i=0;i<Math.floor(w/13);i++){
   const height=13+(i*7%11);
   box(x+7+13*i,y+29-height,9,height,comic?3:1,[tone,accent,metal,frame][i%4]);
  }
 }
 if(index===0){
  window(18,18,100,118);
  shelf(284,34,96);shelf(284,68,96);shelf(284,102,96);
  frameRect(165,24,69,59,paper,wood);
  path('M178 66h43m-37-12h31m-24-12h20','',tone,comic?4:2);
  box(280,136,104,45,4,wood);box(276,132,112,7,2,frame);
  box(291,145,84,4,2,accent);
 }else if(index===1){
  window(282,21,101,126);
  frameRect(16,23,97,77,paper,wood);
  dot(44,48,10,accent);dot(65,60,15,tone,12);dot(85,48,10,metal);
  frameRect(163,19,74,103,paper,rail);
  for(const [i,y] of [41,65,88].entries()){
   box(174,y,9,9,2,[tone,accent,frame][i]);box(189,y+3,33,3,1,metal);
  }
  shelf(20,125,92);
 }else{
  for(const x of [19,292]){
   frameRect(x,23,89,107,paper,metal);
   box(x+12,35,65,12,3,blue);box(x+10,71,69,3,1,rail);
   for(const [i,b] of [11,35,59].entries()){
    box(x+b,83,17,35,comic?4:1,[tone,accent,frame][i]);
    box(x+b+4,93,9,3,1,paper)
   }
  }
  frameRect(159,15,82,103,blue,frame);
  path('M179 87h43m-30-22h30m-40-18h40','',ink,comic?4:2);
  box(157,132,87,6,2,metal);box(185,138,30,29,3,metal);
 }
 return true
}
