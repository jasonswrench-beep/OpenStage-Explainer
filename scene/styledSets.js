const classroom=['Classroom','Seminar room'], workplace=['Office','Training room'], lab=['Laboratory','Demonstration lab'];

export const setThemes={
 modern:{wall:'#e2ebe7',floor:'#c8d6ce',rail:'#a6bdb2',frame:'#41675e',paper:'#fcf9ef',blue:'#b5d8e4',ink:'#254157',floorLine:'#567b702b',metal:'#75949f',wood:'#ad8061',tone:'#538477',accent:'#d89b5c'},
 expressive:{wall:'#f7e9c5',floor:'#eac8a4',rail:'#c99380',frame:'#315a78',paper:'#fff7e1',blue:'#abdbea',ink:'#2e3855',floorLine:'#925c6940',metal:'#698ba8',wood:'#b97158',tone:'#358e83',accent:'#eb945a'}
};

export function styledSet(name,{path,box,dot},style){
 const theme=setThemes[style];
 if(!theme)return false;
 const school=classroom.includes(name),office=workplace.includes(name),science=lab.includes(name);
 if(!school&&!office&&!science)return false;
 const comic=style==='expressive',{wall,floor,rail,frame,paper,blue,ink,metal,wood,tone,accent}=theme;
 const border=comic?2.3:0;
 function panel(x,y,w,h,corner,fill,edge=frame){
  box(x,y,w,h,corner,edge);
  box(x+4,y+4,w-8,h-8,Math.max(0,corner-2),fill)
 }
 function window(x,y,w,h){
  panel(x,y,w,h,comic?10:4,blue);
  path('M'+(x+4)+' '+(y+h-14)+'q'+w*.22+' -29 '+w*.38+' -10t'+w*.58+' -19v25h-'+(w-8)+'Z',comic?'#7cbead':'#8eafb3');
  for(const t of [x+w*.47])box(t,y+2,4,h-5,1,paper);
  box(x+3,y+h*.49,w-6,4,1,paper);box(x-4,y+h-3,w+8,7,2,frame)
 }
 box(0,0,400,276,0,science?(comic?'#d5e8f1':'#dcebee'):office?(comic?'#dbe5f4':'#dde6ef'):wall);
 box(0,181,400,95,0,floor);
 box(0,176,400,8,0,rail);
 if(school){
  panel(26,20,221,122,comic?9:3,comic?'#2c675e':'#385f55');
  box(22,139,231,6,2,wood);
  for(const [i,x] of [56,114,170].entries()){
   dot(x,58,comic?9:6,i%2?accent:paper);
   box(x-17,76,34,3,1,paper);box(x-11,85,22,3,1,paper);
   if(i<2)path('M'+(x+19)+' 59h25l-5-5m5 5-5 5','',paper,2)
  }
  window(274,23,101,130);
  if(comic){box(51,111,30,13,4,'#dbe8bc');box(87,113,16,8,3,accent)}
 }else if(office){
  window(21,18,116,134);
  window(260,18,116,134);
  panel(153,26,92,93,comic?9:3,paper);
  path('M167 99l15-13 13 5 18-20 16-7','',tone,comic?4:2.6);
  if(comic)for(const [x,y] of [[167,99],[182,86],[195,91],[213,71],[229,64]])dot(x,y,2.8,accent);
  box(194,118,9,13,2,frame);box(176,129,44,4,1,frame)
 }else{
  for(const x of [24,154,284]){
   panel(x,18,93,103,comic?10:4,blue,metal);
   box(x+4,78,85,4,1,metal);
   for(const [i,c] of [tone,accent,frame].entries()){
    const a=x+14+i*23;
    path('M'+a+' 44h8v7l6 13q1 5-5 5h-10q-5 0-4-5l5-13Z',paper,ink,border);
    path('M'+(a-3)+' 60h14l2 6h-18Z',c);
   }
  }
  box(0,132,400,51,0,metal);
  box(0,128,400,8,2,frame);
  for(let x=7;x<390;x+=55){box(x,140,49,32,comic?6:2,paper);box(x+16,145,17,3,1,frame)}
 }
 return true
}
