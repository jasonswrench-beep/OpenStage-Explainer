import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {changedScenes, recentDetails, recoveryRows} from "../dist/scene/recovery.js";

const ready={title:"Presentation B",revision:5,version:"1797875593224925",when:"1797875593224925",
  scenes:15,state:"ready",missing:[],hasScript:true,change:{scene:10,fields:["background"]}};

test("only the newest complete version is marked, even after a broken save or script draft",()=>{
  const bad={state:"unreadable",version:"1797875593224999",when:"1797875593224999",missing:[]};
  const rows=recoveryRows([bad,{...ready,state:"draft"},ready,{...ready,revision:4,title:"Presentation A"}]);
  assert.deepEqual(rows.map(r=>r.label),["Unavailable","Script draft","Latest complete","Complete"]);
  assert.deepEqual(rows.map(r=>r.action),["","Recover script only","Open as a copy","Open as a copy"]);
  assert.equal(rows[2].version,ready.version);
  assert.equal(rows[2].note,"Scene 10 background changed");
  assert.match(rows[2].detail,/Save 5.*15 scenes/);
  assert.match(rows[1].note,/Only the saved script/);
  assert.match(rows[0].note,/could not be verified/);
  assert.match(recentDetails({recovered:true}),/Latest save unreadable/);
  assert.match(recentDetails({unreadable:true,when:bad.when}),/No readable saves/);
  assert.match(recentDetails({...ready,scenes:1}),/^1 scene ·/);
});

test("damaged media requires an explicit script-only action and a saved script",()=>{
  const damaged={...ready,state:"missing",missing:["Scene 10 narration","Background music"]};
  const [script,empty,unknown]=recoveryRows([damaged,{...damaged,hasScript:false},{...ready,state:"future"}]);
  assert.equal(script.action,"Recover script only");
  assert.equal(script.scriptOnly,true);
  assert.match(script.note,/Scene 10 narration, Background music/);
  assert.equal(empty.action,"");
  assert.equal(unknown.action,"");
  assert.ok(!script.latest);
  assert.equal(changedScenes({scene:10,fields:["words","background"]}),"Scene 10 words and background changed");
  assert.equal(changedScenes({scene:1,fields:[]}),"Scene 1 changed");
  assert.equal(changedScenes({count:2}),"2 scenes changed");
  assert.equal(changedScenes({from:2,to:3}),"Scene count changed from 2 to 3");
  assert.equal(changedScenes(null),"");
});

test("Windows builds agree on the version, shared library identity and downgrade policy",()=>{
  const read=path=>readFileSync(path,"utf8");
  const {version}=JSON.parse(read("package.json"));
  const config=JSON.parse(read("src-tauri/tauri.conf.json"));
  assert.equal(config.version,version);
  assert.equal(JSON.parse(read("package-lock.json")).packages[""].version,version);
  assert.equal(read("src-tauri/Cargo.toml").match(/^version = "(.+)"/m)[1],version);
  assert.equal(read("src-tauri/Cargo.lock").match(/name = "openstage-explainer"\s+version = "(.+)"/)[1],version);
  assert.equal(config.identifier,"com.openstageauthor.explainer.preview95");
  assert.equal(config.bundle.windows.allowDowngrades,false);
  const html=read("dist/stage.html");
  assert.ok(html.includes("WINDOWS "+version.slice(2)));
  assert.ok(html.indexOf('id="examplesFolder"')<html.indexOf('id="script"'));
  assert.match(html,/id="lessonSteps"[\s\S]+Preview and edit scenes/);
  assert.match(html,/id="recoveryDialog"[^>]*aria-describedby="recoveryHelp"/);
});
