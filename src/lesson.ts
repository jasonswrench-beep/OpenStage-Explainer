import type {Cue} from "./export.js";
export const icons=["Speech","Clock","Listen","Check","Question","Steps","Compare","Text","Conversation","Presenter","Arrow"] as const;
export type Icon=typeof icons[number];
export type Card={
  id:string; text:string; original:string; art:Icon; originalArt:Icon;
  heading:string; visual:string; wordIds:string[]; take?:string;
  shift?:number; image?:string; credit?:string; gain?:number; hold?:number; locked?:boolean; anchor?:number; layer?:"picture"|"words";
  marks?:number[]; speechMs?:number; caption?:string; ms?:number; origin?:"device"|"recording"|"import";
};
export type Project={
  version:1; id:string; title:string; source:string; draft:string; cards:Card[];
  revision:number; notes:string[]; captions:Cue[]; assets:Record<string,string>;
  aspect?:"wide"|"square"|"tall"; motion?:"draw"|"still"|"zoom"; fade?:boolean;
  style:"Paper"|"Night"|"Chalk"; columns:boolean;
};
export const uid=()=>crypto.randomUUID().replaceAll("-","");
export function fresh():Project {
  return {version:1,id:uid(),title:"",source:"",draft:"",cards:[],revision:0,
    notes:[],captions:[],assets:{},style:"Paper",columns:false};
}
export function groups(words:string, maxChars:number, maxWords:number) {
  const result:string[]=[];
  let line="",n=0;
  for(const w of words.trim().split(/\s+/u)){
    if(line && (line.length+1+w.length>maxChars || n>=maxWords)){
      result.push(line);line="";n=0;
    }
    line+=(line?" ":"")+w;n++;
  }
  if(line)result.push(line);
  return result;
}
export function picture(text:string):Icon {
  const direct=icons.find(i=>i.toLowerCase()===text.trim().toLowerCase()); if(direct)return direct;
  const rules:[RegExp,Icon][]=[
    [/talk to|dialogue|conversation|two speakers/i,"Conversation"],
    [/\blisten|hear |sound |audio/i,"Listen"],
    [/\bparaphras|\brepeat|\bconvers|\bspeak|\bcoworker|\bsay\b/i,"Speech"],
    [/\bagree|\bcheck|\bconfirm|\bcomplete|\bcorrect/i,"Check"],
    [/\bcompar|\bversus|\bwhereas|\bhowever|\binstead/i,"Compare"],
    [/\btime|\bdeadline|\bdate|\bminute|\bschedule|\bwait|\bpause/i,"Clock"],
    [/\bstep|\bfirst|\bsecond|\bthird|\bprocess/i,"Steps"],
    [/\?|\bask\b|\bquestion/i,"Question"]
  ];
  return rules.find(([re])=>re.test(text))?.[1]??"Text";
}
function headline(text:string) {
  const clean=text.trim().replace(/^["“”]+|[.!,;:"“”]+$/gu,"");
  const rules:[RegExp,string][]=[
    [/nobody told me.*deadline/i,"The deadline changed"],
    [/before you defend/i,"Try three steps"],
    [/let the other person finish/i,"Let them finish"],
    [/planned around.*deadline/i,"The original deadline"],
    [/correct you/i,"Give them a chance to respond"],
    [/calendar update/i,"Would an update help?"],
    [/before making a promise/i,"Wait for an answer"],
    [/imagine.*coworker/i,"Take their perspective"],
    [/more willing to speak/i,"What would help you speak up?"],
    [/listen, paraphrase/i,"Listen, paraphrase, agree"]
  ];
  if(clean.length<=42)return clean;
  const special=rules.find(([re])=>re.test(clean));
  if(special)return special[1];
  const clause=clean.split(/[,;:] | (?:because|when|before|while|so that) /i).find(s=>s.length>=10&&s.length<=40);
  if(clause)return clause;
  const summary=groups(clean,38,6)[0]||clean.slice(0,38);
  return summary.replace(/\s+(?:a|an|the|of|in|to|and|or|for|on|with|as|you|is|that)$/i,"")+"…";
}
export function edit(c:Card,text:string){
  const next=text.trim();
  if(!next||next===c.text)return;
  const old=c.text.split(/\s+/);
  const words=next.split(/\s+/);
  let prefix=0,suffix=0;
  while(prefix<words.length&&old[prefix]===words[prefix])prefix++;
  while(suffix<Math.min(old.length,words.length)-prefix && old[old.length-1-suffix]===words[words.length-1-suffix])suffix++;
  c.wordIds=words.map((_,i)=>i<prefix?c.wordIds[i]:i>=words.length-suffix?c.wordIds[old.length-words.length+i]:uid());
  c.text=next;c.heading=headline(next);
  delete c.anchor;delete c.marks;delete c.speechMs;delete c.take;delete c.caption;delete c.origin;delete c.ms;
}
export function plan(input:string,columns=false){
  const cards:Card[]=[],notes:string[]=[];
  const segmenter=new Intl.Segmenter("en",{granularity:"sentence"});
  let lineNumber=0;
  for(const line of input.split(/\r?\n/u)){
    lineNumber++;
    if(!line.trim())continue;
    let text=line.trim(),visual="";
    if(columns){
      const parts=line.split(/\t|\|/u);
      visual=parts.shift()!.trim();text=parts.join(" ").trim();
      if(!text){notes.push(visual);continue}
      if(lineNumber===1 && /^(visuals?|picture|action)$/i.test(visual)&&/^(narration|voice ?over|script)$/i.test(text))continue;
    }
    const pieces=columns?[text]:Array.from(segmenter.segment(text),s=>s.segment);
    for(const piece of pieces){
      for(const words of groups(piece,157,25)){
        if(words.split(/\s+/).some(x=>x.length>42))throw Error("Break up the long word or link on line "+lineNumber+" so viewers can read it.");
        const art=picture(visual||words);
        cards.push({id:uid(),text:words,original:words,wordIds:words.split(/\s+/).map(uid),visual,art,originalArt:art,heading:headline(words)});
      }
    }
  }
  if(!cards.length)throw Error(columns?"Add narration in the second column. Separate columns with a tab or |.":"Paste the words you want to teach.");
  if(cards.length>90)throw Error("Split this lesson into two parts. This preview supports up to 90 scenes.");
  return {cards,notes};
}
export function captionTrack(text:string,start:number,ms:number):Cue[] {
  const lines=groups(text,42,9),pairs=[];
  for(let i=0;i<lines.length;i+=2)pairs.push(lines.slice(i,i+2).join("\n"));
  const total=pairs.reduce((n,p)=>n+p.length,0);
  let n=0;
  return pairs.map(t=>{
    const a=n;n+=t.length;
    return {start:Math.round(start+ms*a/total),end:Math.round(start+ms*n/total),text:t};
  });
}
export function rebuild(p:Project) {
  p.captions=[];p.assets={};
  let start=0;
  for(const c of p.cards) {
    if(c.take)p.assets[c.take]="takes/"+c.take+".wav";
    if(!c.ms)continue;
    p.captions.push(...captionTrack(c.caption||c.text,start,c.ms));
    start+=c.ms+(c.hold||0);
  }
  return start;
}
export function timing(p:Project) {
  let start=0;
  return p.cards.map(c=>{const ms=start;start+=(c.ms||0)+(c.hold||0);return ms;});
}

