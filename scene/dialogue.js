import {maxScenes,tooMany} from './duration.js';
import {plan} from './lesson.js';
import {arrange} from './starters.js';
import {design} from './design.js';
import {displayName} from './look.js';
export function dialogue(source,columns,timed){
 const cards=[],roles=[],actors=[];
 for(const [i,line] of source.split(/\r?\n/).entries()){
  if(!line.trim()&&!timed)continue;
  let visual='',text=line;
  if(columns){
   const parts=line.split(/\t|\|/);visual=parts.shift().trim();text=parts.join(' ').trim();
   if(!i&&/^(visuals?|picture|action)$/i.test(visual)&&/^(narration|voice ?over|script)$/i.test(text))continue
  }
  const match=text.trim().match(/^([^:：]{1,28})[:：]\s*(.+)$/u);
  if(!match||!match[1].trim()||!match[2].trim())throw Error('Line '+(i+1)+' needs a name and words, for example Maya: What changed?');
  const name=match[1].trim(),key=name.toLowerCase();
  let role='Off';
  if(key!=='narrator'){
   let n=actors.findIndex(s=>s.toLowerCase()===key);
   if(n<0){if(actors.length>=2)throw Error('Use two onstage names and optionally Narrator. Check the name on line '+(i+1)+'.');n=actors.push(name)-1}
   role=n?'Right':'Left'
  }
  const rows=plan(visual+'|'+match[2].replaceAll('|',' '),true).cards;
  if(timed&&rows.length!==1)throw Error('Subtitle '+(i+1)+' must fit one scene. Shorten the line or turn off subtitle timing.');
  for(const row of rows){cards.push(row);roles.push(role)}
  if(cards.length>maxScenes)throw Error(tooMany)
 }
 if(!cards.length)throw Error('Enter one line per speaker.');
 cards.forEach((c,i)=>{
  const speaker=roles[i],ask=c.text.endsWith('?');
  arrange(c,i,'Class discussion');
  if(actors.length<2)c.layout='Definition';
  if(actors.length<2)c.blocking.host=4;
  if(actors[0])c.hostLook={name:actors[0]};
  if(actors[1])c.guestLook={name:actors[1]};
  c.speaker=speaker==='Right'?'Right':'Left';
  if(speaker==='Off'){c.turns=[[0,'Off']];c.pose='Listen'}
  else c.pose=ask?'Think':'Explain';
  for(const k of ['host','guest'])c[k+'Gesture']=speaker==='Off'?'Default':(k==='host')===(speaker==='Left')?(ask?'Ask':'Present'):'Nod';
  c.dialogueLine=true;
  if(visualTitle(c))c.heading=visualTitle(c)
 });
 return {cards,notes:[]}
}
function visualTitle(c){return c.visual&&c.visual.length<=45?c.visual:''}
export function transcript(cards, firstIndex=0){
 return cards.map((c,i)=>{
  const text=c.caption||(c.untranscribed?'':c.text);
  if(!text||!c.dialogueLine)return text;
  const d=design(c,firstIndex+i),first=c.turns?.find(([t])=>t===0)?.[1]||d.speaker;
  if(c.turns?.some(([t])=>t>0))return text;
  const name=first==='Off'?'Narrator':displayName(c,d,d.layout==='Workplace dialogue'&&first==='Right'?'guest':'host');
  return name+': '+text
 }).filter(Boolean).join(cards.some(c=>c.dialogueLine)?'\n':' ').trim()
}

// Preserve subtitle boundaries. An uncertain speaker is left for manual review.
export function mixedTurn(c,start,end){
 return c.turns?.some(([t])=>t>start&&t<end)
}
export function labelCaptions(project){
 if(!project.speakerLabels)return;
 let start=0;
 project.cards.forEach((c,i)=>{
  const d=design(c,i),end=start+(c.ms||0);
  if(d.layout==='Definition'||d.layout==='Workplace dialogue'){
   for(const cue of project.captions){
    if(cue.start<Math.round(start)||cue.start>=Math.round(end))continue;
    const a=cue.start-Math.round(start),b=cue.end-Math.round(start);
    if(mixedTurn(c,a,b))continue;
    const who=c.turns?.findLast(([t])=>t<=a)?.[1]||d.speaker;
    const name=who==='Off'?'Narrator':displayName(c,d,who==='Right'&&d.layout==='Workplace dialogue'?'guest':'host');
    if(!cue.text.toLowerCase().startsWith(name.toLowerCase()+':'))cue.text=name+': '+cue.text
   }
  }
  start=end+(c.hold||0)
 })
}
