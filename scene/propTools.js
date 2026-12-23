import {propRange} from './backdrop.js';
import {colors,reveals,editableChart,teachingPanel,headingProp,itemCount,defaultValues,defaultLabels} from './props.js';
import {rangeFor,clamp,visible} from './intervals.js';
import {design} from './design.js';
import {turnAt} from './speech.js';
import {stageFrame} from './blocking.js';
import {durations,exitOf,durationOf,layers,layerOf,holdTime,moving,changeEffect} from './propMotion.js';
import {normalized} from './marks.js';
export function floorPoint(canvas,event,c,i,local,still){
 const point=normalized(canvas,event.clientX,event.clientY);if(!point)return;
 const h=960*canvas.height/canvas.width,d=design(c,i),speaker=turnAt(c,d,local);
 if(speaker!=='Off')d.speaker=speaker;
 const {G,W,cam}=stageFrame(c,d,h,local,local,still),scale=G.w/W;
 const px=point[0]*9.6-G.x,py=point[1]*h/100-G.y;
 if(px<0||px>G.w||py<0||py>G.h)return;
 const {back,span}=propRange(c.background);
 return [(px/(scale*cam.z)+cam.x)*100/W,((py-(G.h-300*scale)/2)/(scale*cam.z)+cam.y-back)*100/span]
}
export function placement(api,get){
 const cv=document.getElementById('board');
 let drag;
 cv.addEventListener('pointerdown',e=>{
  const {c,item,i}=get();if(!item||(item.panel&&item.panel!=='Stage')||e.button!==0||drag)return;
  api.pause();
  let local=api.local();
  const still=api.project().motion==='still'||local<1;
  if(!visible(c,item.id,local))return;
  if(!still&&moving(c,item,local)){local=holdTime(c,item);api.seek(local)}
  const pos=floorPoint(cv,e,c,i,local,still);if(!pos)return;
  drag={c,item,i,local,still,ref:pos,point:[item.x,item.z],ptr:e.pointerId};
  cv.setPointerCapture(e.pointerId);e.preventDefault()
 });
 cv.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.ptr||drag.item!==get().item)return;
  const {c,item,i,local,still,ref}=drag,now=floorPoint(cv,e,c,i,local,still);if(!now)return;
  drag.point=[Math.round(clamp(item.x+now[0]-ref[0],0,100)),Math.round(clamp(item.z+now[1]-ref[1],0,100))];
  api.previewProp(item,drag.point)
 });
 cv.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.ptr)return;
  const {item,point}=drag;drag=null;
  if(item===get().item&&(item.x!==point[0]||item.z!==point[1]))api.edit(()=>{[item.x,item.z]=point})
 });
 cv.addEventListener('lostpointercapture',()=>{if(drag){drag=null;api.repaint()}})
}
export function propTools(pane,item,api,node,button,select,timing,browse,remove){
 const change=(k,v)=>api.edit(()=>item[k]=v);
 const card=api.project().cards.find(c=>c.blocking?.props?.includes(item));
 const group=()=>{const div=node('div');div.className='propControls';pane.append(div);return div};
 if(teachingPanel(item.kind))pane.append(select('Display',['Stage','Left','Right'],item.panel||'Stage',v=>change('panel',v)));
 if(item.panel&&item.panel!=='Stage')pane.append(node('p','This panel stays in front. Choose Stage to move it freely.'));
 else{
  pane.append(select('Layer',layers,layerOf(item),v=>api.edit(()=>{
   item.front=v===layers[2];if(v===layers[1])item.behind=true;else delete item.behind
  })));
  const pair=group();
  for(const [key,title,min,max] of [['x','Across %',0,100],['z','Depth %',0,100],['size','Size %',item.mediaId?10:50,item.mediaId?250:145],['lift','Lift %',0,100]]){
   const l=node('label',title),f=node('input');f.type='number';f.min=String(min);f.max=String(max);f.value=String(item[key]??0);
   f.onchange=()=>{if(!Number.isFinite(f.valueAsNumber)){f.value=String(item[key]??0);return}change(key,clamp(Math.round(f.valueAsNumber),min,max))};
   l.append(f);pair.append(l)
  }
  pane.append(node('p','Drag to position. Depth runs from 0% far away to 100% near you. Lift raises the prop without changing its depth.'))
 }
 const moves=group();
 for(const [edge,title,word] of [['reveal','Entrance','From'],['exit','Exit','To']]){
  const effects=['None','Fade','Rise','Pop',word+' left',word+' right',word+' above',word+' below'];
  const current=edge==='reveal'?item.reveal:exitOf(item);
  moves.append(select(title,effects,effects[reveals.indexOf(current)],v=>api.edit(()=>changeEffect(item,edge,reveals[effects.indexOf(v)]))))
 }
 const timeLabels=durations.map(n=>n/1000+' s');
 if(item.reveal!=='Still'||exitOf(item)!=='Still'){
  pane.append(select('Time per move',timeLabels,timeLabels[durations.indexOf(durationOf(item))],v=>api.edit(()=>{
   item.travelMs=durations[timeLabels.indexOf(v)];delete item.trim
  })));
  if(api.project().motion==='still')pane.append(node('p','Reduced motion is on. Props stay in position during their visible time.'))
 }
 group().append(button('Show prop',()=>api.seek(holdTime(card,item))),button('Set timing',()=>timing(item.id)),
  button('Replay scene',()=>document.getElementById('replayScene').click()),button('More props',browse));
 if(item.mediaId){
  const label=node('label','Prop name'),field=node('input');field.maxLength=48;field.value=item.text;
  field.onchange=()=>change('text',field.value.trim()||'Image');label.append(field);pane.append(label)
 }else pane.append(select('Color',Object.keys(colors),item.color,v=>change('color',v)));
 if(headingProp(item.kind)){
  const label=node('label','Sign or heading'),field=node('input');
  field.maxLength=48;field.value=item.text;field.placeholder='Optional text';
  field.onchange=()=>change('text',field.value.trim());label.append(field);pane.append(label)
 }
 const count=itemCount(item.kind);
 if(count){
  const chart=editableChart(item.kind),fields=node('div');fields.className='propData';
  const labels=item.labels||(chart?defaultLabels:Array(count).fill(''));
  labels.forEach((v,i)=>{
   const row=node('div'),word=node('input');
   word.maxLength=chart?6:18;word.value=v;word.placeholder='Item '+(i+1);word.setAttribute('aria-label','Label '+(i+1));
   word.onchange=()=>{const a=labels.slice();a[i]=word.value.trim();change('labels',a)};row.append(word);
   if(chart){
    const data=item.values||defaultValues,n=node('input');n.type='number';n.min='0';n.max='9999';n.value=String(data[i]);n.setAttribute('aria-label','Value '+(i+1));
    n.onchange=()=>{if(!Number.isFinite(n.valueAsNumber)){n.value=String(data[i]);return}const a=data.slice();a[i]=clamp(Math.round(n.valueAsNumber),0,9999);change('values',a)};row.append(n)
   }
   fields.append(row)
  });
  pane.append(node('strong',chart?'Labels and values':item.kind==='Comparison board'?'Comparison labels':'Items'),fields,
   button(item.revealItems?'Show all at once':'Reveal one at a time',()=>change('revealItems',!item.revealItems)))
 }
 pane.append(button('Remove prop',remove))
}
export function tripTools(panel,card,k,api,names,node,button,select,defaults){
 const trip=card.blocking?.[k+'Trip'],key=k+'Trip',stay='Stay in place';
 const [a,b]=rangeFor(card,k);
 function save(v){api.edit(c=>{const s=c.blocking??=defaults();if(v)s[key]=v;else delete s[key]})}
 panel.append(select('Walk to',[stay,...names],trip?names[trip[0]]:stay,v=>save(v===stay?null:[names.indexOf(v),trip?.[1]??10,trip?.[2]??85])));
 if(!trip)return;
 if(trip.length===5)panel.append(node('p','This walk continues across a split. Changing its timing creates a new full walk.'));
 const percent=()=>Math.round(clamp((api.local()-a)/(b-a)*100,0,100));
 const sec=n=>((a+(b-a)*n/100)/1000).toFixed(2);
 panel.append(node('p','Walk from '+sec(trip[1])+' to '+sec(trip[2])+' seconds. The grid sets the starting position.'),
  button('Start here',()=>save([trip[0],Math.max(0,Math.min(percent(),trip[2]-1)),trip[2]])),
  button('Arrive here',()=>save([trip[0],trip[1],Math.min(100,Math.max(percent(),trip[1]+1))])),
  button('Reverse walk',()=>api.edit(c=>{const s=c.blocking;const old=s[k];s[k]=trip[0];s[key]=[old,trip[1],trip[2]];const other=k==='host'?'guest':'host';if(s[other]===s[k])s[other]=old})),
  button('Replay scene',()=>document.getElementById('replayScene').click()));
 if(trip[0]===(card.blocking||defaults())[k])panel.append(node('p','Choose a different destination to see movement.'));
 if(b-a<900||Number(sec(trip[2]))-Number(sec(trip[1]))<.9)panel.append(node('p','Allow more time for a slower walk.'))
}
