import test from "node:test";
import assert from "node:assert/strict";
import {EncoderFailure,withEncoder} from "../dist/encoder.js";
test("automatic video encoding tries supported hardware first, then restarts in software",async()=>{
 const calls=[],signal=new AbortController().signal;
 const result=await withEncoder("auto",signal,async()=>true,async k=>{
  calls.push(k);if(k==="prefer-hardware")throw new EncoderFailure("driver stopped");return 42
 },()=>calls.push("notice"));
 assert.equal(result,42);
 assert.deepEqual(calls,["prefer-hardware","notice","prefer-software"]);
});
test("software preference skips probes and automatic handles an unavailable device",async()=>{
 for(const mode of ["auto","software"]){
  let probes=0;
  const result=await withEncoder(mode,new AbortController().signal,async()=>{probes++;throw Error()},async k=>k,()=>assert.fail());
  assert.equal(result,"prefer-software");assert.equal(probes,mode==="auto"?1:0);
 }
});
test("cancellation and scene errors never trigger another export",async()=>{
 for(const cancel of [true,false]){
  const ac=new AbortController();let tries=0;
  await assert.rejects(withEncoder("hardware",ac.signal,async()=>false,async()=>{
   tries++;if(cancel){ac.abort();throw new EncoderFailure("stopped")}throw Error("paint")
  },()=>assert.fail()));
  assert.equal(tries,1);
 }
});
