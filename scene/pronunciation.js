// Only generated speech uses these rules. The original text drives all
// captions, transcript, storyboard, visual cues and word anchor indices.
export const ruleLimit=128, termLimit=80, readingLimit=160;
const clean=s=>s.trim().replace(/\s+/gu," ");
const unsafe=/[\p{Cc}\p{Cf}\p{Cs}<>]/u;
const escape=s=>s.replace(/[.*+?^{}()|[\]\\$]/g,"\\$&").replace(/ /g,"\\s+");

export function pronunciationRules(list=[]){
  if(!Array.isArray(list)||list.length>ruleLimit)throw Error("Keep up to "+ruleLimit+" pronunciations in one lesson.");
  const keys=new Set();
  return list.map((row,i)=>{
    const problem=(message,field="term")=>{
      throw Object.assign(Error("Pronunciation "+(i+1)+" · "+message),{row:i,field});
    };
    if(typeof row?.term!=="string"||typeof row?.say!=="string"||
       unsafe.test(row.term)||unsafe.test(row.say))problem("Use plain text without angle brackets or control characters.",
          typeof row?.term!=="string"||unsafe.test(row.term)?"term":"say");
    const term=clean(row.term),say=clean(row.say);
    if(!term||!say)problem("Fill in both boxes or remove this row.",!term?"term":"say");
    if(term.length>termLimit||say.length>readingLimit)problem("Use a shorter word or reading.",term.length>termLimit?"term":"say");
    if(!/[\p{L}\p{N}]/u.test(say))problem("Type the sounds you want to hear.","say");
    const key=term.toLowerCase();
    if(keys.has(key))problem("This word or phrase already has a reading.");
    keys.add(key);
    return {term,say};
  });
}

export function pronunciationReader(list){
  const rules=pronunciationRules(list).sort((a,b)=>b.term.length-a.term.length);
  if(!rules.length)return text=>text;
  // Literal, longest first. A replacement can never trigger another rule.
  const boundary="[\\p{L}\\p{N}\\p{M}_]";
  const pattern=new RegExp("(?<!"+boundary+")(?:"+rules.map(r=>escape(r.term)).join("|")+")(?!"+boundary+")","giu");
  const lookup=new Map(rules.map(r=>[r.term.toLowerCase(),r.say]));
  return text=>text.replace(pattern,word=>lookup.get(clean(word).toLowerCase())??word);
}
export function spokenText(text,rules){
  const words=pronunciationReader(rules)(text);
  if(new TextEncoder().encode(words).length>4096)throw Error("This reading is too long. Shorten a pronunciation or split the scene.");
  return words;
}

export function changedReadings(cards,previous,next){
  const before=pronunciationReader(previous),after=pronunciationReader(next);
  const indices=[];
  cards.forEach((card,index)=>{
    if(card.origin==="device"&&card.voiceId!=="silent"&&card.take&&before(card.text)!==after(card.text))indices.push(index);
  });
  return indices;
}

export async function retakeReadings(project,next,{signal,read,available,progress}){
  const rules=pronunciationRules(next);
  const indices=changedReadings(project.cards,project.pronunciations,rules);
  const cards=structuredClone(project.cards),audio=new Map();
  for(const index of indices){
    const card=cards[index];
    if(!card.voiceId||!available(card.voiceId))throw Error("Choose an installed voice in scene "+(index+1)+" before changing this reading.");
    spokenText(card.text,rules);
  }
  for(const [n,index] of indices.entries()){
    signal.throwIfAborted();
    progress(index,n,indices.length);
    const card=cards[index],previous=card.ms;
    delete card.take;
    delete card.lipKeys;
    delete card.cueWindow;
    let samples;
    try{samples=await read(card,rules)}
    catch(error){throw Error("Scene "+(index+1)+" · "+(error.message??String(error)))}
    signal.throwIfAborted();
    if(card.locked&&Math.abs(card.ms-previous)>1)throw Error("Unlock the timing in scene "+(index+1)+" before changing this reading.");
    audio.set(card.take,samples);
  }
  signal.throwIfAborted();
  return {cards,audio,rules,count:indices.length};
}
