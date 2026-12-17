import test from "node:test";
import assert from "node:assert/strict";
import {icons,plan,picture,headline} from "../dist/lesson.js";
import {wrapTitle} from "../dist/story.js";

test("each visual name works as an explicit visual direction",()=>{
 assert.equal(new Set(icons).size,46);
 for(const icon of icons)assert.equal(picture(icon),icon);
});
test("new lessons select subject-specific pictures without changing narration",()=>{
 const examples=[
 ["A magnet has two poles.","Magnet"],["Protect your password.","Lock"],
 ["Compare the two budgets.","Money"],["The plant uses light to make food.","Plant"],
 ["Open the email from your manager.","Email"],["How does an atom work?","Atom"],
 ["The data show a rising trend.","Chart"],["Set a goal for the week.","Target"],
 ["Read a chapter aloud.","Book"],["A solar panel captures sunlight.","Sun"],
 ["Check the temperature again.","Thermometer"],["Agree on the next step.","Check"]
 ];
 const {cards}=plan(examples.map(([s])=>s).join("\n"));
 assert.deepEqual(cards.map(c=>[c.text,c.art]),examples);
});
test("short headings keep conditions and avoid unfinished phrases",()=>{
 assert.equal(headline("Never share a password."),"Never share a password");
 assert.equal(headline("Do not remove the cover until the teacher has checked the equipment."),"Keep in mind");
 assert.equal(headline("Water evaporates into the air."),"Evaporation");
 for(const sentence of ["Pause and give the group a moment to consider your question.","Listen, paraphrase and agree on a next step.","Ask for feedback on the main idea."]){
   const title=headline(sentence);assert.ok(title.length<=45&&!/\b(and|on|a|of|for|with|to|in|the)$/i.test(title),title);
 }
});
test("balanced lines preserve the text and fit a measured width",()=>{
 const s="Different examples can clarify the idea";
 const lines=wrapTitle(s,t=>t.length,15);
 assert.equal(lines.join(" "),s);
 assert.ok(lines.every(l=>l.length<=15));
});

