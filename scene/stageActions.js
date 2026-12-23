import {design} from './design.js';
import {eligible} from './blocking.js';
import {itemCount,teachingPanel} from './props.js';
import {setRange} from './propMotion.js';
import {rangeFor,span,clamp} from './intervals.js';
import {displayName} from './look.js';

export const stageActions=[
 {name:'Point to the board',kind:'point'},
 {name:'Listen and nod',kind:'listen'},
 {name:'Reveal board items',kind:'reveal'},
 {name:'Show prop at playhead',kind:'show'}
];

export function actionProps(card,kind){
 return (card.blocking?.props||[]).filter(item=>kind==='point'?teachingPanel(item.kind):kind==='reveal'?itemCount(item.kind)>0:true);
}

export function applyStageAction(card,index,kind,role,target,at){
 const layout=design(card,index),active=eligible(layout);
 if(!active)throw Error('Choose a presenter or a scene from the Scene library first.');
 if(kind==='point'||kind==='listen'){
  if(role!=='host'&&(role!=='guest'||layout.layout!=='Workplace dialogue'))throw Error('Choose a character in this scene.');
  if(kind==='listen'){
   card[role+'Gesture']='Listen and nod';delete card[role+'Point'];return;
  }
  if(!actionProps(card,kind).some(item=>item.id===target))throw Error('Add a teaching board to this scene first.');
  card[role+'Gesture']='Point to board';card[role+'Point']=target;return;
 }
 if(kind!=='reveal'&&kind!=='show')throw Error('Choose a preset action.');
 const prop=actionProps(card,kind).find(item=>item.id===target);
 if(!prop)throw Error('Choose a prop in this scene.');
 if(kind==='reveal'){prop.revealItems=true;return}
 const start=clamp(Math.round(at),0,Math.max(0,span(card)-34));
 setRange(card,target,[start,null]);
 if(prop.reveal==='Still'&&prop.exit===undefined)prop.reveal='Fade';
}

export function stageActionPanel(api){
 const byId=id=>document.getElementById(id);
 const dialog=byId('stageActions'),action=byId('stageActionChoice'),role=byId('stageActionRole');
 const prop=byId('stageActionProp'),note=byId('stageActionNote'),preview=byId('previewStageAction'),apply=byId('applyStageAction');
 const canvas=byId('stageActionPreview'),context=canvas.getContext('2d');
 let opened,frame=0;
 for(const item of stageActions)action.add(new Option(item.name,item.kind));
 function refresh(){
  const kind=action.value,targets=actionProps(opened.card,kind);
  const needActor=kind==='point'||kind==='listen',needProp=kind!=='listen';
  byId('stageActionRoleField').hidden=!needActor;byId('stageActionPropField').hidden=!needProp;
  prop.replaceChildren(...targets.map(item=>new Option(item.text||item.kind,item.id)));
  const available=eligible(design(opened.card,opened.index));
  const ready=available&&(!needProp||targets.length);
  preview.disabled=apply.disabled=!ready;
  note.textContent=!available?'Choose a presenter or a scene from the Scene library first.':
   ready?'':kind==='reveal'?'Add a checklist, chart, process board, or comparison board first.':
   kind==='point'?'Add a teaching board first.':'Add a prop first.';
  if(ready)paint(false);
  else context.clearRect(0,0,canvas.width,canvas.height);
 }
 function changed(){
  const draft=structuredClone(opened.card);
  applyStageAction(draft,opened.index,action.value,role.value,prop.value,opened.local);
  return draft;
 }
 function paint(animate){
  cancelAnimationFrame(frame);
  const draft=changed(),kind=action.value;
  const [start,end]=rangeFor(draft,kind==='point'||kind==='listen'?role.value:prop.value);
  const lead=kind==='show'?Math.max(0,start-300):start;
  const limit=kind==='reveal'?end:Math.min(end,lead+2700);
  const draw=api.render(draft,context);
  draw(animate?lead:(kind==='show'?start+260:lead+600));
  if(!animate)return;
  const now=performance.now();
  function tick(time){
   const u=clamp((time-now)/2600,0,1);
   draw(lead+(limit-lead)*u);
   if(u<1)frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 const trigger=byId('openStageActions');
 trigger.onclick=()=>{
  const {role:preferred,action:requested}=trigger.dataset;delete trigger.dataset.role;delete trigger.dataset.action;
  opened=api.current();if(!opened)return;
  const d=design(opened.card,opened.index);
  role.replaceChildren(new Option(displayName(opened.card,d,'host'),'host'));
  if(d.layout==='Workplace dialogue')role.add(new Option(displayName(opened.card,d,'guest'),'guest'));
  role.value=preferred==='guest'&&d.layout==='Workplace dialogue'?'guest':'host';
  action.value=stageActions.some(item=>item.kind===requested)?requested:'point';
  api.pause();refresh();dialog.showModal();
 };
 action.onchange=refresh;
 role.onchange=prop.onchange=()=>paint(false);
 preview.onclick=()=>paint(true);
 apply.onclick=()=>{
  try{
   if(opened.card!==api.current()?.card)throw Error('Open Preset actions from the scene to change.');
   const name=stageActions.find(item=>item.kind===action.value).name;
   api.commit(changed(),name+' applied.');dialog.close();
  }catch(error){note.textContent=error.message}
 };
 dialog.onclose=()=>cancelAnimationFrame(frame);
 byId('cancelStageAction').onclick=()=>dialog.close();
}
