// Use one clock for project limits. A pause counts toward the movie duration.
export const maxSeconds=600;
export const maxMs=maxSeconds*1000;
export const maxScenes=90;
// Rounding error from adding up to 90 frame-aligned times is much less than
// a thousandth of a millisecond. One 44.1 kHz sample is over .022 ms.
export function withinDuration(ms){
 return Number.isFinite(ms)&&ms>=0&&ms<=maxMs+.000001;
}
export const tooLong='A lesson can be up to ten minutes, including pauses. Shorten a scene or split the lesson.';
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
