import type { Paint } from "./render.js";
import { Output, BufferTarget, Mp4OutputFormat, CanvasSource, AudioBufferSource } from "mediabunny";

export type Cue = {start:number;end:number;text:string};
export const fps=30;
export const rate=44100;
export function vtt(cues: Cue[]) {
  const time=(ms:number)=>new Date(Math.round(ms)).toISOString().slice(11,23);
  const escape=(t:string)=>t.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return "WEBVTT\n\n"+cues.map(c=>time(c.start)+" --> "+time(c.end)+"\n"+escape(c.text)+"\n").join("\n");
}
export async function decode(bytes:ArrayBuffer) {
  return new OfflineAudioContext(1,1,rate).decodeAudioData(bytes);
}
export async function encode(paint:Paint, audio:AudioBuffer, cc:boolean, signal:AbortSignal, progress:(percent:number)=>void,aspect="wide") {
  if (typeof VideoEncoder==="undefined" || typeof AudioEncoder==="undefined")
    throw new Error("This device needs H.264 and AAC support. The lesson is still editable.");
  if(audio.length>rate*300)throw new Error("For this preview, divide lessons longer than five minutes.");
  const canvas=document.createElement("canvas");
  canvas.width=aspect==="wide"?1920:1080;canvas.height=aspect==="tall"?1920:1080;
  const c=canvas.getContext("2d",{alpha:false})!;
  const target=new BufferTarget();
  const output=new Output({format:new Mp4OutputFormat({fastStart:"in-memory"}),target});
  const movie=new CanvasSource(canvas,{codec:"avc",bitrate:4_000_000,hardwareAcceleration:"prefer-software"});
  const sound=new AudioBufferSource({codec:"aac",bitrate:128000});
  output.addVideoTrack(movie,{frameRate:fps});
  output.addAudioTrack(sound);
  const frames=Math.ceil(audio.length*fps/rate);
  try {
    await output.start();
    for(let i=0;i<frames;i++){
      signal.throwIfAborted();
      if(i%fps===0){
        const offset=i/fps*rate;
        const piece=new AudioBuffer({numberOfChannels:1,length:Math.min(rate,audio.length-offset),sampleRate:rate});
        audio.copyFromChannel(piece.getChannelData(0),0,offset);
        await sound.add(piece);
      }
      paint(c,i*1000/fps,cc);
      await movie.add(i/fps,1/fps);
      if(i%12===0){
        progress(Math.floor(100*i/frames));
        await new Promise(r=>setTimeout(r,0));
      }
    }
    signal.throwIfAborted();
    await output.finalize();
    signal.throwIfAborted();
    return target.buffer!;
  } catch(e) {
    if(output.state==="started")await output.cancel().catch(()=>{});
    throw e;
  } finally {
    canvas.width=canvas.height=1;
  }
}
type Invoke=<T>(cmd:string, args?:Record<string,unknown>|Uint8Array)=>Promise<T>;
export const invoke:Invoke=(cmd,args)=>(window as unknown as {__TAURI__:{core:{invoke:Invoke}}}).__TAURI__.core.invoke(cmd,args);
export async function save(mp4:ArrayBuffer, title:string, cues:Cue[], transcript:string) {
  const header=new TextEncoder().encode(JSON.stringify({title,vtt:vtt(cues),transcript}));
  const bytes=new Uint8Array(4+header.length+mp4.byteLength);
  new DataView(bytes.buffer).setUint32(0,header.length,true);
  bytes.set(header,4);bytes.set(new Uint8Array(mp4),4+header.length);
  return invoke<string>("save_video",bytes);
}
