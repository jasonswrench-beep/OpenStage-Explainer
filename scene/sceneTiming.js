// Each mix has a single pending position. An explicit user seek replaces
// that position even while the audio element is still loading its metadata.
export function lessonClock(voice,attach,draw){
 let pending=null;
 const read=()=>pending??voice.currentTime*1000;
 function seek(ms){
  const target=Math.max(0,ms);
  if(!Number.isFinite(target))throw Error('Choose a valid point in this lesson.');
  pending=voice.readyState<1?target:null;
  voice.currentTime=target/1000;
  draw(target);
 }
 function load(samples,ms){
  pending=Math.max(0,ms);
  attach(voice,samples);
  seek(ms)
 }
 voice.onloadedmetadata=()=>{
  if(pending===null||voice.readyState<1)return;
  const target=pending;
  pending=null;
  // Playback can start before the notification is delivered. Keep any
  // playback already in progress. Never restore an obsolete scene index.
  if(voice.paused&&Math.abs(voice.currentTime*1000-target)>.5)
    voice.currentTime=target/1000;
  draw(voice.paused?target:read())
 };
 return {read,seek,load}
}

// A dialog owns the scene it opened on. When the underlying project
// changed during asynchronous preparation, leave the other scenes alone.
export function sceneTarget(project,index,original,draft=original){
 if(!Number.isInteger(index)||index<0||!original||project?.cards?.[index]!==original||
    !draft||draft.id!==original.id){
   throw Error('This scene changed. Close the dialog and reopen the scene to edit it.');
 }
 return index
}
export function replaceScene(cards,index,card){
 sceneTarget({cards},index,cards[index],card);
 return cards.with(index,card)
}
