// Hash-verified WAVs can decode a sample or two differently between Chromium versions.
// Retain the original clock and cue points when reopening a take. Retakes get new timing.
export function restoredTiming(card,pcmLength,decodedEnd,rate) {
  if (!card.take || !Number.isFinite(card.ms) || !Number.isFinite(card.speechMs)) return;
  const end=Math.round(card.speechMs*rate/1000);
  if (end<1 || end>pcmLength+2 || Math.abs(end-decodedEnd)>rate*.1) return;
  const frame=rate/30;
  const size=card.continuous && card.origin==="import"?end:Math.ceil((end+rate*.32)/frame)*frame;
  if (Math.abs(size-card.ms*rate/1000)>.01) return;
  const count=card.text.match(/\S+/g)?.length??0;
  if(!count)return {end,size,marks:[]};
  const valid=a=>Array.isArray(a) && a.length===count &&
    a.every((t,i)=>Number.isFinite(t)&&t>=0&&t<card.ms&&(!i||t>=a[i-1]));
  const aligned=card.alignment;
  const marks=aligned?.take===card.take && aligned?.text===card.text && valid(aligned.starts)?
    aligned.starts:valid(card.marks)?card.marks:undefined;
  return {end,size,marks};
}
