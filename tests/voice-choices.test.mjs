import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {preferredReader,readerLabel,readerGroups,previewLine} from "../scene/voiceChoices.js";

const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
const all=JSON.parse(read("src-tauri/src/kokoro_voices.json"));
const starter=JSON.parse(read("src-tauri/src/kokoro_starter.json"));
const us=["win:david","Microsoft David","en-US"];
const heart=["avatar:af_heart","Heart","en-US"];
const george=["avatar:bm_george","George","en-GB"];
const silent=["silent","Silent timing",""];

test("Kokoro first for new scripts with English system fallback and browser timing",()=>{
  assert.equal(preferredReader([us,george,heart]),heart);
  assert.equal(preferredReader([us,george]),george);
  assert.equal(preferredReader([["sys","Other","it-IT"],us]),us);
  assert.equal(preferredReader([silent]),silent);
  assert.equal(preferredReader([]),undefined);
});
test("voices retain accent labels in secondary and cast menus",()=>{
  assert.equal(readerLabel(heart),"Heart · Kokoro US");
  assert.equal(readerLabel(george),"George · Kokoro UK");
  assert.equal(readerLabel(us),"David · en-US");
  assert.equal(readerLabel(silent),"Silent timing");
  const labels=readerGroups([heart,george,us]);
  assert.deepEqual([...labels.keys()],["Kokoro · American English","Kokoro · British English","System voices"]);
});
test("28 reviewed English voices with the 4/4/1/1 starter selection",()=>{
  assert.equal(starter[0],"af_heart");
  assert.ok(starter.includes("am_michael"));
  assert.equal(new Set(starter).size,10);
  for(const [group,full,base] of [["af",11,4],["am",9,4],["bf",4,1],["bm",4,1]]){
    const matches=key=>key.startsWith(group+"_");
    assert.equal(Object.keys(all).filter(matches).length,full);
    assert.equal(starter.filter(matches).length,base);
  }
  for(const voice of starter)assert.match(all[voice],/^[a-f0-9]{64}$/);
  assert.equal(new Set(Object.values(all)).size,28);
});
test("audition text matches native fast path and preview generator",()=>{
  const expected=JSON.stringify(previewLine);
  assert.ok(read("src-tauri/src/avatar_voice.rs").includes("PREVIEW_LINE: &str = "+expected));
  assert.ok(read("scripts/kokoro_samples.py").includes("LINE = "+expected));
  assert.ok(!read("scene/audio.js").includes("preview:true"));
});
