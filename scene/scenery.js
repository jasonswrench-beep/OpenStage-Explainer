// Each set uses the same 400 x 276 coordinates in thumbnails and on stage.
export function backscene(name,{path,box,dot},stretch){
 const paper='#fffaf0',ink='#243952',pine='#17685e',honey='#e9ac4d',rose='#cb6252',wood='#a36349';
 const wall=(color,floor='#ebcba7')=>{box(0,0,400,276,0,color);box(0,182,400,94,0,floor);box(0,178,400,6,0,wood)};
 const rail=(x,y,w)=>box(x,y,w,5,1,wood);
 if(name==='Seminar room'){
  wall('#e7ede2');
  box(17,20,142,121,5,ink);box(24,27,128,107,2,'#bbe3ec');
  box(85,24,5,112,0,paper);box(23,76,130,4,0,paper);
  for(const [x,y] of [[41,78],[73,94],[116,84]]){dot(x,y,19,'#92c7bb',35);box(x,y,3,44,0,pine)}
  box(192,20,171,117,4,wood);box(198,26,160,105,2,'#2b6155');rail(195,134,167);
  for(let i=0;i<3;i++){box(214,48+i*24,9,9,2,honey);box(230,51+i*24,84-i*13,3,1,'#abd3b5')}
  box(193,160,171,22,2,'#cb986c');box(194,156,171,5,2,wood)
 }else if(name==='Training room'){
  wall('#dfe9e8');
  for(const x of [22,294]){
   box(x,17,82,138,4,paper);box(x+5,22,72,125,2,'#9dc9de');
   for(let i=0;i<4;i++){box(x+8+i*17,59+(i%3)*16,15,86-(i%3)*16,0,'#76a9bd');box(x+13+i*17,87,5,35,1,'#b0d5dd')}
  }
  box(122,20,156,108,5,'#385675');box(128,26,144,96,2,'#d8edf0');
  path('M144 92l30-21 27 12 45-37','',pine,5);
  for(const [x,y] of [[144,92],[174,71],[201,83],[246,46]])dot(x,y,4,pine);
  box(192,126,16,20,2,ink);box(180,146,40,4,1,ink)
 }else if(name==='Demonstration lab'){
  wall('#d3e9ec');
  box(17,14,366,116,6,'#aecfdb');
  for(const x of [34,153,272]){
   box(x,26,95,86,3,paper);box(x+6,32,83,72,2,'#d6e7e8');
   for(const offset of [13,40,66]){
    box(x+offset,68,10,32,2,'#88aab3');box(x+offset+2,64,6,7,1,ink);
   }
  }
  box(4,151,392,32,0,'#7496a4');box(0,142,400,9,1,ink);
  for(let x=16;x<390;x+=55){box(x,157,47,23,2,'#a7c8cc');box(x+15,161,17,3,1,paper)}
 }else if(name==='Clinic'){
  wall('#cae7e5');
  for(const x of [12,292]){
   box(x,18,96,140,4,paper);
   for(let n=0;n<3;n++){
    const y=27+n*41;box(x+5,y,86,36,2,'#b5d4d9');
    for(let i=0;i<5;i++){box(x+11+i*16,y+10,10,21,2,i%2?paper:'#62a8ac');box(x+12+i*16,y+6,8,5,1,ink)}
   }
  }
  box(132,22,136,97,5,paper);dot(200,54,23,pine);
  box(196,39,8,30,0,paper);box(185,50,30,8,0,paper);
  path('M141 98H177L185 87L193 108L204 80L211 98H258','',pine,3);
  box(118,144,164,40,3,'#4d9098');box(111,137,178,10,4,paper)
 }else if(name==='Workshop'){
  wall('#e9d6b9');box(22,13,356,109,4,'#9a6346');
  for(let i=0;i<24;i++)for(let j=0;j<7;j++)dot(30+i*14,21+j*15,1.65,'#633b32');
  for(let x=44;x<365;x+=84){
   box(x,37,7,65,2,honey);box(x-10,31,30,13,2,ink);
   box(x+37,32,8,66,2,'#bccdd3');box(x+34,71,14,30,3,rose);dot(x+41,33,10,'#bccdd3');dot(x+41,33,5,'#9a6346')
  }
  box(0,146,400,40,0,ink);box(0,134,400,13,0,wood);
  for(let x=8;x<395;x+=65){box(x,151,59,28,1,'#4d7080');box(x+20,155,18,4,1,paper)}
 }else if(name==='Museum'){
  wall('#d3d5cb');
  for(let n=0;n<3;n++){
   let x=21+123*n;
   box(x,32,110,92,1,'#afb4a9');box(x-4,28,110,92,1,wood);box(x,32,102,84,1,paper);
   box(x+6,38,90,72,0,['#6191a4','#153856','#eda855'][n]);
   dot(x+27+14*n,60,14/stretch,[honey,paper,rose][n],14);
   path('M'+(x+6)+' 110v-10l24-28 17 16 19-24 30 33v13Z',[pine,'#7296a6','#9b4533'][n]);
   box(x+35,129,31,9,1,paper);box(x+31,3,40,9,3,ink)
  }
 }else if(name==='Cafe'){
  wall('#f6d4af');
  box(125,9,150,106,3,wood);box(130,14,140,96,1,'#284446');
  box(187,40,24,23,5,paper);dot(212,50,7,paper);dot(212,50,4,'#284446');
  path('M183 67H216M195 35q-6-6 0-10M202 35q-6-6 0-10','',paper,2);
  for(let i=0;i<3;i++){box(148,77+i*10,67-i*6,3,1,paper);box(235,77+i*10,15,3,1,honey)}
  for(let x of [18,290])for(let y of [53,104]){
   rail(x,y,93);
   for(let i=0;i<4;i++){box(x+6+i*22,y-21,15,20,3,[rose,paper,pine,honey][i]);box(x+7+i*22,y-25,13,4,1,ink)}
  }
  box(0,143,400,42,0,wood);for(let x=4;x<400;x+=12)box(x,144,3,39,0,'#784539');
  box(0,133,400,13,1,ink)
 }else if(name==='City park'){
  wall('#c4eafa','#99c86a');dot(264,35,21/stretch,'#ffcf63',21);
  for(let x=0;x<400;x+=33){let y=60+(x*7)%54;box(x,y,32,177-y,0,'#8cb6c8');for(let j=0;j<3;j++)box(x+5+j*9,y+7,4,12,0,paper)}
  for(let x=0;x<430;x+=40)dot(x,167,39,'#65aa77');
  for(let x of [41,343]){box(x,77,8,111,2,wood);dot(x+3,76,43,pine);dot(x-12,63,26,'#37875d')}
  for(let x of [151,237])box(x,142,6,44,1,ink);
  for(let y of [137,150,165])box(144,y,107,10,2,wood)
 }else if(name==='Auditorium'){
  wall('#222845');box(79,12,242,146,2,'#9eaacc');box(84,17,232,136,0,'#e0e9fa');
  for(let x of [0,324])for(let i=0;i<5;i++)box(x+i*16,-8,15,194,7,i%2?'#752740':'#a6364b');
  for(let x=0;x<=400;x+=50)dot(x,0,33,'#8c2940',21);
  box(0,174,400,9,0,honey)
 }else return false;
 return true
}
