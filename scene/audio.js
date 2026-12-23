import {maxSeconds,tooLong} from "./duration.js";
import {spokenText} from "./pronunciation.js";
import {invoke,decode,rate} from "./export.js";
                                      

export async function storeAudio(project       ,bytes            ){
  const raw=new Uint8Array(32+bytes.byteLength);
  raw.set(new TextEncoder().encode(project));raw.set(new Uint8Array(bytes),32);
  return invoke        ("put_take",raw);
}
import {restoredTiming} from "./timing.js";
export async function take(project       , c, input, rules) {
  let bytes            ;
  if(input)bytes=input;
  else if(c.take)bytes=await invoke             ("get_take",{project,digest:c.take});
  else bytes=await invoke             ("narrate",{text:c.voiceId==="silent"?c.text:spokenText(c.text,rules),voiceId:c.voiceId||null,pace:c.pace??1});
  const decoded=await decode(bytes.slice(0));
  if(decoded.length<1000||decoded.length>rate*(c.continuous&&c.origin==="import"?maxSeconds:120))throw Error("Use a recording between 0.1 and 120 seconds.");
  const savedTake=!!c.take&&!input;
  if(!savedTake){
    c.take=await storeAudio(project,bytes);
    if(!input)c.origin="device";
  }
  const mono=decoded.getChannelData(0);
  let end=mono.length;
  if(c.origin==="recording"||c.origin==="import")end=mono.length;
  while(c.origin==="device" && c.voiceId!=="silent" && end>rate*.2 && Math.abs(mono[end-1])<.001)end--;
  const saved=savedTake?restoredTiming(c,mono.length,end,rate):undefined;
  if(saved)end=saved.end;
  const size=saved?.size??(c.continuous&&c.origin==="import"?end:Math.ceil((end+rate*.32)/(rate/30))*(rate/30));
  c.ms=size*1000/rate;
  c.speechMs=end*1000/rate;
  c.marks=saved?.marks??estimate(c.text,mono,end);
  const chunk=new Float32Array(size);
  chunk.set(mono.subarray(0,Math.min(end+441,mono.length)));
  return chunk;
}
// Estimate word boundaries from word length, snapping toward quieter 10 ms windows.
export function estimate(text       ,pcm             ,end       ) {
  const weights=(text.match(/\S+/g)??[]).map(w=>Math.sqrt(w.length)+.8);
  const sum=weights.reduce((a,b)=>a+b,0);
  let prefix=0,previous=-1;
  return weights.map(w=>{
    const mid=end*prefix/sum;prefix+=w;
    const radius=Math.min(rate*.09,end*w/sum*.3);
    let best=Infinity,point=mid;
    for(let k=Math.max(previous+1,Math.round(mid-radius));k<=Math.min(end-1,mid+radius);k+=110){
      let energy=0;
      for(let i=k;i<Math.min(k+441,end);i++)energy+=Math.abs(pcm[i]);
      const cost=energy+Math.abs(k-mid)/Math.max(radius,1);
      if(cost<best){point=k;best=cost;}
    }
    previous=Math.max(previous+1,point);
    return Math.round(previous*1000/rate);
  });
}
export function mix(clips               ){
  const length=clips.reduce((n,c)=>n+c.length,0);
  if(length>rate*maxSeconds)throw Error(tooLong);
  const buffer=new AudioBuffer({numberOfChannels:1,length,sampleRate:rate});
  const samples=buffer.getChannelData(0);
  let start=0;
  for(const clip of clips){samples.set(clip,start);start+=clip.length;}
  return buffer;
}
export function wave(data             ){
  const result=new ArrayBuffer(44+data.length*2);
  const view=new DataView(result);
  const name=(i       ,t       )=>new Uint8Array(result).set(new TextEncoder().encode(t),i);
  const u16=(i       ,x       )=>view.setUint16(i,x,true);
  const u32=(i       ,x       )=>view.setUint32(i,x,true);
  name(0,"RIFF");u32(4,result.byteLength-8);name(8,"WAVEfmt ");
  u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
  name(36,"data");u32(40,data.length*2);
  for(let i=0;i<data.length;i++)view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,data[i]))*32767),true);
  return result;
}
export function attach(audio                 ,data             ){
  audio.pause();
  if(audio.src.startsWith("blob:"))URL.revokeObjectURL(audio.src);
  audio.src=URL.createObjectURL(new Blob([wave(data)],{type:"audio/wav"}));
}
