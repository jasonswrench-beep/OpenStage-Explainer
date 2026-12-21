import {defaults,drawSet} from './blocking.js';
import {teachingKits} from './teachingKits.js';
import {design} from './design.js';

const panel=(kind,panel,text,fields={})=>({kind,panel,text,x:panel==='Left'?20:80,z:12,...fields});
const prop=(kind,x,z,fields={})=>({kind,x,z,...fields});

export const sceneCollections=[
 {name:'Classroom',description:'Teach a concept with a presenter and a three-step board.',place:'Seminar room',
  host:'Nia',hostMark:3,action:'Point to board',
  props:[panel('Process board','Right','Learning steps',{labels:['Introduce','Show an example','Check learning'],revealItems:true}),prop('Notebook',33,76,{color:'Pine'})]},
 {name:'Classroom Discussion',description:'Give the presenter and a learner room to talk through an idea.',place:'Seminar room',
  host:'Nia',guest:'Mateo',hostMark:3,guestMark:5,action:'Ask',reaction:'Listen and nod',
  props:[prop('Notice board',50,7,{size:105,text:'Discussion question'}),prop('Notebook',50,90,{color:'Pine'})]},
 {name:'Workplace Conversation',description:'Stage a two-person conversation with an editable comparison board.',place:'Training room',
  host:'Leila',guest:'Oscar',hostMark:3,guestMark:5,action:'Present',reaction:'Listen and nod',
  props:[prop('Comparison board',50,8,{size:116,text:'Two perspectives',labels:['What changed?','What comes next?']}),prop('Team table',50,87,{size:80,color:'Slate'})]},
 {name:'Workplace Briefing',description:'Present a plan and reveal its steps in order.',place:'Training room',
  host:'Oscar',hostMark:5,action:'Point to board',
  props:[panel('Process board','Left','Action plan',{labels:['Set the goal','Assign next steps','Confirm timing'],revealItems:true}),prop('Team table',78,77,{size:72,color:'Slate'})]},
 {name:'Lab Demonstration',description:'Introduce a demonstration with an observation bench and a preparation checklist.',place:'Demonstration lab',
  host:'Hana',hostMark:3,action:'Point to board',
  props:[panel('Checklist','Right','Before you begin',{labels:['Clear the bench','Gather materials','Record your setup'],revealItems:true,color:'Pine'}),prop('Demo workbench',27,91,{size:100,color:'Pine'})]},
 {name:'Lab Results',description:'Compare observations with two presenters and a shared results board.',place:'Demonstration lab',
  host:'Hana',guest:'Dev',hostMark:3,guestMark:5,action:'Present',reaction:'Listen and nod',
  props:[prop('Comparison board',50,8,{size:116,text:'Observations',labels:['First trial','Second trial'],color:'Pine'}),prop('Observation tray',48,93,{size:90,color:'Pine'})]},
 {name:'Worked Example',description:'Explain a problem with a board for the setup, work, and answer.',place:'Seminar room',
  host:'Nia',hostMark:3,action:'Point to board',
  props:[panel('Process board','Right','Work it out',{labels:['Set up the problem','Show the work','Check the answer'],revealItems:true,color:'Pine'}),prop('Notebook',42,76,{color:'Slate'})]},
 {name:'Step-by-Step Walkthrough',description:'Introduce a procedure and show the steps on an editable board.',place:'Training room',
  host:'Oscar',hostMark:5,action:'Point to board',
  props:[panel('Process board','Left','The procedure',{labels:['Prepare','Do the task','Verify the result'],revealItems:true,color:'Pine'}),prop('Lectern',75,81,{size:70,color:'Slate'})]},
 {name:'Scenario Debrief',description:'Let two colleagues compare what happened and what they would change.',place:'Training room',
  host:'Leila',guest:'Oscar',hostMark:3,guestMark:5,action:'Ask',reaction:'Listen and nod',
  props:[prop('Comparison board',50,8,{size:118,text:'Debrief',labels:['What happened?','What comes next?'],color:'Pine'}),prop('Team table',50,91,{size:75,color:'Slate'})]},
 ...teachingKits.flatMap(kit=>kit.phases.map((phase,index)=>({
  name:phase.name,description:phase.description,topic:kit.title,place:kit.place,
  host:kit.host,guest:kit.guest,hostMark:3,guestMark:5,action:phase.action,reaction:phase.reaction,
  shot:index===1?'Two-shot':'Wide',
  props:[
   prop(index===2?'Checklist':'Process board',50,6,{
    size:112,color:kit.id==='office-hours'?'Berry':kit.id==='coaching'?'Pine':'Ocean',
    text:phase.board,labels:phase.labels,revealItems:index!==1
   }),
   kit.id==='skills-practice'?prop('Demo workbench',50,91,{size:76,color:'Slate'}):
    prop('Team table',50,91,{size:kit.id==='office-hours'?67:78,color:'Slate'})
  ]
 })))
];

export const sceneCollection=name=>sceneCollections.find(scene=>scene.name===name);
export const sceneSearchTerms=scene=>[scene.name,scene.description,scene.topic,scene.place,scene.host,scene.guest,
 ...scene.props.flatMap(prop=>[prop.kind,prop.text,...prop.labels??[]])].filter(Boolean).join(' ').toLowerCase();

export function applySceneCollection(card,index,name,keepCast=false,preserveDialogue=false){
 const preset=sceneCollection(name);
 if(!preset)throw Error('Choose a scene from the library.');
 const current=design(card,index);
 const hasDialogue=current.layout==='Workplace dialogue'&&(keepCast||preserveDialogue||card.dialogueLine||card.turns?.some(([,speaker])=>speaker==='Right'));
 const duo=!!preset.guest||hasDialogue;
 card.layout=duo?'Workplace dialogue':'Definition';
 card.place=preset.place;
 if(keepCast){
  card.host=current.host;card.guest=current.guest;
 }else{
  card.host=preset.host;delete card.hostLook;delete card.guestLook;
  card.guest=preset.guest||'Mateo';
 }
 // Keep the narrator and words attached to the scene while staging a new shot.
 if(!card.speaker)card.speaker=current.layout==='Workplace dialogue'?current.speaker:'Left';
 card.pose='Explain';card.hostGesture=preset.action;
 card.guestGesture=duo?preset.reaction||'Listen and nod':'Default';
 const showArt=!!(card.mediaId||card.image)&&card.blocking?.showArt!==false;
 // Keep the board and any imported artwork visible in their separate areas.
 card.blocking={...defaults(),showDesk:false,showArt,shot:preset.shot||'Wide',host:preset.hostMark,guest:preset.guestMark??(preset.hostMark===5?3:5),
  props:preset.props.map((entry,i)=>({
   id:'prop'+i,size:100,text:'',color:'Ocean',front:false,reveal:'Still',...structuredClone(entry)
  }))};
 delete card.cameras;
 delete card.hostPoint;delete card.guestPoint;
 if(card.intervals){
  // New props have their own floor positions and visibility.
  for(const key of Object.keys(card.intervals))if(key.startsWith('prop')||key==='room'||key==='desk')delete card.intervals[key];
 }
 return card;
}

export function paintSceneThumbnail(ctx,name,style){
 const card=applySceneCollection({text:'Example',ms:3000,art:'Speech'},0,name);
 const {width,height}=ctx.canvas;
 ctx.clearRect(0,0,width,height);
 ctx.fillStyle='#e8efed';ctx.fillRect(0,0,width,height);
 const ratio=Math.min(width/880,height/266);
 ctx.save();ctx.translate((width-880*ratio)/2,(height-266*ratio)/2);
 ctx.scale(ratio,ratio);ctx.translate(-40,-137);
 drawSet(ctx,card,design(card,0),540,1300,1300,0,true,()=>{},style);
 ctx.restore();
}
