import {teachingKits} from './teachingKits.js';
import {applySceneCollection} from './sceneCollections.js';

export const lessonCollections=[
 {id:'classroom',title:'Classroom',lead:'Teach a concept, discuss it, and recap.',host:'Nia',guest:'Mateo',
  scenes:['Classroom','Classroom Discussion','Classroom']},
 {id:'workplace',title:'Workplace Conversation',lead:'Open a conversation, explore both sides, and agree on a next step.',host:'Leila',guest:'Oscar',
  scenes:['Workplace Conversation','Workplace Conversation','Workplace Briefing']},
 {id:'lab',title:'Lab Demonstration',lead:'Introduce a setup, make an observation, and compare results.',host:'Hana',guest:'Dev',
  scenes:['Lab Demonstration','Lab Results','Lab Results']},
 {id:'worked',title:'Worked Example',lead:'Show the problem, work through it, and verify the result.',host:'Nia',guest:'Mateo',
  scenes:['Worked Example','Worked Example','Worked Example']},
 {id:'walkthrough',title:'Step-by-Step Walkthrough',lead:'Introduce a process and reveal its steps in order.',host:'Oscar',guest:'Leila',
  scenes:['Step-by-Step Walkthrough','Step-by-Step Walkthrough','Step-by-Step Walkthrough']},
 {id:'debrief',title:'Scenario Debrief',lead:'Review what happened, compare choices, and plan the next attempt.',host:'Leila',guest:'Oscar',
  scenes:['Scenario Debrief','Scenario Debrief','Scenario Debrief']},
 ...teachingKits.map(({id,title,lead,host,guest,phases})=>({id,title,lead,host,guest,scenes:phases.map(p=>p.name)}))
];

export const lessonCollection=id=>lessonCollections.find(item=>item.id===id);
export const validCollection=id=>id===undefined||Boolean(lessonCollection(id));

export function applyLessonCollection(cards,id,dialogue=false){
 const kit=lessonCollection(id);
 if(!kit)return;
 for(const [i,card] of cards.entries()){
  const phase=i===0?0:i===cards.length-1?2:1;
  const hostLook=dialogue?card.hostLook:undefined,guestLook=dialogue?card.guestLook:undefined;
  // A collection provides staging while the script continues to supply the words.
  applySceneCollection(card,i,kit.scenes[phase],false,dialogue);
  card.host=kit.host;card.guest=kit.guest;
  if(hostLook)card.hostLook=hostLook;
  if(guestLook)card.guestLook=guestLook;
  if(dialogue&&card.speaker==='Right'){
   card.hostGesture='Listen and nod';card.guestGesture='Present'
  }
 }
}
