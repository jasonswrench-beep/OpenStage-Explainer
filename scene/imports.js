import {maxMs,maxScenes,maxScript,tooLong} from "./duration.js";
// Script input is always treated as data. Word formatting and external resources are ignored.
export function wordText(xml       ){
  if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw Error("Use a plain text copy of this document.");
  const doc=new DOMParser().parseFromString(xml,"application/xml");
  if(doc.querySelector("parsererror"))throw Error("Word document could not be read.");
  const ns=doc.documentElement.namespaceURI;
  if(!ns||doc.documentElement.localName!=="document")throw Error("Choose a Word document.");
  const body=doc.getElementsByTagNameNS(ns,"body")[0];
  if(!body)throw Error("Document body missing.");
  let out="";
  const walk=(node        ,depth       )=>{
    if(depth>96)throw Error("This document is too complex. Save a text copy.");
    const tag=node.namespaceURI===ns?node.localName:"";
    if(["del","moveFrom","drawing","object","pict","instrText"].includes(tag))return;
    if(tag==="t"){out+=node.textContent||"";return}
    if(tag==="tab"){out+="\t";return}
    if(tag==="br"||tag==="cr"){out+="\n";return}
    const start=out.length;
    for(const child of node.children)walk(child,depth+1);
    if(tag==="p"||tag==="tr")out+="\n";
    if(tag==="tc")out=out.slice(0,start)+out.slice(start).trim().replace(/\s+/g," ")+"\t";
  };
  walk(body,0);
  return out.replace(/\t\n/g,"\n");
}

export function textBytes(bytes            ){
  const b=new Uint8Array(bytes);
  const enc=b[0]===255&&b[1]===254?"utf-16le":b[0]===254&&b[1]===255?"utf-16be":"utf-8";
  try{return new TextDecoder(enc,{fatal:true}).decode(b)}
  catch{throw Error("Save the script as UTF-8 text or a Word document.")}
}
export function cleanScript(raw       ){
  const text=raw.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").replace(/^\n+|\n+$/g,"");
  if(!text.trim())throw Error("This script has no readable text.");
  if(/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text))throw Error("Select a plain text or Word document.");
  if(text.length>maxScript)throw Error("Split the script into parts of 128,000 characters or fewer. Nothing was truncated.");
  return text;
}
export function isTable(text       ){
  return /^(visuals?|picture|action)\s*[|\t]\s*(narration|voice ?over|script)\s*$/i.test(text.split("\n")[0]) ||
    text.split("\n").filter(x=>x.trim()).every(x=>x.split("\t").length===2);
}

// A boundary belongs to both adjacent scenes. The original samples stay contiguous.
export function suggestCuts(texts         ,pcm             ,rate       ){
  const min=Math.ceil(rate*.1);
  if(!texts.length||pcm.length<min*texts.length)throw Error("There are too many scenes for this recording. Shorten the script.");
  const weights=texts.map(t=>t.split(/\s+/).reduce((n,w)=>n+Math.sqrt(w.length)+.8,0));
  const total=weights.reduce((a,b)=>a+b,0), cuts=[0];
  let used=0;
  for(let i=1;i<texts.length;i++){
    used+=weights[i-1];
    const lo=cuts[i-1]+min,hi=pcm.length-min*(texts.length-i);
    const mid=Math.max(lo,Math.min(hi,Math.round(pcm.length*used/total)));
    const radius=Math.max(1,Math.floor(Math.min(.55*rate,pcm.length/total*Math.min(weights[i-1],weights[i])*.3)));
    const step=Math.max(1,Math.floor(rate*.01));
    let best=Infinity,cut=mid;
    for(let j=Math.max(lo,mid-radius);j<=Math.min(hi,mid+radius);j+=step){
      let energy=0;
      for(let k=j;k<Math.min(j+step,pcm.length);k++)energy+=Math.abs(pcm[k]);
      const cost=energy/step+.009*Math.abs(j-mid)/radius;
      if(cost<best){best=cost;cut=j}
    }
    cuts.push(cut);
  }
  cuts.push(pcm.length);
  return cuts;
}
export function checkCuts(cuts         ,samples       ,rate       ){
  if(cuts[0]!==0||cuts.at(-1)!==samples)throw Error("Reset the scene times.");
  for(let i=1;i<cuts.length;i++){
    if(!Number.isInteger(cuts[i])||cuts[i]-cuts[i-1]<rate*.1)
      throw Error("Check scene "+i+". Start times must increase by at least 0.1 seconds.");
  }
}

export function parseCaptions(raw       ,limit=maxScenes,minimum=100){
  const cues                                        =[];
  function time(value       ){
    const match=/^(?:(\d{1,2}):)?([0-5]\d):([0-5]\d)[.,](\d{3})$/.exec(value);
    if(!match)throw Error("Use SRT or WebVTT timestamps with milliseconds.");
    return ((Number(match[1]||0)*60+Number(match[2]))*60+Number(match[3]))*1000+Number(match[4]);
  }
  for(const block of raw.replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n").trim().split(/\n[ \t]*\n+/)){
    const lines=block.trim().split("\n");
    if(/^(WEBVTT|NOTE|STYLE|REGION)(?:\s|$)/.test(lines[0]))continue;
    const i=lines[0].includes("-->")?0:1;
    const pair=/^(\S+)\s+-->\s+(\S+)/.exec(lines[i]||"");
    if(!pair)throw Error("Check the timestamps near caption "+(cues.length+1)+".");
    const start=time(pair[1]),end=time(pair[2]);
    const text=lines.slice(i+1).join(" ").replace(/<[^<>]*>/g,"").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").replace(/\s+/g," ").trim();
    if(!text||text.length>157||text.split(" ").length>25)throw Error("Use 1–25 words and up to 157 characters per caption.");
    if(end>maxMs)throw Error(tooLong);
    if(start<(cues.at(-1)?.end??0)||end-start<minimum)throw Error("Use valid, nonoverlapping caption times.");
    cues.push({start,end,text});
  }
  if(!cues.length||cues.length>limit)throw Error("Select a file with 1 to "+limit+" timed captions.");
  return cues;
}
