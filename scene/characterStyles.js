export const characterStyles = Object.freeze([
 {id:'modern', name:'Modern Flat', description:'Clean shapes and natural proportions.'},
 {id:'expressive', name:'Expressive Cartoon', description:'Bolder faces, outlines, and gestures.'},
 {id:'original', name:'Original', description:'The original Explainer cast and sets.'}
]);
export const validCharacterStyle = id => id === undefined || characterStyles.some(style => style.id === id);
export const characterStyle = id => characterStyles.find(style => style.id === id) ?? characterStyles[2];
