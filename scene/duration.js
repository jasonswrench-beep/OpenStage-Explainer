// Guard the allocations the desktop editor actually makes. The mix is
// mono Float32 at 44.1 kHz. Leave any fractional final second unused so
// WAV, frame, pause and caption boundaries all use the same whole clock.
export const mixBudget=768*1024*1024;
export const maxSeconds=Math.floor(mixBudget/Float32Array.BYTES_PER_ELEMENT/44100);
export const maxMs=maxSeconds*1000;
export const maxScenes=4096; // Portable manifest and scene-control budget.
export const maxScript=128000;
export const maxPortable=512*1024*1024;
export const maxManifest=16*1024*1024;
export const tooMany="This lesson needs more than "+maxScenes+" scene controls. Split it into two projects.";
export const tooLong="The audio mix needs more than 768 MiB (about 76 minutes). Shorten a scene or split the lesson.";
export function withinDuration(ms){
 return Number.isFinite(ms)&&ms>=0&&ms<=maxMs+.00001;
}
export function checkedSampleCount(cards,clips,rate){
 let count=0;
 for(const c of cards){
  const clip=clips.get(c.take);
  if(!clip)throw Error('A scene is missing its recording. Restore a saved copy or record the scene again.');
  const hold=c.hold??0;
  if(!Number.isFinite(hold)||hold<0)throw Error('Choose a valid pause length.');
  count+=clip.length+Math.round(hold*rate/1000);
  if(count>maxSeconds*rate)throw Error(tooLong);
 }
 return count;
}
