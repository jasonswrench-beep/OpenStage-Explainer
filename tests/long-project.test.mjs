import test from 'node:test';
import assert from 'node:assert/strict';
import {maxMs,maxSeconds,withinDuration,maxScenes,checkedSampleCount} from '../dist/scene/duration.js';
import {validTiming} from '../dist/scene/intervals.js';
import {parseCaptions} from '../dist/scene/imports.js';
import {captionTiming,productionScript} from '../dist/scene/production.js';
import {packageText} from '../dist/scene/lessonPackage.js';

test('Exactly ten minutes fits, including floating point scene accumulation',()=>{
 assert.equal(maxScenes,90);
 assert.equal(maxSeconds,600);assert.equal(maxMs,600000);
 assert.equal(withinDuration(600000),true);
 assert.equal(withinDuration(300000.00000000006+300000),true);
 for(const invalid of [600000+1000/44100,600001,-1,NaN,Infinity,'600000',null])
   assert.equal(withinDuration(invalid),false);
});
test('The total includes pauses and counts repeated takes each time',()=>{
 const rate=44100;
 const clip={length:rate*9};
 const clips=new Map([['voice',clip]]);
 const cards=Array.from({length:60},()=>({take:'voice',hold:1000}));
 assert.equal(checkedSampleCount(cards,clips,rate),600*rate);
 cards[59].hold=1500;
 assert.throws(()=>checkedSampleCount(cards,clips,rate),/ten minutes/i);
 cards[59].hold=1000;clip.length+=1;
 assert.throws(()=>checkedSampleCount(cards,clips,rate),/ten minutes/i);
});
test('Missing sound and invalid pauses are rejected before mixing',()=>{
 assert.throws(()=>checkedSampleCount([{take:'no'}],new Map(),44100),/missing/i);
 for(const hold of [NaN,-500,Infinity,'5']){
   assert.throws(()=>checkedSampleCount([{take:'a',hold}],new Map([['a',{length:500}]]),44100),/pause/i);
 }
});
test('SRT and VTT end times include the ten-minute boundary',()=>{
 const vtt='WEBVTT\n\n00:05:30.000 --> 00:10:00.000\nLast point.';
 const srt='1\n00:05:30,000 --> 00:10:00,000\nLast point.';
 const expected=[{start:330000,end:600000,text:'Last point.'}];
 assert.deepEqual(parseCaptions(vtt),expected);
 assert.deepEqual(parseCaptions(srt),expected);
 assert.throws(()=>parseCaptions(vtt.replace('10:00.000','10:00.001')),/ten minutes/);
 assert.throws(()=>parseCaptions(srt.replace('10:00,000','10:00,001')),/ten minutes/);
 assert.throws(()=>parseCaptions(srt+'\n\n'+srt),/nonoverlapping/);
});
test('Long cue and bookmark intervals keep exclusive end times',()=>{
 assert.ok(validTiming({intervals:{heading:[300000,600000]},bookmarks:[{at:599999,name:'Recap'}]}));
 assert.ok(!validTiming({intervals:{heading:[600000,null]}}));
 assert.ok(!validTiming({intervals:{heading:[599999,600001]}}));
 assert.ok(!validTiming({bookmarks:[{at:600001,name:'Late'}]}));
});
test('Final spoken cue remains tied to the right start and end',()=>{
 const c=captionTiming(['Wait.','Speak.'],[0,650],598000,2000);
 assert.equal(c[0].start,598000);
 assert.equal(c.at(-1).end,600000);
 assert.equal(c[1].start,c[0].end);
});
test('Portable player accepts 600 seconds and rejects a further millisecond',()=>{
 const data={title:'Listening',vtt:'WEBVTT\n',srt:'',transcript:'',player:'<video src="OPENSTAGE_VIDEO_FILE"></video>',durationMs:600001};
 assert.throws(()=>packageText(data,false),/incomplete/);
 data.durationMs=600000;
 const result=packageText(data,false);
 assert.equal(JSON.parse(result[0][1]).durationMs,600000);
 assert.equal(new Map(result).get('lesson.html'),'<video src="./lesson.mp4"></video>');
});
test('Formatted production rows retain hints up to the last frame',()=>{
 const text='Visual | Narration\n[00:00-05:30] Clock | Review the first step.\n[05:30-10:00] Calendar | Agree on a date.';
 assert.equal(productionScript(text).timeHints,true);
 assert.equal(productionScript(text.replace('10:00','10:01')).timeHints,false);
});

