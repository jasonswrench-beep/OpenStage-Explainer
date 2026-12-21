const review={
 cafe:'Keep Dana and her café easy to recognize when they return later.',
 contrast:'Give each half one job. Show how enjoying training differs from improving at the work.',
 stairs:'Put the four labels in the same order you will use in the recap.',
 survey:'Make it clear the survey captures a reaction to the class.',
 cups:'Use the same cup size and angle so the before-and-after comparison is easy to read.',
 counter:'Return to the same café and cups. Show what the team does on the job.',
 results:'Make the result visible with an outcome or measure the viewer can read.',
 reverse:'Use the earlier staircase and labels so viewers can follow the order backward.',
 recap:'Repeat the earlier labels and order, then return to Dana.'
};
export function storyboardNote(plan,index){
 const scene=plan.beats[index],cue=scene.visual;
 if(scene.beat&&Object.hasOwn(review,scene.beat))return review[scene.beat];
 if(!cue)return 'Pick the one object, action, or comparison the viewer needs to see here.';
 if(/\b(?:same|back to|return to|continues?)\b/i.test(cue))
  return 'Keep the setting, character, or prop recognizable from its earlier appearance.';
 if(/\b(?:compar|before|after|versus|split)/i.test(cue))
  return 'Keep labels and framing consistent so viewers can compare the two sides.';
 if(/\b(?:arrow|point|label|highlight|callout)\b/i.test(cue))
  return 'Place the label or highlight where it can be seen when the narration mentions it.';
 return 'Check that the picture shows the subject or action described in the visual direction.';
}
