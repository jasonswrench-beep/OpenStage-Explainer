export const haircuts=['Original','Curls','Sweep','Scarf','Coils','Crop','Bun','Shaved'];
export const outfits=['Button shirt','Blazer','Pullover','Lab coat','Scrubs','Cardigan','Utility jacket'];
export function validLook(value){
 if(value===undefined)return true;
 return !!value&&typeof value==='object'&&!Array.isArray(value)&&Object.entries(value).every(([k,v])=>{
  if(k==='name')return typeof v==='string'&&v.trim().length>0&&v.length<=28;
  if(k==='eyeStyle')return v==='peach'||v==='white';
  if(k==='haircut')return haircuts.includes(v);
  if(k==='outfit')return outfits.includes(v);
  if(['glasses','beard','earrings'].includes(k))return typeof v==='boolean';
  return ['shirt','hair','skin','accent','pants'].includes(k)&&typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)
 });
}
export const displayName=(c,d,k)=>c[k+'Look']?.name||d[k];
