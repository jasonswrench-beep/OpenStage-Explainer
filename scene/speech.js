import {maxMs} from "./duration.js";
import {audioAlignment} from './production.js';
import {strength} from './movement.js';
import {clamp} from './intervals.js';
export const lips=['Closed','Open','Round','Wide','Teeth','Tongue','Consonants'];
export const speakers=['Left','Right','Off'];
const validList=(a,values,mouth)=>a===undefined||Array.isArray(a)&&a.length<=128&&a.every((e,i)=>Array.isArray(e)&&e.length===(mouth?3:2)&&Number.isInteger(e[0])&&e[0]>=0&&e[0]<maxMs&&(!i||e[0]>a[i-1][0])&&values.includes(e[1])&&(!mouth||Number.isInteger(e[2])&&e[2]>0&&e[2]<=2000));
export const validSpeech=c=>(c.dialogueLine===undefined||typeof c.dialogueLine==='boolean')&&validList(c.turns,speakers,false)&&validList(c.lipKeys,lips,true)&&[undefined,'Quiet','Normal','Noisy'].includes(c.gate);
export function splitSpeech(src,out,cut,second){
 delete out.turns;delete out.lipKeys;
 if(second){
  const carry=src.turns?.findLast(([at])=>at<=cut);
  if(carry)out.turns=[[0,carry[1]]]
 }
 for(const [t,v] of src.turns||[]){
  if(second?t>cut:t<cut)(out.turns??=[]).push([second?t-cut:t,v])
 }
 for(const [t,v,d] of src.lipKeys||[]){
  const stop=Math.min(t+d,src.lipKeys.find(([at])=>at>t)?.[0]??Infinity);
  const a=second?Math.max(t,cut):t,b=second?stop:Math.min(stop,cut);
  if(a<b)(out.lipKeys??=[]).push([second?a-cut:a,v,b-a])
 }
}
export function turnAt(card,d,t){
 const next=card.turns?.findLast(([at])=>at<=t)?.[1];
 if(next==='Off')return 'Off';
 return d.layout==='Workplace dialogue'?next||d.speaker:'Left'
}
// Cache short windows per take. Seeking and exporting evaluate the same curve.
const curves=new WeakMap();
export function envelope(pcm){
 if(!pcm?.length)return [];
 if(curves.has(pcm))return curves.get(pcm);
 const values=new Float32Array(Math.ceil(pcm.length/441));
 for(let j=0;j<values.length;j++){
  let power=0,n=0;
  for(let i=j*441;i<Math.min(pcm.length,(j+1)*441);i+=3){power+=pcm[i]*pcm[i];n++}
  values[j]=Math.sqrt(power/n)
 }
 curves.set(pcm,values);return values
}
export function speechAt(card,pcm,t,still){
 const silent={level:0,form:'Closed'};
 if(still||card.gain===0||card.lip==='Closed'||t<0||t>=card.ms)return silent;
 const key=card.lipKeys?.findLast(([a])=>a<=t);
 if(key&&t<key[0]+key[2])return {form:key[1],level:({Closed:0,Open:.92,Round:.68,Wide:.52,Teeth:.3,Tongue:.5,Consonants:.38})[key[1]]};
 const local=t-(card.lag||0);
 if(local<0||local>=card.ms)return silent;
 const [floor,scale]=card.gate==='Quiet'?[.002,25]:card.gate==='Noisy'?[.027,10]:[.007,14];
 const env=envelope(pcm),position=local/10,n=Math.floor(position),offset=position-n;
 const left=env[n]||0,right=env[n+1]||0,near=left+(right-left)*offset;
 const ahead=env[n+2]||0,behind=env[n-1]||0;
 const level=(behind+2*left+2*near+2*right+ahead)/8;
 // A quiet center closes the mouth during pauses without snapping between frames.
 const voiced=clamp((Math.max(near,(behind+left+right+ahead)/4)-floor)/(floor*1.3),0,1);
 const open=strength(card,Math.tanh(Math.max(0,level-floor)*scale)*voiced);
 if(open<.075)return silent;
 // Approximate vowel shapes using supplied words and their estimated boundaries.
 const marks=audioAlignment(card)??(Array.isArray(card.marks)?card.marks:[]),i=marks.findLastIndex(at=>at<=local);
 const word=i<0||card.untranscribed?'':card.text.split(/\s+/)[i]||'';
 const end=marks[i+1]??card.speechMs??card.ms;
 const u=i<0?0:clamp((local-marks[i])/Math.max(1,end-marks[i]),0,.999);
 const part=word.toLowerCase().replace(/[^a-z]/g,'');
 const ch=part[Math.floor(u*part.length)]||'';
 if(ch&&/[mbp]/.test(ch)&&u<.72)return silent;
 const letter=Math.floor(u*part.length);
 const form=/[ouqw]/.test(ch)?'Round':/[iey]/.test(ch)?'Wide':/[fv]/.test(ch)?'Teeth':
  ch==='l'||part.slice(letter,letter+2)==='th'?'Tongue':/[drstz]/.test(ch)?'Consonants':'Open';
 return {level:open,form}
}
