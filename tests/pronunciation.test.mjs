import test from "node:test";
import assert from "node:assert/strict";
import {pronunciationRules,spokenText,changedReadings,retakeReadings} from "../scene/pronunciation.js";

const readings=[{term:"QDA",say:"Q D A"},{term:"open stage",say:"our studio"},{term:"stage",say:"platform"},{term:"our",say:"are"},{term:"C++",say:"cee plus plus"},{term:"Zoë",say:"Zo ee"},{term:"a.b?",say:"A B"}];
test("pronunciations use whole words, literal punctuation and long phrases once",()=>{
  assert.equal(spokenText("Open    Stage, OPEN stage and stage QDA (C++). Zoë, a.b? azb?",readings),"our studio, our studio and platform Q D A (cee plus plus). Zo ee, A B azb?");
  assert.equal(spokenText("stages, backStage, stage9, éstage, QDA_B, ours, C++V",readings),"stages, backStage, stage9, éstage, QDA_B, ours, C++V");
  assert.equal(spokenText("QDA."),"QDA.");
  assert.equal(spokenText("[$]",[{term:"[$]",say:"$1 dollar"}]),"$1 dollar");
});
test("rejects malformed, duplicate or excessively long readings",()=>{
  for(const value of [null,3,{},["QDA"],[{term:"",say:"Q"}],[{term:"x",say:"<speak>"}],[{term:"x",say:"a\nb"}],[{term:"y",say:"?".repeat(20)}],[{term:"x".repeat(81),say:"Y"}],[...readings,{term:"Open   stage",say:"O"}],Array(129).fill({})]){
    assert.throws(()=>pronunciationRules(value));
  }
  assert.throws(()=>spokenText("A ".repeat(50),[{term:"A",say:"b".repeat(160)}]),/too long/);
});
function example(){
  const card={origin:"device",voiceId:"avatar:af_heart",text:"Read QDA",caption:"Read QDA",take:"old",ms:5000,lipKeys:[[0,"a"]],cueWindow:[0,5000]};
  return {title:"Example",draft:"Read QDA",cards:[card,{...card,text:"Another line."},{...card,origin:"import"},{...card,origin:"recording"},{...card,voiceId:"silent"}]};
}
function options(extra={}){
  return {signal:new AbortController().signal,available:()=>true,progress:()=>{},read:async(c,r)=>{
    assert.equal(c.take,undefined);assert.equal(spokenText(c.text,r),"Read Q D A");
    c.take="new";c.ms=5250;return new Float32Array(5);
  },...extra};
}
test("retake stages just affected generated takes, without touching captions, imports or original",async()=>{
  const p=example();
  assert.deepEqual(changedReadings(p.cards,readings,[]),[0]);
  assert.deepEqual(changedReadings(p.cards,readings,[...readings,{term:"X",say:"Y"}]),[]);
  const update=await retakeReadings(p,readings,options());
  assert.equal(update.count,1);assert.equal(update.audio.get("new").length,5);
  assert.deepEqual(update.cards.slice(1),p.cards.slice(1));
  assert.equal(update.cards[0].text,p.cards[0].text);
  assert.equal(update.cards[0].caption,p.cards[0].caption);
  assert.equal(update.cards[0].lipKeys,undefined);
  assert.equal(update.cards[0].cueWindow,undefined);assert.deepEqual(p,example());
});
test("cancel, synthesis errors, missing voices and timing locks leave the lesson untouched",async()=>{
  const p=example(),cancel=new AbortController();
  await assert.rejects(retakeReadings(p,readings,options({signal:cancel.signal,read:async()=>cancel.abort()})),/aborted/i);
  await assert.rejects(retakeReadings(p,readings,options({read:async()=>{throw Error("Cannot read")}})),/Scene 1.*Cannot read/);
  await assert.rejects(retakeReadings(p,readings,options({available:()=>false})),/installed voice in scene 1/);
  assert.deepEqual(p,example());
  p.cards[0].locked=true;
  await assert.rejects(retakeReadings(p,readings,options()),/Unlock.*scene 1/);
  assert.equal(p.cards[0].take,"old");
});
