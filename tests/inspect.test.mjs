import test from 'node:test';
import assert from 'node:assert/strict';
import {tidy,clock,parseTrack,compareTracks,compareText,validateTrack,indexAt,validateFrame,frameStats,transcriptBody} from '../tools/video-check/inspect.mjs';
const srt='1\n00:00:00,000 --> 00:00:00,500\nA < B & my name\n\n2\n00:00:00,700 --> 00:00:01,000\nends here.\n';
const vtt='WEBVTT\n\n00:00:00.000 --> 00:00:00.500\nA &lt; B &amp; my name\n\n00:00:00.700 --> 00:00:01.000\nends here.\n';
const a=parseTrack(vtt,'vtt'),b=parseTrack(srt,'srt');
test('Only described transcripts separate lesson notes from speech',()=>{
 const notes='[00:00:00.000]\nChapter: Introduction\nVisual: A light\nMaya: Hello\n[00:00:01.000] Reflection: Why?\n\n[00:00:02.000]\nEli: Good morning.';
 assert.deepEqual(transcriptBody(notes),{body:'Maya: Hello Eli: Good morning.',described:true});
 assert.deepEqual(transcriptBody('Visual: A light\nChapter: Five'),{body:'Visual: A light Chapter: Five',described:false});
 assert.equal(transcriptBody('A regular sentence.').described,false)
});
test('Normalizes only line wrapping, Unicode normalization and escaped WebVTT text',()=>{
 assert.equal(tidy(' A\t  hard \r\nreturn '),'A hard return');
 assert.deepEqual(parseTrack('\uFEFF'+vtt.replaceAll('\n','\r\n'),'vtt'),a);
 compareTracks(a,b);
 assert.equal(compareText(a,'A < B & my \n name ends here.'),8);
 assert.throws(()=>compareText(a,'A < B & my name ends here!'),/word 8/);
});
test('Captions can have pauses. Boundaries use integer milliseconds, ends excluded.',()=>{
 validateTrack(a,999.9);
 assert.equal(indexAt(a,0),0);assert.equal(indexAt(a,500),-1);
 assert.equal(indexAt(a,699),-1);assert.equal(indexAt(a,700),1);assert.equal(indexAt(a,1000),-1);
 assert.throws(()=>validateTrack(a,999),/beyond/);
 assert.equal(clock(600000),'10:00.000');assert.equal(clock(59999.7),'1:00.000')
});
test('Identifies time, count, missing text and mixed versions',()=>{
 assert.throws(()=>compareTracks(a,b.slice(0,1)),/caption 2/);
 assert.throws(()=>compareTracks(a,parseTrack(srt.replace(',500',',499'),'srt')),/caption 1/);
 assert.throws(()=>compareTracks(a,parseTrack(srt.replace('my','your'),'srt')),/caption 1/);
 assert.throws(()=>parseTrack(srt.replace('ends here.',''),'srt'),/blank/);
 assert.throws(()=>parseTrack(vtt.replace('WEBVTT','VTT'),'vtt'),/header/);
 assert.throws(()=>parseTrack(vtt.replace('00:00:00.500','00:00:60.000'),'vtt'),/invalid/);
 assert.throws(()=>parseTrack(srt.replace('00:00:00,500','00:00:00,000'),'srt'),/must end/);
 assert.throws(()=>validateTrack(parseTrack(srt.replace(',700',',499'),'srt'),1000),/overlaps/);
});
test('Reject a missing frame, duplicate timestamp or a bad final interval',()=>{
 for(let i=0;i<18000;i++)validateFrame(Math.round(i*1e6/30)/1e6,i);
 assert.throws(()=>validateFrame(2,61),/Frame 62/);
 assert.throws(()=>validateFrame(2,59),/Frame 60/);
 assert.throws(()=>frameStats(10,9,1/3),/9 of 10/);
 assert.throws(()=>frameStats(30,30,1.1),/duration/);
 assert.equal(frameStats(21600,21600,720).frames,21600);
 assert.throws(()=>frameStats(137000,137000,137000/30),/mix budget/);
 assert.equal(frameStats(18000,18000,600).frames,18000)
});

