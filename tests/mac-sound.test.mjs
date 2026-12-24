import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MacAac,description,nativeSound,packets} from "../dist/scene/macSound.js";
import {EncodedPacket} from "../dist/scene/mediabunny.js";

test("the Mac's own sound encoder stays out of the way elsewhere",()=>{
  assert.equal(nativeSound,false);
  assert.match(readFileSync("dist/scene/export.js","utf8"),/import \{nativeSound\} from "\.\/macSound\.js"/);
});
test("the AAC description names the rate and one channel",()=>{
  assert.deepEqual([...description(44100)],[0x12,0x08]);
  assert.deepEqual([...description(48000)],[0x11,0x88]);
  assert.throws(()=>description(12345));
});
test("packets are read back whole and a cut one is refused",()=>{
  const data=new Uint8Array([2,0,0,0,7,8,1,0,0,0,9]);
  assert.deepEqual([...packets(data.buffer)].map(p=>[...p]),[[7,8],[9]]);
  assert.throws(()=>[...packets(data.slice(0,10).buffer)]);
});
test("sound goes to the program and comes back in step with the picture",async()=>{
  const calls=[],said=[];
  globalThis.window={__TAURI__:{core:{invoke:async(name,args)=>{
    calls.push(name);
    if(name==="aac_begin"){assert.deepEqual(args,{rate:44100,bitrate:96000});return [5,2112]}
    if(name==="aac_part"){
      const view=new DataView(args.buffer);
      assert.equal(view.getUint32(0,true),5);assert.equal(view.getFloat32(4,true),.5);
      return new Uint8Array([1,0,0,0,1,1,0,0,0,2]).buffer;
    }
    return new Uint8Array(calls.filter(c=>c==="aac_end").length>1?[]:[1,0,0,0,3]).buffer;
  }}}};
  const encoder=new MacAac();
  assert.ok(MacAac.supports("aac",{numberOfChannels:1,sampleRate:44100}));
  assert.ok(!MacAac.supports("opus",{numberOfChannels:1,sampleRate:48000}));
  Object.assign(encoder,{config:{sampleRate:44100,bitrate:96000},onPacket:(packet,meta)=>said.push([packet,meta])});
  await encoder.init();
  await encoder.encode({numberOfFrames:2,copyTo:to=>new DataView(to.buffer,to.byteOffset).setFloat32(0,.5,true)});
  await encoder.flush();await encoder.close();
  assert.deepEqual(calls,["aac_begin","aac_part","aac_end"]);
  assert.ok(said.every(([p])=>p instanceof EncodedPacket));
  assert.deepEqual(said.map(([p])=>Math.round(p.timestamp*44100)),[-2112,-1088,-64]);
  assert.equal(said[0][1].decoderConfig.codec,"mp4a.40.2");
  assert.equal(said[1][1],undefined);
  delete globalThis.window;
});
