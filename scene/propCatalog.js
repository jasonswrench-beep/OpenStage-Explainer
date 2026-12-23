import {propFiles} from './propFiles.js';

// Numbers match the art brief and stay stable when a label changes. Each size
// is a starting scale for the visible silhouette, independent of PNG margins.
const categories={
 school:'Classroom & library',office:'Office & technology',lab:'Lab & healthcare',
 outside:'Campus & outdoors',work:'Industry & travel',shop:'Retail & hospitality'
};
const rows=[
 ['01','Service counter','school',7,'counter',110,'library circulation desk checkout reception',.94],
 ['02','Student desk','school',14,'counter',71,'school pupil table',.94],
 ['03','Lab island','lab',13,'counter',116,'science laboratory bench worktop counter',.94],
 ['04','Laptop · open','office',23,'tabletop',26,'computer notebook screen'],
 ['05','Laptop · closed','office',23,'tabletop',26,'computer notebook shut'],
 ['06','Document tray · empty','office',17,'tabletop',23,'inbox paper letter desk'],
 ['07','Document tray · loaded','office',17,'tabletop',23,'inbox paper letter desk filled full'],
 ['08','File folder · closed','office',1,'tabletop',21,'document paper manila'],
 ['09','File folder · open','office',1,'tabletop',31,'document paper manila'],
 ['10','Shipping box · sealed','work',18,'floor',36,'cardboard package parcel closed delivery'],
 ['11','Shipping box · open','work',18,'floor',47,'cardboard package parcel flaps delivery'],
 ['12','Book cart','school',7,'floor',65,'library trolley rolling books'],
 ['13','Room divider','office',17,'back',88,'partition screen cubicle'],
 ['14','Low courtyard wall','outside',5,'barrier',115,'brick stone garden'],
 ['15','Safety goggles','lab',13,'tabletop',18,'protective eyewear glasses ppe'],
 ['16','Test-tube rack · empty','lab',13,'tabletop',21,'test tubes testtube holder stand chemistry'],
 ['17','Test-tube rack · loaded','lab',13,'tabletop',22,'test tubes testtube holder stand chemistry filled full'],
 ['18','Book stack','school',7,'tabletop',21,'books pile textbooks'],
 ['19','Open textbook','school',7,'tabletop',30,'book pages reading'],
 ['20','Smartphone','office',17,'tabletop',15,'cell phone mobile device'],
 ['21','Monitor','office',17,'tabletop',31,'computer screen display desktop'],
 ['22','Clipboard','lab',6,'tabletop',26,'medical chart blank form paper checklist'],
 ['23','Visitor badge','shop',20,'tabletop',23,'name tag id card lanyard pass'],
 ['24','Sorting bin','work',18,'tabletop',28,'blue storage parts container empty'],
 ['25','Office printer','office',17,'tabletop',34,'copier scanner'],
 ['26','Utility trolley','lab',25,'floor',65,'medical supply cart rolling'],
 ['27','Microscope','lab',13,'tabletop',32,'biology science laboratory'],
 ['28','Backpack','school',15,'floor',35,'school bag rucksack'],
 ['29','Paper stack','office',1,'tabletop',20,'pile documents sheets'],
 ['30','School chair','school',14,'floor',61,'student seat desk'],
 ['31','Filing cabinet','office',1,'back',96,'file drawers storage'],
 ['32','Desk telephone','office',20,'tabletop',21,'phone landline reception'],
 ['33','Pencil cup','school',14,'tabletop',14,'pens holder stationery caddy'],
 ['34','Flip chart easel','office',2,'floor',83,'presentation pad board conference'],
 ['35','Library return box','school',7,'floor',60,'books drop bin'],
 ['36','Locker bay','school',15,'back',110,'school lockers storage'],
 ['37','Water fountain','school',15,'floor',62,'drinking bubbler'],
 ['38','Outdoor bin','outside',5,'edge',60,'trash garbage waste can litter'],
 ['39','Bike rack','outside',5,'floor',67,'bicycle parking stand'],
 ['40','Low hedge','outside',5,'barrier',100,'bush shrub plants garden'],
 ['41','Leafy park tree','outside',30,'edge',113,'leaves shade foliage'],
 ['42','Path light','outside',5,'edge',119,'lamp post streetlight lamppost'],
 ['43','Examination table','lab',6,'floor',86,'medical exam bed clinic patient'],
 ['44','Safety helmet','work',19,'tabletop',23,'hard hat hardhat construction ppe'],
 ['45','Toolbox','work',19,'tabletop',30,'tool box tools repair'],
 ['46','Payment terminal','shop',9,'tabletop',18,'credit card reader checkout register point of sale pos'],
 ['47','Shopping basket','shop',47,'floor',36,'groceries store market'],
 ['48','Kitchen island','shop',33,'counter',102,'home family counter worktop',.94],
 ['49','Rolling suitcase','work',28,'floor',61,'airport luggage baggage travel carry on'],
 ['50','Queue barrier','work',52,'barrier',80,'stanchions posts belt line airport'],
 ['51','Table microphone','office',8,'tabletop',25,'mic podcast recording audio stand'],
 ['52','Serving tray','shop',4,'tabletop',34,'food drinks restaurant'],
 ['53','Hearing rail','work',26,'barrier',150,'courtroom wooden railing gate judge'],
 ['54','Teacher’s lectern · plain','school',14,'counter',47,'teachers podium without microphone'],
 ['55','Rolling whiteboard · thin','school',14,'floor',90,'narrow board mobile white board classroom'],
 ['56','Potted plant','outside',14,'edge',70,'pot indoor planter greenery'],
 ['57','Café counter','shop',4,'counter',142,'coffee shop bar service',.94],
 ['58','Bistro table','shop',4,'floor',51,'dining restaurant café coffee',.93],
 ['59','Espresso machine','shop',4,'tabletop',39,'coffee maker café barista'],
 ['60','Rolling whiteboard · wide','school',14,'floor',90,'broad board mobile white board classroom'],
 ['61','Teacher’s lectern · with microphone','school',14,'counter',56,'teachers podium mic']
];
export function normalizeTerms(text){
 return text.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}
export const illustrations=rows.map(([no,name,group,room,place,size,tags,surface])=>({
 no,name,group:categories[group],room,place,size,surface,...propFiles[no],
 terms:normalizeTerms(['illustrated props',name,categories[group],place,tags].join(' '))
}));
export const propGroups=Object.values(categories);
export const propByDigest=new Map(illustrations.flatMap(entry=>[[entry.id,entry],[entry.source,entry]]));
export function matchesProp(entry,query,roomName=''){
 const text=entry.terms+' '+normalizeTerms(roomName);
 const words=normalizeTerms(query).replace(/^os *(?=\d)/,'').split(' ');
 return words.every(word=>/^\d+$/.test(word)?Number(word)===Number(entry.no):text.includes(word));
}
export const propURL=(no,ext)=>{
 const key=no+'.'+ext;
 // The single-file browser edition supplies inert inline data. The desktop
 // edition loads only the requested asset from its local application bundle.
 const embedded=document.getElementById('prop-file-'+key);
 return embedded?'data:image/'+ext+';base64,'+embedded.textContent:new URL('./illustrations/'+key,import.meta.url).href;
};
