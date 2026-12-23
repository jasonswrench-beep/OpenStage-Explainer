import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {installCloseGuard} from "../dist/scene/close.js";

// The module asks the desktop shell once, as it loads, whether Author opened this window.
const calls=[];
globalThis.window={__TAURI__:{core:{invoke:async(command,args)=>{calls.push([command,args]);return null}}}};
const {job,burnCaptions,stageAspect,identifyScenes,sceneMap,giveToAuthor}=await import("../dist/scene/author.js");

test("on its own Explainer keeps its usual caption choice",()=>{
  assert.equal(job,null);
  assert.deepEqual(calls[0],["author_job",undefined]);
  assert.equal(burnCaptions(true),true);
  assert.equal(burnCaptions(false),false);
});
test("a new lesson takes the shape nearest the slide",()=>{
  for(const [width,height,shape] of [[1280,720,"wide"],[1024,768,"wide"],[800,800,"square"],[720,1280,"tall"]])
    assert.equal(stageAspect({width,height}),shape);
});
test("each scene has one identifier that later edits keep",()=>{
  let n=0;const make=()=>"made"+(++n);
  const cards=[{id:"a"},{},{id:"a"},{id:"x".repeat(65)}];
  assert.equal(identifyScenes(cards,make),3);
  assert.equal(new Set(cards.map(c=>c.id)).size,4);
  assert.equal(cards[0].id,"a");
  assert.equal(identifyScenes(cards,make),0);
  assert.deepEqual(sceneMap([{id:"a",heading:"Hello",chapter:"One"},{id:"b",text:"Bye"}],[0,1200.6]),
    [{id:"a",start:0,title:"One"},{id:"b",start:1201,title:"Bye"}]);
});
test("a return names the movie first and carries its words",async()=>{
  await giveToAuthor(7,{title:"Café"});
  const [command,body]=calls.at(-1);
  assert.equal(command,"return_to_author");
  assert.equal(new DataView(body.buffer).getUint32(0,true),7);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(body.subarray(4))),{title:"Café"});
});
test("closing an unsent lesson asks first and staying keeps the window",async()=>{
  let handler,answer=false,saves=0,asked="";
  window.confirm=text=>{asked=text;return answer};
  window.__TAURI__.window={getCurrentWindow:()=>({onCloseRequested:f=>{handler=f}})};
  await installCloseGuard({busy:()=>false,hasImport:()=>false,report(){},save:async()=>{saves++},question:()=>"Leave?"});
  let stopped=false;const event={preventDefault(){stopped=true}};
  await handler(event);
  assert.ok(stopped&&saves===0&&asked==="Leave?");
  answer=true;stopped=false;await handler(event);
  assert.ok(!stopped&&saves===1);
});
test("the Author path is added only to the desktop editor",()=>{
  const desktop=readFileSync("dist/scene/studio.js","utf8"),browser=readFileSync("scene/studio.js","utf8");
  assert.match(desktop,/await giveToAuthor\(finished/);
  assert.match(desktop,/burnCaptions\(input\("burn"\)\.checked\)/);
  assert.ok(!browser.includes("author.js")&&!browser.includes("giveToAuthor"));
  assert.match(readFileSync("dist/scene/bridge.js","utf8"),/"author_source"/);
});
