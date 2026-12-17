import {invoke,decode,rate} from "./export.js";
import type {Card} from "./lesson.js";

export async function take(project:string, c:Card, input?:ArrayBuffer) {
  let bytes:ArrayBuffer;
  if(input)bytes=input;
  else if(c.take)bytes=await invoke<ArrayBuffer>("get_take",{project,digest:c.take});
  else bytes=await invoke<ArrayBuffer>("narrate",{text:c.text,voiceId:c.voiceId||null,pace:c.pace??1});
  const decoded=await decode(bytes.slice(0));
  if(decoded.length<1000||decoded.length>rate*120)throw Error("Use a recording between 0.1 and 120 seconds.");
  if(!c.take||input){
    const raw=new Uint8Array(32+bytes.byteLength);
    raw.set(new TextEncoder().encode(project));raw.set(new Uint8Array(bytes),32);
    c.take=await invoke<string>("put_take",raw);
    if(!input)c.origin="device";
  }
  const mono=decoded.getChannelData(0);
  let end=mono.length;
  if(c.origin==="recording"||c.origin==="import")end=mono.length;
  while(c.origin==="device" && end>rate*.2 && Math.abs(mono[end-1])<.001)end--;
  const size=Math.ceil((end+rate*.32)/(rate/30))*(rate/30);
  c.ms=size*1000/rate;
  c.speechMs=end*1000/rate;
  c.marks=estimate(c.text,mono,end);
  const chunk=new Float32Array(size);
  chunk.set(mono.subarray(0,Math.min(end+441,mono.length)));
  return chunk;
}
// Estimate word boundaries from word length, snapping toward quieter 10 ms windows.
export function estimate(text:string,pcm:Float32Array,end:number) {
  const weights=text.split(/\s+/).map(w=>Math.sqrt(w.length)+.8);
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
export function mix(clips:Float32Array[]){
  const length=clips.reduce((n,c)=>n+c.length,0);
  if(length>rate*300)throw Error("This preview supports five minutes per video. Please split this lesson.");
  const buffer=new AudioBuffer({numberOfChannels:1,length,sampleRate:rate});
  const samples=buffer.getChannelData(0);
  let start=0;
  for(const clip of clips){samples.set(clip,start);start+=clip.length;}
  return buffer;
}
export function wave(data:Float32Array){
  const result=new ArrayBuffer(44+data.length*2);
  const view=new DataView(result);
  const name=(i:number,t:string)=>new Uint8Array(result).set(new TextEncoder().encode(t),i);
  const u16=(i:number,x:number)=>view.setUint16(i,x,true);
  const u32=(i:number,x:number)=>view.setUint32(i,x,true);
  name(0,"RIFF");u32(4,result.byteLength-8);name(8,"WAVEfmt ");
  u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16);
  name(36,"data");u32(40,data.length*2);
  for(let i=0;i<data.length;i++)view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,data[i]))*32767),true);
  return result;
}
export function attach(audio:HTMLAudioElement,data:Float32Array){
  audio.pause();
  if(audio.src.startsWith("blob:"))URL.revokeObjectURL(audio.src);
  audio.src=URL.createObjectURL(new Blob([wave(data)],{type:"audio/wav"}));
}
