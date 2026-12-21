import assert from 'node:assert/strict';
import test from 'node:test';
import {lessonClock,sceneTarget,replaceScene} from '../dist/scene/sceneTiming.js';

function fake(){
 const frames=[];
 const voice={paused:true,readyState:0,currentTime:0};
 const head=lessonClock(voice,a=>{a.readyState=0;a.currentTime=0;a.paused=true},ms=>frames.push(ms));
 const deliver=()=>{voice.readyState=1;voice.onloadedmetadata()};
 return {head,voice,frames,deliver}
}
test('When metadata arrives late, the last explicit selection wins',()=>{
 const {head,voice,frames,deliver}=fake();
 head.load([],0);head.seek(7000);head.seek(12150);
 voice.currentTime=0;
 assert.equal(head.read(),12150);deliver();
 assert.equal(voice.currentTime,12.15);
 assert.equal(frames.at(-1),12150);
});
test('A queued loadedmetadata notification cannot reselect the old scene',()=>{
 const {head,voice,deliver}=fake();
 head.load([],0);voice.readyState=1;head.seek(590123);
 deliver();assert.equal(head.read(),590123);
 head.seek(12150);deliver();assert.equal(head.read(),12150);
});
test('No jump or pause during playback on an already progressing clip',()=>{
 const {head,voice,deliver}=fake();
 head.load([],10000);
 voice.currentTime=10.31;voice.paused=false;deliver();
 assert.equal(head.read(),10310);assert.equal(voice.paused,false)
});
test('A new mix supersedes the last one and can start at zero',()=>{
 const {head,voice,deliver}=fake();
 head.load([],20000);head.load([],0);
 voice.currentTime=20;deliver();
 assert.equal(voice.currentTime,0);assert.equal(head.read(),0);
 assert.throws(()=>head.seek(NaN),/valid point/)
});
test('A character dialog follows its opening card, even if the playhead moves',()=>{
 const cards=[{id:'a',text:'one'},{id:'b',text:'two'}],project={cards};
 const first=cards[0],second=cards[1];
 const draft={...second,hostGesture:'Present'};
 const index=sceneTarget(project,1,second,draft);
 const result=replaceScene(cards,index,draft);
 assert.equal(result[0],first);assert.equal(result[1],draft);
 assert.equal(project.cards[1],second);
 assert.throws(()=>sceneTarget(project,0,second,draft),/changed/);
 assert.throws(()=>replaceScene(cards,0,draft),/changed/);
 assert.throws(()=>replaceScene(cards,2,draft),/changed/);
});
test('Replacing a project invalidates a pending dialog even when IDs match',()=>{
 const old={id:'same',text:'first'};
 const reload={cards:[{...old,text:'newer version'}]};
 assert.throws(()=>sceneTarget(reload,0,old),/changed/);
 assert.equal(reload.cards[0].text,'newer version');
})

