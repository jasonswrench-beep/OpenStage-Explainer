// Shared scene-time controls for the two human eye designs.
const face=window.RigFace;
const $=id=>document.getElementById(id);
export const eyeKeys=['eyeStyle','look','lids','glances','blinks'];
const sec=ms=>(ms/1000).toFixed(2)+' s';
export function wireEyes({refresh,jump}){
 const panel=$('animatedEyes'),button=$('animatedEyeZoom'),look=$('animatedLook'),lids=$('animatedLids');
 const style=$('animatedEyeStyle'),cue=$('animatedCue'),set=$('animatedSetCue'),list=$('animatedCues');
 const summary=$('animatedEyeSummary'),notice=$('animatedCueNote');
 const target=(id)=>face.humanEyes(id);
 for(const [key,label] of Object.entries(face.looks)){
   look.add(new Option(label,key));
   cue.add(new Option(key==='auto'?'Automatic gaze':'Look '+label.toLowerCase(),key))
 }
 let current=null,id,ms=0,focus=false,span=0;
 function zoom(value){
   focus=value&&!panel.hidden;
   button.setAttribute('aria-pressed',String(focus));
   button.textContent=focus?'Show full body':'Eye close-up'
 }
 function save(key,value){
   current.rig={...current.rig};
   if(value===undefined)delete current.rig[key];
   else current.rig[key]=value
 }
 function reset(resetChoice=false){
   const rig=current?.rig||{};
   const styleLabel=key=>face.eyeStyle(id,key)==='peach'?'Peach background':'White with iris';
   style.options[0].textContent='Default · '+styleLabel();
   style.value=rig.eyeStyle||'auto';
   summary.textContent=styleLabel(rig.eyeStyle);
   look.value=rig.look||'auto';
   lids.value=rig.blinks?'timed':rig.lids||'auto';
   lids.disabled=!!rig.blinks;
   if(resetChoice)cue.value='blink';
   const marks=[
     ...(rig.glances||[]).map(([at,key])=>[at,key]),
     ...(rig.blinks||[]).map(at=>[at,'blink'])
   ].sort((a,b)=>a[0]-b[0]);
   notice.textContent=rig.blinks?'Only the listed blinks will play. Remove them to restore automatic blinking.':'Look directions refer to the screen. Drag the time slider to add a cue.';
   list.replaceChildren();
   for(const [at,key]of marks){
     const row=document.createElement('div'),seek=document.createElement('button'),remove=document.createElement('button');
     const blink=key==='blink',label=blink?'Blink':face.looks[key];
     row.dataset.at=at;row.dataset.kind=key;
     seek.type=remove.type='button';
     seek.textContent=sec(at)+' · '+label;seek.disabled=at>=span;
     if(seek.disabled){
        seek.textContent+=' (past end)';
        notice.textContent='This scene is shorter than a saved cue. Cues past the end do not play.'
     }
     seek.onclick=()=>{cue.value=key;jump(at)};
     remove.textContent='×';remove.setAttribute('aria-label','Remove '+label+' at '+sec(at));
     remove.onclick=()=>{
        const name=blink?'blinks':'glances';
        const remaining=current.rig[name].filter(row=>(blink?row:row[0])!==at);
        save(name,remaining.length?remaining:undefined);reset();refresh();set.focus()
     };
     row.append(seek,remove);list.append(row)
   }
 }
 function clock(t){
   ms=Math.max(0,Math.min(span-1,Math.round(t)));
   if(!panel.open||!current)return;
   const match=cue.value==='blink'?current.rig?.blinks?.includes(ms):current.rig?.glances?.some(([at])=>at===ms);
   const label=(match?'Replace at ':'Set at ')+sec(ms);
   if(set.textContent!==label)set.textContent=label
 }
 style.onchange=()=>{save('eyeStyle',style.value==='auto'?undefined:style.value);reset();refresh()};
 look.onchange=()=>{save('look',look.value==='auto'?undefined:look.value);refresh()};
 lids.onchange=()=>{save('lids',lids.value==='auto'?undefined:lids.value);refresh()};
 cue.onchange=()=>clock(ms);
 set.onclick=()=>{
   const at=ms,key=cue.value,rig=current.rig||{};
   if(key==='blink'){
     save('lids',undefined);
     save('blinks',[...new Set([...(rig.blinks||[]),at])].sort((a,b)=>a-b))
   }else{
     save('glances',[...(rig.glances||[]).filter(row=>row[0]!==at),[at,key]].sort((a,b)=>a[0]-b[0]))
   }
   reset();jump(at);
 };
 panel.ontoggle=()=>{
   if(!current||panel.hidden)return;
   if(panel.open){zoom(true);jump(ms)}
   else {zoom(false);refresh()}
 };
 button.onclick=()=>{
   if(!panel.open)panel.open=true;
   else {zoom(!focus);if(focus)jump(ms);else refresh()}
 };
 $('animatedEyeDone').onclick=()=>{panel.open=false;panel.querySelector('summary').focus()};
 return {
   load(draft,nextId,length){
     current=draft;id=nextId;span=Math.max(1,Math.round(length||8000));ms=0;
     button.hidden=panel.hidden=!target(id);
     panel.open=false;zoom(false);
     if(!panel.hidden)reset(true)
   },
   clock,
   full(){zoom(false)},
   get period(){return panel.open&&!panel.hidden?span:0},
   get active(){return focus}
 }
}
