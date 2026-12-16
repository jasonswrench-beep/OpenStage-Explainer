import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { at, clock } from '../dist/clock.js';
const scene = JSON.parse(readFileSync('dist/scene.json'));
const expected = JSON.parse(readFileSync('fixtures/expected.json'));

test('one clock drives all 450 frames, including out-of-order seeks', () => {
  assert.equal(scene.durationMs * scene.fps / 1000, expected.durationFrames);
  const frames = Array.from({length:expected.durationFrames}, (_, i) => at(scene, i*1000/scene.fps));
  for (const [i, step, cue, line] of expected.checks.reverse()) {
    const state = frames[i];
    assert.deepEqual(at(scene, state.ms), state);
    assert.equal(state.step, step);
    assert.equal(state.cue, cue);
    assert.ok(Math.abs(state.line - line) < 0.00001);
  }
  assert.equal(at(scene, -100).ms, 0);
  assert.equal(clock(at(scene, 15100).ms), '0:15');
});
test('the word marker matches the audio onset and start of the curve', () => {
  const wav = readFileSync('dist/listen.wav');
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
  assert.equal(wav.readUInt32LE(24), expected.sampleRate);
  assert.equal(wav.readUInt16LE(22), 1);
  assert.equal(wav.readUInt16LE(34), 16);
  assert.equal(wav.length, 44 + expected.sampleRate*15*2);
  const ms = scene.marker.ms;
  assert.equal(scene.marker.word, 'repeat');
  assert.equal(ms*scene.fps/1000, expected.markerFrame);
  assert.equal(ms, scene.arrow.start);
  const offset = 44 + ms * expected.sampleRate / 1000 * 2;
  assert.ok(wav.subarray(offset-2204, offset).every(b=>b===0));
  assert.ok(Math.abs(wav.readInt16LE(offset)) > 210);
});
test('caption boundaries are exclusive and the script matches', () => {
  assert.equal(scene.captions.map(c=>c.text).join(' '), scene.script);
  for (const [i, cue] of scene.captions.entries()) {
    assert.equal(at(scene, cue.start).cue, i);
    assert.equal(at(scene, cue.end).cue, -1);
  }
});
