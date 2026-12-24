// Older versions of WebKit can encode video but have no AudioEncoder. There the
// Mac program compresses the sound itself. Other systems never use this file.
import {CustomAudioEncoder,EncodedPacket,registerEncoder} from "./mediabunny.js";
import {invoke} from "./bridge.js";

export const nativeSound=typeof AudioEncoder==="undefined"&&/\bMacintosh\b/.test(globalThis.navigator?.userAgent??"");
const size=1024;
// AudioSpecificConfig: AAC-LC, the sample rate's number, one channel.
const rates=[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000];
export function description(rate){
  const index=rates.indexOf(rate);
  if(index<0)throw Error("Unsupported sample rate.");
  return new Uint8Array([2<<3|index>>1,(index&1)<<7|1<<3]);
}
export function* packets(data){
  const bytes=new Uint8Array(data),view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  for(let at=0;at<bytes.length;){
    const length=view.getUint32(at,true);
    if(!length||at+4+length>bytes.length)throw Error("Incomplete sound.");
    yield bytes.slice(at+4,at+4+length);
    at+=4+length;
  }
}
export class MacAac extends CustomAudioEncoder{
  static supports(codec,config){return codec==="aac"&&config.numberOfChannels===1&&rates.indexOf(config.sampleRate)>2}
  async init(){
    const rate=this.config.sampleRate;
    [this.id,this.priming]=await invoke("aac_begin",{rate,bitrate:Math.round(this.config.bitrate)});
    this.count=0;
  }
  send(data){
    const rate=this.config.sampleRate;
    for(const packet of packets(data)){
      const meta=this.count?undefined:{decoderConfig:{codec:"mp4a.40.2",numberOfChannels:1,sampleRate:rate,description:description(rate)}};
      // The encoder starts with silence. Placing it before zero keeps speech in step with the picture.
      this.onPacket(new EncodedPacket(packet,"key",(this.count*size-this.priming)/rate,size/rate),meta);
      this.count++;
    }
  }
  async encode(sample){
    const body=new Uint8Array(4+sample.numberOfFrames*4);
    new DataView(body.buffer).setUint32(0,this.id,true);
    sample.copyTo(body.subarray(4),{planeIndex:0,format:"f32-planar"});
    this.send(await invoke("aac_part",body));
  }
  async flush(){this.send(await invoke("aac_end",{id:this.id}));this.id=undefined}
  async close(){if(this.id!==undefined)await invoke("aac_end",{id:this.id});this.id=undefined}
}
if(nativeSound)registerEncoder(MacAac);
