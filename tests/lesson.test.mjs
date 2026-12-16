import {test} from "node:test";
import assert from "node:assert/strict";
import {fresh, plan, rebuild, edit, groups} from "../dist/lesson.js";
import {readFileSync} from "node:fs";
const script=readFileSync("dist/lesson.txt","utf8").trim();
test("all 120 words appear once in narration order",()=>{
 const {cards}=plan(script);
 assert.equal(cards.map(c=>c.text).join(" "),script);
 assert.equal(cards.flatMap(c=>c.wordIds).length,120);
 assert.equal(cards.find(c=>c.text.startsWith("First,")).art,"Listen");
 assert.equal(cards.find(c=>c.text.startsWith("Second,")).art,"Speech");
 assert.equal(cards.find(c=>c.text.startsWith("Third,")).art,"Check");
 assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);
});
test("visual instructions and unpaired notes stay out of the recording",()=>{
 const {cards,notes}=plan("Visual\tNarration\nClock | Wait here.\nDraw a cat |\n | Listen.",true);
 assert.deepEqual(cards.map(c=>c.text),["Wait here.","Listen."]);
 assert.deepEqual(notes,["Draw a cat"]);assert.equal(cards[0].art,"Clock");
});
test("retaking a line only invalidates that take, not neighboring IDs",()=>{
 const p=fresh();Object.assign(p,plan("My classmates work together.\nKeep this."));
 p.cards.forEach((c,i)=>{c.take="take"+i;c.ms=2400;});
 const [a,b]=p.cards,words=a.wordIds.slice(),other=structuredClone(b);
 edit(a,"My first-year students work together.");
 assert.equal(a.take,undefined);assert.equal(a.wordIds[0],words[0]);assert.equal(a.wordIds.at(-1),words.at(-1));
 assert.deepEqual(b,other);a.ms=3600;assert.equal(rebuild(p),6000);assert.equal(p.captions.at(-1).start,3600);
});
test("no lost words in long lessons, caption cues are ordered and readable",()=>{
 const p=fresh();Object.assign(p,plan(script));p.cards.forEach(c=>c.ms=3210);rebuild(p);
 assert.equal(p.captions.map(c=>c.text).join(" ").replaceAll("\n"," "),script);
 p.captions.forEach((c,i)=>{assert.ok(c.text.split("\n").length<=2);assert.ok(c.text.split("\n").every(l=>l.length<=42));assert.equal(c.start,p.captions[i-1]?.end??0);});
 assert.deepEqual(groups("a b c d",3,4),["a b","c d"]);
 assert.throws(()=>plan("  "));assert.throws(()=>plan("Z".repeat(88)));
});
