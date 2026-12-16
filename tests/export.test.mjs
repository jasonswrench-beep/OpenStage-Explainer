import assert from 'node:assert/strict';
import test from 'node:test';
import {vtt} from '../dist/export.js';
test('VTT retains literal classroom text and exact cue positions',()=>{
 const cues=[{start:3350,end:5900,text:'If x < y & z > 0'}];
 assert.equal(vtt(cues),'WEBVTT\n\n00:00:03.350 --> 00:00:05.900\nIf x &lt; y &amp; z &gt; 0\n');
});
