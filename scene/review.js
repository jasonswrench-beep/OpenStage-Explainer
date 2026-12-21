import {mixedTurn} from "./dialogue.js";
import {rangeFor} from './intervals.js';
import {timing} from './lesson.js';
import {captionBand,sceneDescription} from './captionAccess.js';
export function review(p){
 const starts=timing(p),h=p.aspect==='tall'?1707:p.aspect==='square'?960:540;
 return p.cards.map((c,i)=>{
  const start=Math.round(starts[i]),end=Math.round(starts[i]+c.ms),flags=[];
  const cues=p.captions.filter(q=>q.start>=start&&q.start<end);
  if(p.speakerLabels&&cues.some(q=>mixedTurn(c,q.start-start,q.end-start)))flags.push('Speaker changes inside a caption. Its automatic speaker label is omitted.');
  if(!cues.length)flags.push('No caption text. Add the spoken words if this scene has narration.');
  if(cues.some(q=>q.text.replace(/\s+/g,' ').length*1000>20*(q.end-q.start)))flags.push('Fast captions. Consider shorter wording or more time.');
  if(c.gain===0)flags.push('Narration volume is zero.');
  if(c.reflection&&(c.hold??0)<5000)flags.push('The reflection has less than five seconds. Open Reflection pause to give learners more time.');
  if(c.turns?.some(([t])=>t>=c.ms)||c.lipKeys?.some(([t])=>t>=c.ms))flags.push('A speech adjustment starts after this recording ends.');
  if(c.lipKeys?.length&&c.lip==='Closed')flags.push('Closed mouth overrides your timed mouth shapes.');
  if(c.cameras?.some(([at])=>at>=c.ms+(c.hold||0)))flags.push('A camera change falls after the end of this scene.');
  if(c.cameras?.some(([at],j)=>j>0&&at-c.cameras[j-1][0]<500))flags.push('Camera changes are less than half a second apart.');
  if(c.blocking?.props?.some(p=>p.kind.endsWith('chart')&&!p.values))flags.push('This chart uses sample values. Enter your numbers in Stage.');
  if(c.mediaId&&!sceneDescription(p,c))flags.push('Imported artwork has no visual description. Add one in My media or Describe visuals.');
  if(c.overlay?.kind==='Lower third'&&p.captionDisplay?.position!=='top'&&cues.some(q=>q.start<end&&q.end>start))flags.push('Lower third and captions may compete for the bottom of the frame. Preview their timing.');
  if(!c.heading.trim())flags.push('No heading is shown.');
  if(c.voiceId==='silent'&&c.origin==='device')flags.push('Silent timing guide. Add audio before exporting a narrated version.');
  for(const m of c.marksOnStage||[]){
   const [a,b]=rangeFor(c,m.id),y=h*m.y/100;
   const radius=({Ring:73,Highlight:25,Spotlight:73,Step:30,Arrow:110,Underline:12,Check:40,Callout:125})[m.kind]*m.size/100;
   if(cues.some(q=>{
    const band=captionBand(h,q.text.split('\n').length,p.captionDisplay);
    return q.start<start+b&&q.end>start+a&&y+radius>=band.y&&y-radius<=band.y+band.boxHeight
   }))
    flags.push(m.kind+' is near the captions. Check its position.');
   if(b-a<500)flags.push(m.kind+' lasts under half a second.');
  }
  return {start,end,flags,text:c.caption||(c.untranscribed?'':c.text)}
 })
}
