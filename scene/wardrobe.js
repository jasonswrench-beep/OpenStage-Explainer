import {haircuts,outfits} from './look.js';
import {characterDefaults} from './cast.js';
export function wardrobe(box,api,card,key,name,setLook,node,select,button){
 const look=card[key]||{},defaults=characterDefaults(name);
 const field=node('input');field.value=look.name||name;field.maxLength=28;
 const label=node('label','Character name');label.append(field);box.append(label);
 field.onchange=()=>setLook('name',field.value.trim()||name);
 box.append(select('Hair or head covering',haircuts,look.haircut||'Original',v=>setLook('haircut',v)),
  select('Outfit',outfits,look.outfit||defaults.outfit,v=>setLook('outfit',v)));
 for(const k of ['beard','earrings']){
  const title=k,on=look[k]??defaults[k];
  box.append(button((on?'Remove ':'Add ')+title,()=>setLook(k,!on)))
 }
}
export function shelf(pane,api,card,key,name,node,select,button){
 const list=api.project().castList||[],look=card[key]||{},title=look.name||name;
 const saved=list.findIndex(a=>a.look.name.toLowerCase()===title.toLowerCase());
 const status=node('p',list.length?list.length+' saved in this project':'Name a character to reuse it in this project.');
 status.setAttribute('role','status');
 const save=button(saved<0?'Save to cast':'Update '+title+' in cast',()=>{
  if(saved<0&&list.length>=32){status.textContent='Remove a saved character first.';return}
  api.edit(()=>{
   const cast=api.project().castList??=[];
   cast[saved<0?cast.length:saved]={person:name,look:{...look,name:title}}
  })
 });
 pane.append(save,status);
 if(!list.length)return;
 let selected=0;
 const names=list.map((a,i)=>(i+1)+' · '+a.look.name);
 pane.append(select('My cast',names,names[0],v=>selected=names.indexOf(v)),
 button('Use for this role',()=>api.edit(c=>{
  const role=key==='hostLook'?'host':'guest',item=list[selected];
  c[role]=item.person;c[key]={...item.look}
 })),button('Remove saved copy',()=>api.edit(()=>list.splice(selected,1))))
}
