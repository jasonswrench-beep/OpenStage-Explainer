import {maxMs} from "./duration.js";
// Formatted production scripts keep one scene per visual beat.
const divider=/^\s*[-=+:|\s]{5,}$/;
const tableHeader=/^(?:time\s*(?:&|and|\/)\s*)?(?:visuals?|visual cues?|picture|action)\s*[|\t]\s*(?:voice\s*over(?: narration)?|narration|script)$/i;
const timing=/^\s*\[(\d+(?::\d{2}){1,2})\s*[-–—]\s*(\d+(?::\d{2}){1,2})\]\s*/;
const cells=line=>line.trim().replace(/^\|(.+)\|$/,'$1');
const compact=text=>text.trim().replace(/\s+/g,' ');
const clockMs=text=>text.split(':').reduce((n,k)=>n*60+Number(k),0)*1000;

export function productionScript(text){
 const lines=text.replace(/\r\n?/g,'\n').split('\n');
 const header=lines.findIndex((line,i)=>i<8&&tableHeader.test(cells(line)));
 const rowLooksTimed=lines.some(line=>timing.test(line)&&/[|\t]/.test(line));
 if(header<0&&!rowLooksTimed)return;
 const body=lines.slice(header+1);
 const firstData=body.findIndex(line=>/[|\t]/.test(line)&&!divider.test(line));
 const wrap=rowLooksTimed||body.slice(firstData+1).some(line=>divider.test(line));

 const title=lines.slice(0,Math.max(header,0)).find(line=>line.trim()&&!divider.test(line))?.trim().slice(0,58)||'';
 const rows=[];
 let row,breakBefore=true;
 for(const line of body){
  if(divider.test(line)){breakBefore=true;continue}
  if(!line.trim())continue;
  const parts=cells(line).split(/[|\t]/);
  if(parts.length<2){
   if(breakBefore&&rows.length)break; // Post-table notes and word counts.
   continue;
  }
  const visual=parts.shift(),voice=parts.join(' ');
  const stamps=timing.exec(visual);
  if(stamps||!wrap||breakBefore||!row){
   row={visual:[],voice:[],start:stamps?clockMs(stamps[1]):null,end:stamps?clockMs(stamps[2]):null};
   rows.push(row);breakBefore=false
  }
  row.visual.push(visual.replace(timing,''));
  row.voice.push(voice);
 }
 if(!rows.length)throw Error('Add a narration row under the two-column header.');
 if(rows.length>90)throw Error('Use up to 90 scenes in a production script.');
 const beats=rows.map((r,i)=>{
  const visual=compact(r.visual.join(' ')),narration=compact(r.voice.join(' '));
  if(!narration)throw Error('Add narration for visual cue '+(i+1)+'.');
  if(narration.length>1600||visual.length>1600||narration.split(/\s+/).some(word=>word.length>42))
   throw Error('Shorten the visual or narration in cue '+(i+1)+'.');
  return {...visualIdea(visual,narration),visual,narration,start:r.start,end:r.end};
 });
 const timeHints=beats[0].start===0&&beats.every((b,i)=>b.end>b.start&&b.end<=maxMs&&(!i||b.start>=beats[i-1].end));
 return {title,beats,timeHints};
}

export const beatNames={
 cafe:'Café and training costs',contrast:'Enjoyment and improvement',stairs:'Four-level staircase',
 survey:'Reaction survey',cups:'Latte art comparison',counter:'Behavior at the café',
 results:'Business results',reverse:'Plan backward from results',recap:'Four-level recap'
};
const levels=[
 [/^level one (?:is|:)\s*reaction/i,'survey','1. Reaction'],
 [/^level two (?:is|:)\s*learning/i,'cups','2. Learning'],
 [/^level three (?:is|:)\s*behavior/i,'counter','3. Behavior'],
 [/^level four (?:is|:)\s*results/i,'results','4. Results']
];
export function visualIdea(visual,narration){
 const level=levels.find(([re])=>re.test(narration));
 if(level)return {beat:level[1],heading:level[2]};
 if(/\bdonald kirkpatrick\b/i.test(visual))return {beat:'contrast',heading:'Enjoyment and improvement'};
 if(/\b(?:back down|work backward)\b/i.test(visual+' '+narration))return {beat:'reverse',heading:'Start with the result'};
 if(/\bstaircase\b/i.test(visual))return {beat:'stairs',heading:'Four steps, four questions'};
 if(/\bfour cards\b/i.test(visual)&&/\breaction\b.*\blearning\b.*\bbehavior\b.*\bresults\b/i.test(visual))return {beat:'recap',heading:'Ask all four questions'};
 if(/\bcaf[eé](?![\p{L}\p{N}])/iu.test(visual)&&/\bdid it work\?/i.test(visual))return {beat:'cafe',heading:'Did the training work?'};
 const icon=/\b(?:stair|steps?|sequence)\b/i.test(visual)?'Steps':
  /\b(?:survey|checklist)\b/i.test(visual)?'Check':
  /\b(?:chart|graph)\b/i.test(visual)?'Chart':
  /\b(?:compare|versus|before and after)\b/i.test(visual)?'Compare':undefined;
 return {icon};
}
export const validVisualBeat=v=>v===undefined||typeof v==='string'&&Object.hasOwn(beatNames,v);

export const spokenWords=text=>text.split(/\s+/).map(part=>part.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu,''));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function estimateSceneCuts(plan,pcm,rate,fallback){
 if(!plan.timeHints)return {cuts:fallback,labels:fallback.slice(0,-1).map((_,i)=>i?'Estimated from narration length':'Recording start')};
 const count=plan.beats.length,total=plan.beats.at(-1).end,labels=['Recording start'],cuts=[0];
 const hop=Math.round(rate*.02),levels=new Float32Array(Math.ceil(pcm.length/hop));
 for(let i=0;i<levels.length;i++){
  let sum=0,count=0;
  for(let j=i*hop;j<Math.min(pcm.length,(i+1)*hop);j+=6){sum+=pcm[j]*pcm[j];count++}
  levels[i]=Math.sqrt(sum/count)
 }
 const quietRuns=[];
 for(let i=0;i<levels.length;){
  if(levels[i]>.009){i++;continue}
  let j=i+1;while(j<levels.length&&levels[j]<=.009)j++;
  if(j-i>=6)quietRuns.push({time:Math.round((i*.30+j*.70)*hop),width:(j-i)*hop});
  i=j
 }
 for(let i=1;i<count;i++){
  const target=Math.round(plan.beats[i].start/total*pcm.length);
  const lo=cuts.at(-1)+Math.ceil(.1*rate),hi=pcm.length-Math.ceil(.1*rate)*(count-i);
  const radius=Math.min(3.4*rate,.34*(plan.beats[i].end-plan.beats[i].start)/1000*rate);
  let best=null,cost=Infinity;
  for(const candidate of quietRuns){
   if(candidate.time<lo||candidate.time>hi||Math.abs(candidate.time-target)>radius)continue;
   const score=Math.abs(candidate.time-target)/rate-Math.min(1,candidate.width/rate)*1.6;
   if(score<cost){cost=score;best=candidate}
  }
  cuts.push(best?.time??clamp(target,lo,hi));
  labels.push(best?'Near a pause · check by ear':'Scaled script cue · check by ear');
 }
 return {cuts:[...cuts,pcm.length],labels};
}

// Match known script text to timecoded words. Unmatched words remain provisional.
export function matchTranscript(plan,cues,duration){
 const sources=cues.flatMap(({text,start,end})=>{
  const words=spokenWords(text).filter(Boolean);
  return words.map((word,i)=>({word,at:Math.round(start+(end-start)*i/words.length)}))
 });
 const rows=plan.beats.map(b=>spokenWords(b.narration));
 const words=rows.flat(),n=words.length,m=sources.length;
 if(!n||!m||n>2500||m>3000||cues.at(-1).end>duration+50)
  throw Error('Check that the timed transcript fits this script and recording.');
 const width=m+1,table=new Uint16Array((n+1)*width);
 for(let i=1;i<=n;i++)for(let j=1;j<=m;j++){
  const at=i*width+j;
  table[at]=words[i-1]===sources[j-1].word?table[at-width-1]+1:Math.max(table[at-width],table[at-1]);
 }
 const matched=table[n*width+m];
 if(matched/n<.80||matched/m<.60)throw Error('The timed transcript did not match enough of these spoken words.');
 const starts=Array(n).fill(null);
 for(let i=n,j=m;i&&j;){
  const at=i*width+j;
  if(words[i-1]===sources[j-1].word&&table[at]===table[at-width-1]+1){starts[i-1]=sources[j-1].at;i--;j--;}
  else if(table[at-width]>=table[at-1])i--;
  else j--;
 }
 let offset=0;
 const wordStarts=rows.map(row=>starts.slice(offset,offset+=row.length));
 if(wordStarts.some(row=>row.filter(t=>t!==null).length/row.length<.62))
  throw Error('A scene could not be matched. Review the recording and script before using these subtitles.');
 const sceneStarts=wordStarts.map((row,i)=>!i?0:row[0]);
 if(sceneStarts.some((t,i)=>t===null||i&&t-sceneStarts[i-1]<100)||duration-sceneStarts.at(-1)<100)
  throw Error('The subtitles did not identify every scene opening. Check the opening words or adjust cuts by ear.');
 return {sceneStarts,wordStarts,matchRate:matched/n};
}

export function matchedMarks(values,start,end){
 if(!values?.length||values.every(t=>t===null))return;
 const found=values.flatMap((v,i)=>v===null?[]:[i]);
 if(!found.length)return;
 let right=0;
 return values.map((time,i)=>{
  if(time===null){
   while(right<found.length&&found[right]<i)right++;
   const a=found[right-1],b=found[right];
   const lo=a===undefined?start:values[a],hi=b===undefined?end:values[b];
   time=lo+(hi-lo)*(i-(a??-1))/((b??values.length)-(a??-1));
  }
  return clamp(Math.round(time-start),0,Math.max(0,Math.floor(end-start)-1))
 })
}

export function captionTiming(pairs,marks,offset,duration){
 let word=0;
 return pairs.map((text,i)=>{
  const start=marks[word]??0;word+=text.split(/\s+/).length;
  const end=marks[word]??duration;
  return {start:offset+Math.round(start),end:offset+Math.max(Math.round(start),Math.round(end)),text}
 }).filter(c=>c.end>c.start)
}

export function validProductionCard(card){
 const {alignment,visualBeat}=card;
 return validVisualBeat(visualBeat)&&(alignment===undefined||
  alignment&&typeof alignment.take==='string'&&/^[a-f0-9]{64}$/.test(alignment.take)&&
  typeof alignment.text==='string'&&alignment.text.length<=1600&&Array.isArray(alignment.starts)&&
  alignment.starts.length===alignment.text.split(/\s+/).length&&
  alignment.starts.every((t,i,list)=>Number.isInteger(t)&&t>=0&&t<maxMs&&(!i||t>=list[i-1])));
}
export function audioAlignment(card){
 const a=card.alignment;
 return a?.take===card.take&&a?.text===card.text&&a.starts.at(-1)<card.ms?a.starts:undefined
}
