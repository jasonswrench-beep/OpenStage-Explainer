import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {restoredTiming} from "../dist/scene/timing.js";
test("a silent scene keeps its duration and has no word at zero",()=>{
  const card={origin:"import",continuous:true,take:"still",text:"",ms:4000,speechMs:4000,marks:[]};
  for(const text of [""," \n "])for(const marks of [[],[0],undefined])
    assert.deepEqual(restoredTiming({...card,text,marks},176400,176400,44100),{end:176400,size:176400,marks:[]});
});
import {formatExport} from "../dist/scene/bridge.js";
import {installCloseGuard} from "../dist/scene/close.js";

test("desktop ships the original reviewed character data and a static local worker",()=>{
  const source=JSON.parse(readFileSync("scene/source.json","utf8"));
  assert.equal(createHash("sha256").update(readFileSync("dist/scene/actors.js","utf8").replaceAll("\r\n","\n")).digest("hex"),source.actors);
  assert.match(readFileSync("dist/scene/localSync.js","utf8"),/new URL\('.\/alignment-worker.js'/);
  const html=readFileSync("dist/stage.html","utf8");
  assert.doesNotMatch(html,/Browser preview|Choose location and export|new Blob\(|<script>/);
  assert.match(html,/id="scriptFile"[^>]+\.docx/);
});
test("both classroom examples load their separate set before editor startup",()=>{
  const source=JSON.parse(readFileSync("scene/source.json","utf8"));
  assert.equal(source.locations.length,52);
  const campus=readFileSync("dist/scene/campus.jpg");
  assert.equal(createHash("sha256").update(campus).digest("hex"),source.campus);
  assert.ok(!source.locations.includes(source.campus));
  const code=readFileSync("dist/scene/launch.js","utf8");
  assert.match(code,/campus\.jpg[\s\S]*await classroom\.decode\(\)[\s\S]*window\.openStageCampus=classroom[\s\S]*await import\("\.\/studio\.js"\)/);
  const page=readFileSync("dist/stage.html","utf8");
  for(const id of ["animatedExample","peopleExample"])assert.ok(page.includes('id="'+id+'"'));
});
test("the new cast choice loads with the start form and saves existing scene fields",()=>{
  const html=readFileSync("dist/stage.html","utf8"),studio=readFileSync("dist/scene/studio.js","utf8");
  for(const id of ["browseInitialCast","initialCast","startHost","startGuest"])assert.ok(html.includes('id="'+id+'"'));
  assert.ok(html.indexOf('id="browseInitialCast"')<html.indexOf('id="edit"'));
  assert.match(studio,/startCast\.apply\(cards\)/);
  assert.match(studio,/startCast\.restore\(saved\.initialCast\)/);
  assert.match(readFileSync("dist/scene/startCast.js","utf8"),/isClassic/);
});
test("retain reviewed marks and actual alignment only for matching audio",()=>{
  const card={take:"old",text:"hello world",origin:"device",speechMs:1000,ms:40000/30,marks:[15,530]};
  assert.deepEqual(restoredTiming(card,44100,44099,44100),{end:44100,size:58800,marks:[15,530]});
  assert.equal(restoredTiming({...card,ms:1234},44100,44100,44100),undefined);
  assert.equal(restoredTiming(card,1000,1000,44100),undefined);
  assert.equal(restoredTiming({...card,marks:[50,40]},44100,44100,44100).marks,undefined);
  card.alignment={take:"old",text:card.text,starts:[0,331]};
  assert.deepEqual(restoredTiming(card,44101,44101,44100).marks,[0,331]);
  card.alignment.take="other";
  assert.deepEqual(restoredTiming(card,44101,44101,44100).marks,[15,530]);
});
test("player and manifest follow their own local movie names",()=>{
  const info={title:"Active listening",vtt:"WEBVTT",srt:"",transcript:"lesson",durationMs:2400,
    player:'<video src="OPENSTAGE_VIDEO_FILE"></video>'};
  assert.match(formatExport(info).player,/\.\/Lesson\.mp4/);
  const zip=formatExport({...info,bundle:true,sourceProject:{id:"id",revision:1}});
  assert.match(zip.player,/\.\/lesson\.mp4/);
  assert.equal(JSON.parse(zip.manifest).source,"source.osexplain");
  assert.equal(JSON.parse(formatExport({...info,bundle:true}).manifest).source,undefined);
});
test("close waits for saving and never races a busy export",async()=>{
  let handler,paused=true,closed=false,saves=0,cancelled=false;
  global.window={__TAURI__:{window:{getCurrentWindow:()=>({onCloseRequested:f=>{handler=f}})}}};
  await installCloseGuard({busy:()=>paused,hasImport:()=>false,report:()=>{},save:async()=>{saves++;await Promise.resolve();closed=true}});
  const event={preventDefault(){cancelled=true}};
  await handler(event);
  assert.ok(cancelled&&!closed&&!saves);
  cancelled=false;paused=false;
  await handler(event);
  assert.ok(!cancelled&&closed&&saves===1);
  delete global.window;
});
