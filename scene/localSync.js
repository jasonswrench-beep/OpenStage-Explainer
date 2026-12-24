import {maxSeconds} from "./duration.js";
import {workerSource,workerModel} from './speechBundle.js';

function downsample(input,rate){
 const step=rate/16000,output=new Float32Array(Math.floor(input.length/step));
 let rms=0;
 for(let i=0;i<output.length;i++){
  const start=Math.floor(i*step),end=Math.floor((i+1)*step);
  let sample=0;
  for(let j=start;j<end;j++)sample+=input[j];
  output[i]=sample/(end-start);
  rms+=output[i]**2;
 }
 if(Math.sqrt(rms/output.length)<.0008)throw Error('There is no audible narration to sync.');
 return output;
}
export function alignRecording(plan,pcm,rate,signal){
 return new Promise((resolve,reject)=>{
  const abortError=()=>new DOMException('Alignment canceled.','AbortError');
  if(signal.aborted){reject(abortError());return}
  if(typeof Worker!=='function'||typeof DecompressionStream!=='function')
   throw Error('Offline sync needs a current version of Edge, Chrome or macOS.');
  if(pcm.length<rate*.5||pcm.length>rate*maxSeconds)
   throw Error('Use at least half a second of narration and keep the decoded track under 768 MiB.');
  const reduced=downsample(pcm,rate);
  const url=URL.createObjectURL(new Blob([workerModel,workerSource],{type:'text/javascript'}));
  let worker,timeout;
  function finish(error,result){
   clearTimeout(timeout);worker?.terminate();URL.revokeObjectURL(url);
   signal.removeEventListener('abort',cancel);
   if(error)reject(error);else resolve(result);
  }
  function cancel(){finish(abortError())}
  try{worker=new Worker(url)}
  catch(error){finish(error);return}
  signal.addEventListener('abort',cancel,{once:true});
  timeout=setTimeout(()=>finish(Error('Offline sync timed out. Try a shorter recording.')),90000);
  worker.onerror=event=>{
   const detail=event.message;
   finish(Error(detail?"The local speech model could not open. "+detail:"The local speech model could not open. Use manual cuts, or update Edge, Chrome or macOS and open the lesson again."));
  };
  worker.onmessage=({data})=>data.error?finish(Error(data.error)):finish(null,data.result);
  worker.postMessage({rows:plan.beats.map(beat=>beat.narration),duration:Math.round(pcm.length/rate*1000),pcm:reduced.buffer},[reduced.buffer]);
 });
}
