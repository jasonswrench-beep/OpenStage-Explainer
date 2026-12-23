import test from "node:test";
import assert from "node:assert/strict";
import {assetCredits,sceneNumbers,sceneRanges,stillTime,validateCreditNotes} from "../dist/scene/materials.js";
import {lessonManifest} from "../dist/scene/lessonPackage.js";
import {maxScenes} from "../dist/scene/duration.js";
import {progressEstimate,elapsedLabel} from "../dist/scene/progress.js";

test("scene ranges are sorted, unique, one-based and bounded by this lesson",()=>{
  assert.deepEqual(sceneNumbers("5, 1, 3–5, 1-2",5),[1,2,3,4,5]);
  assert.deepEqual(sceneNumbers(" 1 , 3 - 4, 9 ",10),[1,3,4,9]);
  const all=sceneNumbers(" ALL ",maxScenes);
  assert.equal(all.length,maxScenes);
  assert.equal(sceneRanges(all),"1–"+maxScenes);
  assert.equal(sceneRanges([1,3,4,6,7,9]),"1, 3–4, 6–7, 9");
  for(const s of ["","0","-1","1.25","2-1","1,","1,all","1-4","(2)","1/2","1,,2","1, <b>2","../../secret","2-5000",null])
    assert.throws(()=>sceneNumbers(s,3),/Choose scenes/);
  assert.throws(()=>sceneNumbers("all",maxScenes+1));
});

test("the package references only the selected extras and uses stable file names",()=>{
  const basic={title:"Unit",durationMs:780000};
  const bare=lessonManifest(basic,false);
  for(const key of ["poster","posterScene","sceneImages","credits","source"])assert.equal(key in bare,false);
  const full=lessonManifest({...basic,posterScene:97,sceneImages:[2,101,1002],credits:"Attribution"},true);
  assert.equal(full.posterScene,97);assert.equal(full.poster,"Poster.png");
  assert.equal(full.credits,"Credits.txt");
  assert.deepEqual(full.sceneImages,["Scene-0002.png","Scene-0101.png","Scene-1002.png"]);
  assert.equal(full.source,"source.osexplain");
});

test("credits group referenced assets and keep paths, takes and speech edits private",()=>{
  const card={voiceId:"avatar:af_heart",origin:"device",text:"Unpublished script",take:"private-key",art:"Text",
    background:{id:"room"},blocking:{props:[{kind:"Image",mediaId:"item"}]}};
  const project={title:"Office hours",cards:[card,card,{...card,origin:"import",voiceId:undefined}],
    pronunciations:[{term:"QDA",say:"cue dee ay"}],
    backgrounds:[{id:"room",name:"Blue room",credit:"By Vera"}],
    media:[{id:"item",name:"C:\\Users\\Jason\\microphone.png",credit:"blob:local"},
      {id:"unused",name:"Never shown",credit:"By nobody"}]};
  const text=assetCredits(project,"Class notes\nhttps://example.org/credit\nfile:///secret",new Map(),
    ()=>({layout:"Definition",host:"Alex"}));
  assert.match(text,/Blue room · Scenes 1–3\n  By Vera/);
  assert.match(text,/Heart \(US\) · Scenes 1–2\n  Kokoro-82M by hexgrad/);
  assert.match(text,/Imported audio · Scene 3/);
  assert.match(text,/Check attribution and permission/);
  assert.match(text,/Class notes\nhttps:\/\/example.org\/credit/);
  assert.doesNotMatch(text,/private-key|Never shown|nobody|Jason|blob:|file:|Unpublished|cue dee ay|room\.png/);
});

test("shared credits keep the full note and warn before omitting private paths",()=>{
  const line="Author / illustrator. "+"Full attribution. ".repeat(75)+"https://example.org/studio";
  validateCreditNotes(line);
  assert.ok(assetCredits({title:"Credits",cards:[]},line,new Map(),()=>({})).includes(line));
  for(const value of ["C:\\Users\\Name\\voice.mp3","file:///hidden","/home/name/file","blob:private","data:image/png;base64,secret"]){
    assert.throws(()=>validateCreditNotes("Valid text\n"+value),/file paths/);
  }
  assert.throws(()=>validateCreditNotes("x".repeat(4001)),/4,000/);
});

test("stills stay inside the scene, progress stays quiet until enough work has completed",()=>{
  assert.equal(stillTime({ms:4800,speechMs:4000,hold:5000},7500),9500);
  assert.equal(stillTime({ms:1000},2000),2500);
  assert.equal(stillTime({ms:1,speechMs:100},300),300);
  assert.equal(elapsedLabel(780.99),"13:00");
  assert.equal(elapsedLabel(-1),"0:00");
  assert.equal(progressEstimate(1,120,20),"");
  assert.equal(progressEstimate(50,100,3),"");
  assert.equal(progressEstimate(25,100,30),"about 2 min left");
  assert.equal(progressEstimate(50,100,15),"about 15 s left");
  assert.equal(progressEstimate(100,100,25),"");
});
