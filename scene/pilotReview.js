import {review} from './review.js';
import {envelope} from './speech.js';

export function pilotReview(project,clips){
 return review(project).map((scene,i)=>{
  const card=project.cards[i];
  const clip=clips?.get(card.take);
  const flags=[...scene.flags];
  if(!flags.some(x=>/narration|silent guide|readable caption/i.test(x))&&
     (card.gain===0||!clip||(!card.untranscribed&&card.text.trim()&&!envelope(clip).some(v=>v>.002))))
   flags.unshift(card.gain===0?'Narration is muted.':'No audible narration is available.');
  if(card.visual?.trim()&&!card.visualBeat&&card.art==='Text'&&!card.mediaId&&!card.image)
   flags.push('Check the visual cue. This scene still uses the default text illustration.');
  return {...scene,flags};
 })
}
