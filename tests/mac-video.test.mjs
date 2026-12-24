import test from "node:test";
import assert from "node:assert/strict";
import {fullRange,labelRange} from "../dist/scene/macVideo.js";
const hex=text=>Uint8Array.from(text.match(/../g),b=>parseInt(b,16));
// Written by WebKit on macOS 15 and by WebView2 on Windows for the same lesson.
const mac=hex("01420028ffe1000b27420028ab403c0113f2a001000428ce3c80");
const windows=hex("01640028ffe1001467640028ac16dc0f0044fcb37010d0104d04423701000468ee3cb0fdf8f800");
const space={primaries:"bt709",transfer:"iec61966-2-1",matrix:"bt709",fullRange:true};

test("a Mac video without a written range is labelled as video range",()=>{
  assert.equal(fullRange(mac),false);
  assert.equal(fullRange(mac.buffer),false);
  const meta={decoderConfig:{description:mac,colorSpace:space}};
  labelRange(null,meta);
  assert.deepEqual(meta.decoderConfig.colorSpace,{...space,fullRange:false});
});
test("a range the encoder wrote is kept",()=>{
  // Baseline 1080p with video_full_range_flag set.
  const bits="1"+"1"+"1"+"1"+"010"+"0"+"0000001111000"+"0000001000100"+"1"+"1"+"0"+"1"+"0"+"0"+"1"+"101"+"1";
  const body=bits.padEnd(Math.ceil(bits.length/8)*8,"0").match(/.{8}/g).map(b=>parseInt(b,2));
  const set=[0x67,66,0,40,...body];
  assert.equal(fullRange(Uint8Array.from([1,66,0,40,255,225,0,set.length,...set])),true);
});
test("other profiles and later packets keep their label",()=>{
  assert.equal(fullRange(windows),undefined);
  const meta={decoderConfig:{description:windows,colorSpace:space}};
  labelRange(null,meta);
  assert.equal(meta.decoderConfig.colorSpace.fullRange,true);
  labelRange(null,undefined);labelRange(null,{});
});
