import {addCast} from "./animated.js";
export const castCollections=['Classroom','Workplace','Laboratory','Advising','Coaching','Skills Practice'];

export const libraryCast={
 Maya:{groups:[0,1]}, Eli:{groups:[0,1]}, Noor:{groups:[0,2]}, Ben:{groups:[0,1]},
 Jules:{groups:[1,2]}, Iris:{groups:[0,1]}, Sam:{groups:[1,2]}, June:{groups:[0,1]},
 Leo:{groups:[1,2]}, Asha:{groups:[0,1]}, Kit:{groups:[0,2]}, Rosa:{groups:[0,2]},
 Nia:{groups:[0],role:'Educator',colors:['#7c4533','#221f33','#246b62','#99dbb6'],hair:0,outfit:'Cardigan',build:1.12,face:[.98,1.04],earrings:true},
 Mateo:{groups:[0,1],role:'Learner',colors:['#dc956b','#392634','#344f85','#edb660'],hair:5,outfit:'Pullover',build:.89,face:[.90,1.07]},
 Leila:{groups:[1],role:'Colleague',colors:['#bc795a','#503363','#385977','#e6b3cc'],hair:2,outfit:'Blazer',build:1.05,face:[.96,.97]},
 Oscar:{groups:[1],role:'Facilitator',colors:['#b7704f','#bbc4cd','#645249','#d4b18b'],hair:1,outfit:'Blazer',build:1.15,face:[1.08,.95],glasses:true,beard:true,mature:true},
 Hana:{groups:[2],role:'Instructor',colors:['#e7ad86','#242433','#46647b','#8bdbce'],hair:4,outfit:'Lab coat',build:.95,face:[.92,1.03],glasses:true},
 Dev:{groups:[2],role:'Lab partner',colors:['#995838','#281e2e','#376971','#f0c68b'],hair:3,outfit:'Lab coat',build:1.10,face:[1.04,1.05],glasses:true,beard:true},
 Ruth:{groups:[0,1],role:'Mentor',colors:['#f1b99d','#dddce4','#725467','#eab374'],hair:1,outfit:'Cardigan',build:1.02,face:[.95,1.02],earrings:true,mature:true},
 Jo:{groups:[0,2],role:'Learner',colors:['#89513e','#273043','#9a5634','#f2c170'],hair:6,outfit:'Utility jacket',build:.93,face:[1.03,.91],earrings:true},
 Amara:{groups:[0,3],role:'Academic advisor',colors:['#84513c','#2a333d','#695582','#bbd6b9'],hair:2,outfit:'Cardigan',build:.97,face:[.98,1.05],glasses:true,mature:true},
 Luis:{groups:[0,3],role:'College learner',colors:['#d69260','#483028','#2f6878','#efbb62'],hair:3,outfit:'Pullover',build:1.06,face:[.89,.98],earrings:true},
 Farah:{groups:[1,4],role:'Coach',colors:['#c38568','#283947','#284d66','#dfa787'],hair:5,outfit:'Blazer',build:1.12,face:[1.01,.95],earrings:true},
 Theo:{groups:[1,4],role:'Team member',colors:['#f3b795','#714a36','#336b67','#b4d5ac'],hair:1,outfit:'Button shirt',build:.96,face:[.97,1.10],beard:true},
 Simone:{groups:[1,5],role:'Skills instructor',colors:['#694232','#40334d','#8e443d','#e6c294'],hair:0,outfit:'Utility jacket',build:1.14,face:[1.03,1.02],glasses:true,earrings:true},
 Arjun:{groups:[0,5],role:'Trainee',colors:['#a66843','#222b39','#45618a','#badbd5'],hair:4,outfit:'Pullover',build:1.01,face:[.94,1.06],beard:true},
 'Classic Instructor':{groups:[0,3,5],role:'Illustrated instructor'},
 'Classic Coach':{groups:[1,4,5],role:'Illustrated coach'}
};

addCast(libraryCast, castCollections);
export const characterProfile=person=>libraryCast[person]||libraryCast.Maya;
export const characterSearchTerms=person=>{
 const {groups,role}=characterProfile(person);
 return [person,role,characterProfile(person).animated,...groups.map(index=>castCollections[index])].filter(Boolean).join(' ').toLowerCase();
};
export const defaultCostume=person=>characterProfile(person).outfit||'Button shirt';
