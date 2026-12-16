import assert from 'node:assert/strict';
import test from 'node:test';
import {fresh, plan, rebuild, timing} from '../dist/lesson.js';
import {estimate} from '../dist/audio.js';
import {readFileSync} from 'node:fs';
test('frame-rounded captions never overlap at fractional scene boundaries',()=>{
  const p=fresh();Object.assign(p,plan(readFileSync('dist/lesson.txt','utf8')));
  p.cards.forEach((c,i)=>c.ms=(100+i)*1000/30);
  rebuild(p);
  p.captions.slice(1).forEach((c,i)=>assert.equal(c.start,p.captions[i].end));
  const before=timing(p);
  p.cards[3].hold=500;
  const after=timing(p);
  assert.equal(after[3],before[3]);assert.ok(Math.abs(after[4]-before[4]-500)<1e-6);
});
test('local word timing remains ordered',()=>{
  const offsets=estimate('Listen first. Then repeat the concern.',new Float32Array(88200),88200);
  assert.equal(offsets.length,6);
  assert.ok(offsets.every((v,i)=>v>=0&&v<2000&&(!i||v>offsets[i-1])));
});
test('caption corrections preserve the spoken words and take',()=>{
  const p=fresh();Object.assign(p,plan('Repeat the address.'));
  const card=p.cards[0];card.take='original';card.ms=3100;card.caption='Repeat the address!';
  rebuild(p);assert.equal(card.take,'original');
  assert.equal(p.captions[0].text,card.caption);assert.equal(card.text,'Repeat the address.');
});
