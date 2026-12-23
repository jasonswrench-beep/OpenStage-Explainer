import {maxSeconds,tooLong} from "./duration.js";
import {EncoderFailure,withEncoder,encoderPreference} from "./encoder.js";
import {exportProfile,                  } from "./exportProfiles.js";
import {srt} from "./captionAccess.js";
                                         
import { Output, StreamTarget, Mp4OutputFormat, CanvasSource, AudioBufferSource } from "./mediabunny.js";

                                                        
const previewOpusFallback=true;
export const fps=30;
export const rate=44100;
export function vtt(cues       ) {
  const time=(ms       )=>new Date(Math.round(ms)).toISOString().slice(11,23);
  const escape=(t       )=>t.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
  return "WEBVTT\n\n"+cues.map(c=>time(c.start)+" --> "+time(c.end)+"\n"+escape(c.text)+"\n").join("\n");
}
export async function decode(bytes            ) {
  return new OfflineAudioContext(1,1,rate).decodeAudioData(bytes);
}
                   
                            
                                                                                           
function videoConfig(profile              ,hardwareAcceleration                     )                   {
 return {codec:"avc1.42002a",width:profile.width,height:profile.height,framerate:fps,bitrate:profile.bitrate,hardwareAcceleration};
}
export async function inspectExport(profile              )                       {
 if(typeof VideoEncoder==="undefined"||typeof AudioEncoder==="undefined")
  return {ok:false,problem:"Video encoding is unavailable in this app or browser. Use Save Project to keep the editable lesson."};
 const {audioBitrate}=profile;
 const canEncode=async(codec       )=>!!(await AudioEncoder.isConfigSupported({
  codec,sampleRate:rate,numberOfChannels:1,bitrate:audioBitrate
 }).catch(()=>null))?.supported;
 const mode=encoderPreference();
 const [aac,hardware,software]=await Promise.all([
  canEncode("mp4a.40.2"),
  mode==="software"?false:VideoEncoder.isConfigSupported(videoConfig(profile,"prefer-hardware")).then(s=>!!s.supported).catch(()=>false),
  VideoEncoder.isConfigSupported(videoConfig(profile,"prefer-software")).then(s=>!!s.supported).catch(()=>false)
 ]);
 const audio=aac?"aac":previewOpusFallback&&await canEncode("opus")?"opus":undefined;
 if(!audio)return {ok:false,problem:"MP4 export needs a compatible audio encoder. Use Save Project to keep the editable lesson."};
 if(!hardware&&!software)return {ok:false,problem:"H.264 encoding is unavailable at this size. Try the Classroom / LMS preset or save the editable lesson."};
 return {ok:true,audio,hardware,mode};
}
export async function encode(paint      , audio            , cc        , signal            , progress                       ,aspect="wide",fallback=()=>{},profile              =exportProfile("current",aspect)) {
  if(audio.length>rate*maxSeconds)throw new Error(tooLong);
  const {width,height,bitrate,audioBitrate}=profile;
  const capability=await inspectExport(profile);
  signal.throwIfAborted();
  if(!capability.ok)throw Error(capability.problem);
  const audioCodec=capability.audio;
  if(capability.mode==="hardware"&&!capability.hardware)fallback();
  const mode=capability.mode==="hardware"&&!capability.hardware?"software":capability.mode;
  return withEncoder(mode,signal,async()=>capability.hardware,async hardwareAcceleration=>{
  const canvas=document.createElement("canvas");
  canvas.width=width;canvas.height=height;
  const c=canvas.getContext("2d",{alpha:false}) ;
  // Keep MP4 metadata at the front. The muxer backfills the reserved index
  // through positional writes instead of buffering the entire movie.
  const frames=Math.ceil(audio.length*fps/rate);
  let id,writeError;
  const target=new StreamTarget(new WritableStream({
    async write({data,position}){
      signal.throwIfAborted();
      if(!data.length)return;
      const body=new Uint8Array(12+data.byteLength);
      const block=new DataView(body.buffer);
      block.setUint32(0,id,true);
      block.setBigUint64(4,BigInt(position),true);
      body.set(data,12);
      try{await invoke("video_part",body)}
      catch(error){writeError=error;throw error}
    }
  }),{chunked:true,chunkSize:2*1024*1024});
  const output=new Output({format:new Mp4OutputFormat({fastStart:"reserve"}),target});
  const movie=new CanvasSource(canvas,{codec:"avc",bitrate,hardwareAcceleration});
  const sound=new AudioBufferSource({codec:audioCodec,bitrate:audioBitrate});
  output.addVideoTrack(movie,{frameRate:fps,maximumPacketCount:frames+1});
  // Allow encoder priming, padding and 10 ms Opus packets.
  output.addAudioTrack(sound,{maximumPacketCount:Math.ceil(audio.length/rate*100)+64});
  let encoding=true;
  try {
    encoding=false;
    id=await invoke("begin_video");
    signal.throwIfAborted();
    encoding=true;
    await output.start();
    for(let i=0;i<frames;i++){
      encoding=false;signal.throwIfAborted();
      if(i%fps===0){
        const offset=i/fps*rate;
        const piece=new AudioBuffer({numberOfChannels:1,length:Math.min(rate,audio.length-offset),sampleRate:rate});
        audio.copyFromChannel(piece.getChannelData(0),0,offset);
        await sound.add(piece);
      }
      paint(c,i*1000/fps,cc);
      encoding=true;await movie.add(i/fps,1/fps);encoding=false;
      if(i%12===0){
        progress(Math.floor(100*(i+1)/frames),i+1,frames);
        await new Promise(r=>setTimeout(r,0));
      }
    }
    signal.throwIfAborted();
    encoding=true;await output.finalize();
    signal.throwIfAborted();
    return id;
  } catch(e) {
    if(output.state==="started")await output.cancel().catch(()=>{});
    if(id!==undefined)await invoke("cancel_video",{id}).catch(()=>{});
    if(writeError)throw writeError;
    if(encoding&&hardwareAcceleration==="prefer-hardware")throw new EncoderFailure(e);
    throw e;
  } finally {
    canvas.width=canvas.height=1;
  }
  },fallback);
}
                                                                                 
export const invoke       =(cmd,args)=>(window                                                 ).__TAURI__.core.invoke(cmd,args);
export async function save(mp4,title,cues,transcript,extras={}) {
  const header=new TextEncoder().encode(JSON.stringify({title,vtt:vtt(cues),srt:srt(cues),transcript,...extras}));
  const bytes=new Uint8Array(4+header.length);
  new DataView(bytes.buffer).setUint32(0,mp4,true);
  bytes.set(header,4);
  return invoke("finish_video",bytes);
}
