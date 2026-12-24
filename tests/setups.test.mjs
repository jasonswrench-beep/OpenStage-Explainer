import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
// The drawing engine is a browser script. Names and setups need only its list of actors.
globalThis.window??=globalThis;
globalThis.IntersectionObserver??=class{observe(){}};
window.OpenStageActors??={list:[{id:'puppet-blue',name:'Blue puppet'},{id:'puppet-green',name:'Green puppet'}]};
const {dialogue,transcript}=await import('../dist/scene/dialogue.js');
const {capture,reuseSetup}=await import('../dist/scene/presets.js');
const lesson=()=>dialogue('Nadia: Can you take over?\nOwen: Yes, of course.\nNarrator: They agree.').cards;
test('A reused setup changes the stage but not who is speaking',()=>{
 const cards=lesson(),words=transcript(cards);
 cards[0].blocking.shot='Medium';
 const setup=capture(cards[0],0);
 cards.forEach((card,i)=>reuseSetup(card,i,setup));
 assert.equal(transcript(cards),words);
 assert.deepEqual(cards.map(c=>c.speaker),['Left','Right','Left']);
 assert.ok(cards.every(c=>c.blocking.shot==='Medium'));
 assert.deepEqual(setup,capture(cards[0],0));
});
test('A speaker keeps the words when the setup moves them to the other side',()=>{
 const cards=lesson(),swapped=dialogue('Owen: Hello.\nNadia: Hello.').cards;
 cards[1].turns=[[0,'Right'],[400,'Left'],[700,'Off']];
 reuseSetup(cards[1],1,capture(swapped[0],0));
 assert.equal(cards[1].speaker,'Left');
 assert.deepEqual(cards[1].turns,[[0,'Left'],[400,'Right'],[700,'Off']]);
 reuseSetup(cards[0],0,capture(swapped[0],0));
 assert.match(transcript([cards[0]]),/^Nadia: /);
});
test('Setups work between one-person and two-person scenes',()=>{
 const solo=dialogue('Owen: On my own.').cards[0],[pair]=lesson();
 reuseSetup(solo,0,capture(pair,0));
 assert.match(transcript([solo]),/^Owen: /);
 const alone=dialogue('Owen: On my own.').cards[0];
 reuseSetup(pair,0,capture(alone,0));
 assert.equal(pair.layout,'Definition');
});
test('The window title has no preview name',()=>{
 const title=/<title>([^<]*)/.exec(readFileSync('scene/stage.html','utf8'))[1].trim();
 assert.equal(title,'OpenStage Explainer');
});
