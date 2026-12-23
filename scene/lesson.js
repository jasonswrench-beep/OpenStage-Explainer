import {maxScenes,tooMany,maxScript} from "./duration.js";
export const icons=["Speech","Clock","Listen","Check","Question","Steps","Compare","Text","Conversation","Presenter","Arrow",
  "Sun","Cloud","Rain","Water","Ocean","Plant","Earth","Energy","Lab","Atom","Magnet","Thermometer",
  "Book","Pencil","School","Idea","Search","Target","Puzzle","Calculator","Chart","Calendar",
  "Computer","Email","Phone","Lock","Folder","Video","Microphone","Map","Home","Heart","Money","Team","Feedback"]         ;
                                      
                                                                                                    
                                                                                               
                                                                                                      
import {audioAlignment,captionTiming} from "./production.js";
                  
                                                                          
                                                                                                                                                                                                                                                                                                              
                                                                
                                                                                                                                                                     
                                                                                                                                                                                                                                                   
                                                                                                        
  
                                                                                                             
                     
                                                                
                     
                                                              
                                     
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               
                                                                                
                                                                               
                                                 
  
export const uid=()=>crypto.randomUUID().replaceAll("-","");
export function fresh()         {
  return {version:1,id:uid(),title:"",source:"",draft:"",cards:[],revision:0,
    notes:[],captions:[],assets:{},style:"Paper",columns:false,characterStyle:"modern"};
}
export function groups(words       , maxChars       , maxWords       ) {
  const result         =[];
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
export function picture(text       )      {
  const direct=icons.find(i=>i.toLowerCase()===text.trim().toLowerCase()); if(direct)return direct;
  return subjects.find(([re])=>re.test(text))?.[1]??"Text";
}
// Specific topics win over incidental words such as "first" or "time".
export const subjects                =[
 [/\b(conversation|coworker|dialogue|interview)/i,"Conversation"],
 [/\b(paraphras|rephrase|repeat back)/i,"Speech"],
 [/\b(listen|hear\b|heard\b|sound\b|audio\b)/i,"Listen"],
 [/\b(agree|confirm|complete|checklist)/i,"Check"],
 [/\b(evaporat)/i,"Water"],
 [/\b(sun|solar|daylight)/i,"Sun"],
 [/\b(weather|precipitat|rain|snow|hail\b|storm)/i,"Rain"],
 [/\b(condens|cloud|fog\b)/i,"Cloud"],
 [/\b(evaporat|vapor|vapour|water cycle|droplet|water\b|hydration)/i,"Water"],
 [/\b(ocean|lake|river|sea\b|wave|tide|stream)/i,"Ocean"],
 [/\b(plant|photosynth|sprout|root\b|roots|seed|leaf|leaves|garden|tree\b)/i,"Plant"],
 [/\b(temperature|thermometer|fever|celsius|fahrenheit|heat\b)/i,"Thermometer"],
 [/\b(earth|planet|global|climate|world)/i,"Earth"],
 [/\b(magnet|poles\b)/i,"Magnet"],
 [/\b(atom|electron|proton|neutron|molecule)/i,"Atom"],
 [/\b(lab\b|laborator|experiment|chemic|reaction|flask)/i,"Lab"],
 [/\b(energy|batter|electric|power\b|charge)/i,"Energy"],
 [/\b(password|privacy|private|protect|lock|secure|security|confidential)/i,"Lock"],
 [/\b(e-?mail|inbox|sender|subject line|mailbox|message)/i,"Email"],
 [/\b(phone|call\b|mobile|texting)/i,"Phone"],
 [/\b(folder|files?\b|document|organize|archive)/i,"Folder"],
 [/\b(video|movie|film|watch\b)/i,"Video"],
 [/\b(microphone|podcast|record|voice\b)/i,"Microphone"],
 [/\b(computer|laptop|desktop|software|online|browser|website|screen|click\b)/i,"Computer"],
 [/\b(calendar|schedule|appointment|meeting|due date)/i,"Calendar"],
 [/\b(time|deadline|date\b|minute|seconds\b|wait\b|pause\b|clock)/i,"Clock"],
 [/\b(feedback|suggestion|comment|coaching)/i,"Feedback"],
 [/\b(team|group|together|collaborat|partner|classmates|colleagues)/i,"Team"],
 [/\b(talk to|dialogue|conversation|two speakers|coworker|discuss|interview)/i,"Conversation"],
 [/\b(present|speech|audience|teacher|instructor|trainer|teach\b|explain)/i,"Presenter"],
 [/\b(repeat|convers|speak|say\b|said|tell\b|talk\b|respond)/i,"Speech"],
 [/\b(school|campus|college|university|classroom)/i,"School"],
 [/\b(book|read|chapter|library|novel|literacy|citation)/i,"Book"],
 [/\b(write|writing|pencil|essay|draft|edit\b|notes\b|revise)/i,"Pencil"],
 [/\b(money|coin|cost|budget|dollar|saving|price|spend|pay\b)/i,"Money"],
 [/\b(compar|versus|contrast)/i,"Compare"],
 [/\b(find|research|search|investigat|evidence|look for|source|inspect)/i,"Search"],
 [/\b(idea|creativ|brainstorm|invent|innovation|think\b)/i,"Idea"],
 [/\b(goal|target|objective|purpose|aim\b)/i,"Target"],
 [/\b(puzzle|solution|problem|solve|fit together)/i,"Puzzle"],
 [/\b(chart|graph|statistic|data\b|trend|percent|increase|growth)/i,"Chart"],
 [/\b(math|sum\b|add\b|subtract|multipli|divide|calculat|number|fraction)/i,"Calculator"],
 [/\b(map|place|route|travel|location|direction|destination)/i,"Map"],
 [/\b(house\b|home\b|family|housing)/i,"Home"],
 [/\b(heart|wellbeing|health|care\b|empathy|kindness|emotion)/i,"Heart"],
 [/\b(check|verify|review|done\b|finish|success)/i,"Check"],
 [/\b(compar|versus|whereas|however|instead|difference|contrast)/i,"Compare"],
 [/\b(arrow|next\b|forward|move\b)/i,"Arrow"],
 [/\b(step|first|second|third|process)/i,"Steps"],
 [/\?|\bask\b|\bquestion/i,"Question"]
];
export function headline(text       ) {
  const clean=text.trim().replace(/^["“]+|[.!,;:"”]+$/gu,"");
  if(clean.length<=17)return clean;
  if(clean.length<=45&&clean.includes(",")&&/\band\b/i.test(clean))return clean;
  const sensitive=/\b(no|never|unless|only|without|avoid|not|except|until|if|before|after)\b|n['’]t\b/i;
  if(sensitive.test(clean))return clean.length<=45?clean:"Keep in mind";
  const keyTerms                  =[
    [/\bevaporat/i,"Evaporation"],[/\bcondens/i,"Condensation"],[/\bprecipitat/i,"Precipitation"],
    [/\bphotosynth/i,"Photosynthesis"],[/\bwater cycle/i,"The water cycle"],
    [/\bparaphras/i,"Paraphrase"],[/\bactive listening/i,"Active listening"],
    [/\b(trustworthy|credible|reliable) sources?\b/i,"Source credibility"]
  ];
  const term=keyTerms.find(([re])=>re.test(clean));
  if(term&&!clean.endsWith("?")&&!clean.includes(","))return term[1];
  const title=(s       )=>s[0].toUpperCase()+s.slice(1);
  const prefix=clean.match(/^(?:(?:first|second|third|next|then|finally),? )?(start|give|find|check|read|listen|compare|ask|look|try|explain|write|repeat|choose|save|use|open|share|agree|identify|review|revise|set|test|search|present|make|take|record|discuss|practice|describe|invite|notice|collect|keep|offer|tell|teach|pause|wait|talk|show|watch|create|define|name|draw|consider|pick|send)\b/i);
  if(prefix){
    const action=clean.slice(prefix[0].length-prefix[1].length);
    const object=action.match(/^(?:listen|ask|wait|look|search) (?:for|to) (?:(?:a|the|an|your) )?[\p{L}’-]+(?= (?:on|you|they|that|in|before|while|from|and|about)\b)/iu);
    if(object&&object[0].length<=36)return title(object[0]);
    const core=action.split(/[,;:] | (?:so|because|instead|for example|when|while|that|using|from|during|with|by|and|where|at|about|into|in|on|of|to|for) /i)[0];
    if(core.length<=38&&core.split(" ").length>=3&&!/\b(a|an|the|your|this|their|its|you|they)$/i.test(core))return title(core);
    if(action.length<=36)return title(action);
  }
  if(clean.endsWith("?")&&clean.length<=45)return clean;
  const subject=clean.match(/^(?:(?:a|an|the|our|your|their|these|this|its) )?((?:[\p{L}’-]+ ){1,4})(?:is|are|was|were|can|will|may|might|should|must|helps?|uses?|needs?|gives?|becomes?|makes?|moves?|lets?|comes?|keeps?|forms?|falls?|warms?|carries|carry|means?|creates?|shows?|asks?|says?)\b/iu);
  if(!prefix&&subject&&!/\b(and|an|a|or|to|the|on|with|in|for|at|of) $/i.test(subject[1])&&subject[1].trim().length>=4&&subject[1].length<=36&&!/^(?:they|these|there|what|that|when|which|where|some|first|then|once|you|this|here|before|after|how)\b/i.test(subject[1]))
    return title(subject[1].trim());
  if(clean.length<=34)return clean;
  const parts=clean.split(/[,;:] +| +(?:because|when|before|while|so that) +/i);
  const safe=(s       )=>s.length>=9&&s.length<=45&&!/^(if|unless|although|when|before|after|while|without|until|as soon as)\b/i.test(s);
  // Do not turn a conditional or a negative instruction into a positive one.
  if(safe(parts[0])&&parts.length>1&&!/\b(say|says|ask|asks|said)$/i.test(parts[0]))return parts[0];
  if(clean.length<=45)return clean;
  if(clean.endsWith("?"))return "What do you think?";
  if(prefix&&/^(pause|wait|listen|read|write)\b/i.test(clean))return title(prefix[1]);
  const phrase=parts.find(x=>safe(x)&&/^(try|let|use|take|give|check|listen|look|notice|consider|ask|choose|wait|think|write|read|start|keep|make|open)\b/i.test(x));
  if(phrase)return phrase[0].toUpperCase()+phrase.slice(1);
  const match=subjects.find(([re])=>re.test(clean))?.[0].exec(clean);
  if(match){
    const word=clean.slice(match.index).match(/^[\p{L}\p{N}’-]+/u)?.[0];
    if(word&&word.length>3)return word[0].toUpperCase()+word.slice(1);
  }
  return clean.endsWith("?")?"What do you think?":"The key idea";
}
export function edit(c     ,text       ){
  const next=text.trim();
  if(!next||next===c.text)return;
  const old=c.text.split(/\s+/);
  const words=next.split(/\s+/);
  let prefix=0,suffix=0;
  while(prefix<words.length&&old[prefix]===words[prefix])prefix++;
  while(suffix<Math.min(old.length,words.length)-prefix && old[old.length-1-suffix]===words[words.length-1-suffix])suffix++;
  c.wordIds=words.map((_,i)=>i<prefix?c.wordIds[i]:i>=words.length-suffix?c.wordIds[old.length-words.length+i]:uid());
  c.text=next;c.heading=headline(next);
  delete c.untranscribed;delete c.continuous;delete c.anchor;delete c.marks;delete c.speechMs;delete c.take;delete c.caption;delete c.origin;delete c.ms;
}
export function plan(input       ,columns=false){
  const cards       =[],notes         =[];
  if(input.length>maxScript)throw Error("Split this script into parts of 128,000 characters or fewer.");
  const segmenter=new Intl.Segmenter("en",{granularity:"sentence"});
  let lineNumber=0;
  for(const line of input.split(/\r?\n/u)){
    lineNumber++;
    if(!line.trim())continue;
    let text=line.trim(),visual="";
    if(columns){
      const parts=line.split(/\t|\|/u);
      visual=parts.shift() .trim();text=parts.join(" ").trim();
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
  if(cards.length>maxScenes)throw Error(tooMany);
  return {cards,notes};
}
export function captionTrack(text       ,start       ,ms       ,marks          )       {
  const lines=groups(text,42,9),pairs=[];
  for(let i=0;i<lines.length;i+=2)pairs.push(lines.slice(i,i+2).join("\n"));
  if(marks)return captionTiming(pairs,marks,start,ms);
  const total=pairs.reduce((n,p)=>n+p.length,0);
  let n=0;
  return pairs.map(t=>{
    const a=n;n+=t.length;
    return {start:Math.round(start+ms*a/total),end:Math.round(start+ms*n/total),text:t};
  });
}
export function rebuild(p        ) {
  p.captions=[];p.assets={};
  if(p.soundtrack)p.assets[p.soundtrack.take]="takes/"+p.soundtrack.take+".wav";
  let start=0;
  for(const c of p.cards) {
    if(c.take)p.assets[c.take]="takes/"+c.take+".wav";
    if(!c.ms)continue;
    if(!c.untranscribed||c.caption){
      const [a,b]=c.cueWindow||[0,c.ms];
      const onsets=c.caption||c.cueWindow?undefined:audioAlignment(c);
      if(onsets&&c.turns?.some(([t])=>t>0)&&c.layout==='Workplace dialogue'){
        const words=c.text.split(/\s+/);
        const cuts=[0,...c.turns.map(([at])=>at).filter(t=>t>0&&t<c.ms),c.ms];
        let lo=0;
        for(let i=1;i<cuts.length;i++){
          let hi=lo;
          while(hi<onsets.length&&onsets[hi]<cuts[i])hi++;
          if(hi>lo){
            const text=words.slice(lo,hi).join(' ');
            const marks=onsets.slice(lo,hi).map(t=>t-cuts[i-1]);
            p.captions.push(...captionTrack(text,start+cuts[i-1],cuts[i]-cuts[i-1],marks));
          }
          lo=hi;
        }
      }else p.captions.push(...captionTrack(c.caption||c.text,start+a,b-a,onsets));
    }
    start+=c.ms+(c.hold||0);
  }
  return start;
}
export function timing(p        ) {
  let start=0;
  return p.cards.map(c=>{const ms=start;start+=(c.ms||0)+(c.hold||0);return ms;});
}


