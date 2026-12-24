import {walkTools} from './walkTools.js';
import {validFacing} from './routes.js';
import {isAnimated,choicesFor,equipment,portraitWhenVisible} from "./animated.js";
import {validProductionCard} from './production.js';
import {stageActions} from './stageActions.js';
import {sceneCollections,sceneSearchTerms,paintSceneThumbnail} from './sceneCollections.js';
import {characterSearchTerms} from './characterCatalog.js';
import {characterStyles,characterStyle} from './characterStyles.js';
import {styleMedallion,stylePicker} from './stylePicker.js';
import {validCuts} from './camera.js';
import {actingTools} from './actingTools.js';
import {validResponse} from './directing.js';
import {validMotionPlacement} from './motionClips.js';
import {validPacing} from './lessonPacing.js';
import {assetHistory,assetId} from './assetHistory.js';
export {applyTemplate,builtInTemplates,readTemplates,templateFromProject,templateScript,validTemplateScenes,writeTemplates} from './lessonTemplates.js';
export {lessonChapters,reflectionHolds} from './lessonPacing.js';
export {teachingExports} from './lessonResources.js';
export {accessibleTranscript,captionDefaults,validCaptionDisplay} from './captionAccess.js';
export {validSoundtrack,maxMusicSeconds,addSoundtrack,narrationScale} from './soundtrack.js';
export {audioMixerPanel} from './audioMixerPanel.js';
export {clipLength, loadMotion, validMotionLibrary} from './motionClips.js';
export {motionPanel} from './motionPanel.js';
import {validOverlay,overlayPanel,paintOverlay} from './overlays.js';
export {overlayPanel,paintOverlay,validOverlay} from './overlays.js';
export {mediaPanel,brandPanel} from './projectMedia.js';
export {validMedia,mediaData} from './media.js';
export {validBrand,brandIssues} from './brand.js';
import {directStage,reposition} from './arrange.js';
import {props,drawProp,addProp,teachingPanel} from './props.js';
import {placement,propTools,tripTools} from './propTools.js';
import {illustrations,matchesProp} from './propCatalog.js';
import {propPicker,keyOf,roomOf,illustrationTile} from './propPicker.js';
import {disposeLibraryItem} from './propLibrary.js';
import {setRange} from './propMotion.js';
import {validSpeech} from './speech.js';
export {splitSpeech} from './speech.js';
import {starters,arrange,sceneThumb} from './starters.js';
export {startLesson,matchCast,restyle,arrange,starters} from './starters.js';
import {wardrobe,shelf} from './wardrobe.js';
import {displayName} from './look.js';
import {gestures} from './movement.js';
import {types,validMarks} from './marks.js';
import {tools} from './markTools.js';
import {motions,mouthModes,motionOK} from './movement.js';
export {capture,applySetup,reuseSetup,validShelf} from './presets.js';
import {people,rooms,poses,templates,design,validDesign} from './design.js';
import {validLook} from './look.js';
import {actor,set,palette,characterDefaults} from './cast.js';
import {icons,timing} from './lesson.js';
import {illustrate} from './illustrate.js';
import {defaults,eligible,validSet,shots,marks,theatre} from './blocking.js';
import {validTiming,rangeFor,span,timingAnchors,edgeAt} from './intervals.js';
import {changes,accents,speeds} from './effects.js';
export {story,pictureReady,pictures} from './composition.js';
export {addCue} from './intervals.js';
export const supported=c=>validFacing(c)&&validResponse(c)&&validProductionCard(c)&&validPacing(c)&&(c.visualDescription===undefined||typeof c.visualDescription==='string'&&c.visualDescription.length<=300)&&(c.musicMuted===undefined||typeof c.musicMuted==='boolean')&&validMotionPlacement(c.motionClip)&&validOverlay(c)&&validCuts(c)&&validSpeech(c)&&validMarks(c)&&motionOK(c)&&validDesign(c)&&validTiming(c)&&validSet(c.blocking)&&validLook(c.hostLook)&&validLook(c.guestLook);
const collection=[['Characters',people],['Scene starters',starters],['Sets',rooms],['Props',props],['Visual cues',types],['Pictures',icons],['Poses',poses],['Gestures',gestures],['Entrances',motions],['Exits',motions],['Layouts',templates],['Effects',accents],['Transitions',changes],['Sounds',['Bell','Click','Silent']]];
export function rows(c,i,visuals,audio,soundtrack){
 const d=design(c,i),out=[],s=c.blocking;
 if(eligible(d)){
  out.push(['host',displayName(c,d,'host')]);
  if(d.layout==='Workplace dialogue')out.push(['guest',displayName(c,d,'guest')]);
 }
 if(c.emphasis&&c.emphasis!=='None')out.push(['fx',c.emphasis]);
 out.push(['visuals','Visuals']);
 if(visuals){
  out.push(['heading','Heading']);
  if(c.overlay)out.push(['overlay',c.overlay.title]);
  if(c.motionClip)out.push(['motionClip','Animation clip']);
  for(const m of c.marksOnStage||[])out.push([m.id,m.text||m.kind]);
  if(eligible(d)){
   out.push(['room',c.background?'Imported background':d.place]);
   if(s?.showDesk)out.push(['desk','Desk']);
   for(const p of s?.props||[])out.push([p.id,p.text||p.kind]);
  }
  if(d.points.length)d.points.forEach((p,n)=>out.push(['item'+n,p]));
  else if(!eligible(d)||s?.showArt!==false)out.push(['art','Picture']);
 }
 out.push(['audio','Audio']);
 if(audio){
  out.push(['voice','Narration']);
  if(soundtrack)out.push(['music',c.musicMuted?'Music · muted':'Background music']);
  if(c.chime)out.push(['sound',c.chime]);
 }
 return out;
}
export function choose(c,i,group,name,role){
 if(group==='Props'){
  if(!eligible(design(c,i)))c.layout='Definition';
  const s=c.blocking??=defaults(),item=addProp(s,name);
  if(item){if(c.intervals)delete c.intervals[item.id];s.shot='Wide';if(teachingPanel(name)&&!s.props.some(p=>p.panel&&p.panel!=='Stage')){item.panel=s.host%3===2?'Left':'Right';if(design(c,i).layout==='Workplace dialogue'||s.showArt)item.panel='Stage'}}
  return item
 }
 if(group==='Scene starters'){arrange(c,i,name);return}
 const d=design(c,i);
 if(group==='Layouts'){c.layout=name;delete c.points;delete c.symbols}
 if(['Characters','Sets','Poses'].includes(group)){
  if(!eligible(d))c.layout='Definition';
  if(group==='Characters'){
   if(role==='guest')c.layout='Workplace dialogue';
   const other=role==='guest'?'host':'guest';
   if(d[other]===name)c[other]=d[role]===name?people.find(p=>p!==name):d[role];
   if(d[other]===name){
    const swap=c[other+'Look'];c[other+'Look']=c[role+'Look'];c[role+'Look']=swap;
   }else if(name!==d[role])delete c[role+'Look'];
   c[role]=name;
  }else if(group==='Sets'){delete c.background;c.place=name}
  else c.pose=name;
 }
 if(eligible(design(c,i)))c.blocking??=defaults();
 if(group==='Pictures'){delete c.visualBeat;
  c.art=name;delete c.image;delete c.mediaId;delete c.credit;
  if(c.symbols)c.symbols[0]=name;
  if(c.blocking)c.blocking.showArt=true;
 }
 if(group==='Entrances'||group==='Exits'||group==='Gestures'){
  if(role==='guest')c.layout='Workplace dialogue';
  else if(!eligible(d))c.layout='Definition';
  c.blocking??=defaults();
  c[role+(group==='Gestures'?'Gesture':group==='Entrances'?'In':'Out')]=name;
 }
 if(group==='Effects')c.emphasis=name;
 if(group==='Transitions')c.transition=name;
 if(group==='Sounds'){if(name==='Silent')delete c.chime;else c.chime=name}
}
const id=x=>document.getElementById(x);
function node(tag,text){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;return n}
function button(text,fn){const b=node('button',text);b.onclick=fn;return b}
function select(label,values,value,fn){
 const l=node('label',label+' '),s=node('select');
 s.setAttribute('aria-label',label);
 for(const x of values)s.add(new Option(x,x));s.value=value;s.onchange=()=>fn(s.value);l.append(s);return l
}
function preview(group,name,look,style){
 const cv=node('canvas');cv.width=150;cv.height=100;cv.setAttribute('aria-hidden','true');
 const ctx=cv.getContext('2d');
 if(group==='Characters' && portraitWhenVisible(cv,name))return cv;
 if(group==='Character Styles')styleMedallion(ctx,name);
 else if(group==='Props'){ctx.translate(75,94);ctx.scale(.38,.38);drawProp(ctx,{kind:name,color:'Ocean',text:''},1,style)}
 else if(group==='Teaching setups')paintSceneThumbnail(ctx,name,style);
 else if(group==='Scene starters')sceneThumb(ctx,name,style);
 else if(group==='Characters'||group==='Poses'){ctx.translate(75,80);ctx.scale(.41,.41);actor(ctx,group==='Characters'?name:'Maya',group==='Poses'?name:'Explain',240,0,look,{},style)}
 else if(group==='Sets'){ctx.scale(.375,.36);set(ctx,name,1,style)}
 else if(group==='Pictures'){ctx.translate(15,0);ctx.scale(.4,.4);illustrate(ctx,name,1,0)}
 else return null;
 return cv
}
export function mount(api){
 let cameraOpen=false,gesturesOpen=false,personalize=false,role='host',visuals=false,audio=false,acting='host',theatrical=false,selected='',index=-1,card,snapTiming=true;
 const cues=tools(api,()=>card,key=>{
  visuals=true;selected=key;id('trackBody').hidden=false;id('toggleTracks').setAttribute('aria-expanded','true');lanes();
  id('trimRow').querySelector('button')?.focus()
 });
 const group=id('assetType'),q=id('assetQuery'),filter=id('assetFilter');
 const catalog=assetHistory({getItem:key=>localStorage.getItem(key),setItem:(key,value)=>localStorage.setItem(key,value)});
 group.add(new Option('All categories',''));
 for(const [g] of collection)group.add(new Option(g,g));
 group.add(new Option('Teaching setups','Teaching setups'),1);
 group.add(new Option('My cast','My cast'));
 group.add(new Option('Preset actions','Preset actions'));
 group.add(new Option('Character Styles','Character Styles'),0);
 const compareStyle=stylePicker(api);
 const styleShortcut=id('browseCharacterStyles');
 let shownProject,shownStyle;
 function browseCategory(category){
  id('edit').classList.remove('bigStage');
  group.value=category;filter.value='all';q.value='';
  if(id('paneAssets').hidden)id('showAssets').click();
  else{assets();q.focus()}
 }
 function openActorActions(person,action){
  const trigger=id('openStageActions');trigger.dataset.role=person;
  if(action)trigger.dataset.action=action;
  trigger.click()
 }
 id('assetBrowseScenes').onclick=()=>id('openSceneLibrary').click();
 id('assetBrowsePeople').onclick=()=>browseCategory('Characters');
 id('assetBrowseActions').onclick=()=>browseCategory('Preset actions');
 function sceneAssets(){
  const panel=id('sceneAssets'),zone=id('sceneAssetLinks');zone.replaceChildren();
  panel.hidden=!card||Boolean(q.value.trim())||!!group.value||filter.value!=='all';
  if(panel.hidden)return;
  const layout=design(card,index);
  function stageItem(key,name){
   return button(name,()=>{acting=key;id('showStage').click();id('paneStage').querySelector('select[aria-label="Position"]')?.focus()})
  }
  if(eligible(layout)){
   const cast=layout.layout==='Workplace dialogue'?['host','guest']:['host'];
   for(const person of cast)zone.append(stageItem(person,displayName(card,layout,person)));
   for(const prop of card.blocking?.props||[])zone.append(stageItem(prop.id,prop.text||prop.kind));
  }
  if(card.marksOnStage?.length)zone.append(button('Visual cues',()=>{id('showNotes').click();id('paneNotes').querySelector('button,select')?.focus()}));
  panel.hidden=!zone.childElementCount
 }
 styleShortcut.onclick=()=>{group.value='Character Styles';filter.value='all';q.value='';assets();group.focus()};
 const showLibrary=propPicker({...api,syncProps:()=>{if(!id('paneAssets').hidden)assets()}},catalog,
  name=>preview('Props',name,undefined,characterStyle(api.project().characterStyle).id),
  (scene,i,name)=>choose(scene,i,'Props',name,role),
  ({next,prop})=>{
   api.edit(c=>{
    Object.assign(c,next.cards[index]);
    if(next.media)api.project().media=next.media;
    if(next.backgrounds)api.project().backgrounds=next.backgrounds;
    acting=prop.id;
   });
   id('edit').classList.remove('bigStage');
   id('showStage').click();id('side').scrollTop=0;
   id('paneStage').querySelector('select[aria-label="Layer"],select[aria-label="Display"]')?.focus({preventScroll:true});
  });
 function browseProps(){showLibrary()}
 for(const name of ['browseProps','assetBrowseProps','quickProps']){
  const link=id(name);
  link.setAttribute('aria-haspopup','dialog');link.setAttribute('aria-controls','propDialog');
  link.onclick=browseProps;
 }
 const importProp=button('Add from My media',()=>id('openMedia').click());
 importProp.id='importProp';importProp.hidden=true;id('choices').before(importProp);
 function addMediaProp(media){
  if(!card||!api.project().media?.includes(media))throw Error('Choose a scene and a picture in this project.');
  if(card.blocking?.props?.length>=6)throw Error('Remove one of the six props before adding another.');
  api.edit(c=>{
   if(!eligible(design(c,index)))c.layout='Definition';
   const s=c.blocking??={...defaults(),showDesk:false,showArt:false};
   const prop=addProp(s,'Image',media);
   if(c.intervals)delete c.intervals[prop.id];
   acting=prop.id
  });
  id('edit').classList.remove('bigStage');
  id('showStage').click();id('side').scrollTop=0
 }
 const currentProp=()=>card?.blocking?.props?.find(p=>p.id===acting);
 directStage(api,()=>({c:card,i:index,active:!id('paneStage').hidden&&!currentProp(),theatrical}),k=>{acting=k;stageTools()});
 placement(api,()=>({c:card,item:card&&!id('paneStage').hidden&&eligible(design(card,index))?currentProp():null,i:index}));
 function assets(){
  const zone=id('choices');zone.replaceChildren();
  const search=q.value.trim().toLowerCase(),words=search.split(/\s+/).filter(Boolean);
  const mode=filter.value||'all',category=group.value,tiles=[],style=characterStyle(api.project().characterStyle);
  const filterAsset=(kind,title)=>catalog.matches(title,mode)&&(!category||category===kind);
  const browseHome=!search&&!category&&mode==='all';
   importProp.hidden=category!=='Props';
  id('assetResultCount').textContent='';
  styleShortcut.textContent='Character Style · '+style.name;
  q.placeholder=category?'Search '+category.toLowerCase():'Search all assets';
  q.setAttribute('aria-label',category?'Search '+category.toLowerCase():'Search all assets');
  shownProject=api.project();shownStyle=style.id;
  sceneAssets();
  if(browseHome)return;
  function addTile(key,b,title,pic){
   if(pic)b.prepend(pic);
   const tile=node('div');tile.className='assetTile';
   const star=button('',()=>{
    catalog.toggle(key);
    if(mode==='favorites'&&!catalog.favorite(key)){assets();filter.focus()}
    else update()
   });
   function update(){
    const isFavorite=catalog.favorite(key);
    star.textContent=isFavorite?'★ Favorite':'☆ Favorite';
    star.setAttribute('aria-label','Favorite '+title);
    star.setAttribute('aria-pressed',String(isFavorite));
   }
   star.className='assetFavorite';update();
   tile.append(b,star);tiles.push({key,tile})
  }
  if(search||mode!=='all'||group.value==='My cast'){
   for(const item of api.project().castList||[]){
    const title=item.look.name,key=assetId('My cast '+api.project().id,title);
    if(!filterAsset('My cast',key)||!words.every(word=>('My cast '+title+' '+item.person).toLowerCase().includes(word)))continue;
    const b=button(title,()=>{
     api.edit(c=>{
      const d=design(c,index);
      if(role==='guest')c.layout='Workplace dialogue';else if(!eligible(d))c.layout='Definition';
      c.host=d.host;c.guest=d.guest;
      c[role]=item.person;c[role+'Look']={...item.look};c.blocking??=defaults()
     });
     catalog.used(key);
     id('applied').textContent=title+' added to scene '+(index+1)+'.'
    });
    addTile(key,b,title,preview('Characters',item.person,item.look,style.id))
   }
   if(group.value==='My cast'&&mode==='all'&&!search&&!tiles.length)zone.append(node('p','Open Character studio and choose Save this design to My Cast.'))
  }
  if(search||mode!=='all'||group.value==='Character Styles'){
   for(const option of characterStyles){
    const key=assetId('Character Styles',option.name);
    if(!filterAsset('Character Styles',key)||!words.every(word=>('character styles '+option.name+' '+option.description).toLowerCase().includes(word)))continue;
    const b=button(option.name,()=>{if(card){catalog.used(key);compareStyle(option.id,card,index)}});
    b.classList.add('characterStyleTile');
    b.setAttribute('aria-label','Preview '+option.name+' character style');
    b.setAttribute('aria-haspopup','dialog');
    b.append(node('small',option.id===style.id?'Current lesson style':option.description));
    addTile(key,b,option.name,preview('Character Styles',option.id));
   }
  }
  if(search||mode!=='all'||group.value==='Teaching setups'){
   for(const scene of sceneCollections){
    const key=assetId('Teaching setups',scene.name),terms='teaching setups '+sceneSearchTerms(scene);
    if(!filterAsset('Teaching setups',key)||!words.every(word=>terms.includes(word)))continue;
    const b=button(scene.name,()=>api.openScene(scene.name,()=>catalog.used(key)));
    b.setAttribute('aria-label','Preview '+scene.name+' teaching setup');
    b.setAttribute('aria-haspopup','dialog');
    addTile(key,b,scene.name,preview('Teaching setups',scene.name,undefined,style.id));
   }
  }
  for(const action of stageActions){
   const key=assetId('Preset actions',action.name),terms='preset actions '+action.name.toLowerCase();
   if(!filterAsset('Preset actions',key)||!words.every(word=>terms.includes(word)))continue;
   const buttonNode=button(action.name,()=>{catalog.used(key);openActorActions(role,action.kind)});
   buttonNode.setAttribute('aria-haspopup','dialog');
   addTile(key,buttonNode,'Preset actions · '+action.name);
  }
  if(!category||category==='Props'){
   for(const entry of illustrations){
    const key=keyOf(entry);
    if(!filterAsset('Props',key)||!matchesProp(entry,search,roomOf(entry)?.name))continue;
    const b=button(entry.name,()=>showLibrary(entry));
    b.className='illustratedProp';b.setAttribute('aria-haspopup','dialog');
    b.setAttribute('aria-label','Preview '+entry.name+' prop');
    addTile(key,b,'Props · '+entry.name,illustrationTile(entry));
   }
  }
  for(const [g,names] of collection){
   if(category&&category!==g)continue;
   for(const name of names){
    const key=assetId(g,name);
    if(!filterAsset(g,key))continue;
    const terms=g==='Characters'?'characters '+characterSearchTerms(name):(g+' '+name).toLowerCase();
    if(!words.every(word=>terms.includes(word)))continue;
    const b=button(search?g+' · '+name:name,()=>{
      if(g==='Props'){
       if(card.blocking?.props?.length>=6){id('applied').textContent='Six props on this stage. Remove one before adding another.';return}
       api.edit(c=>{acting=choose(c,index,g,name,role).id});
       catalog.used(key);
       id('showStage').click();id('side').scrollTop=0;return
      }
      if(g==='Visual cues'){id('showNotes').click();cues.add(name);catalog.used(key);return}
      if(g==='Sounds'&&name!=='Silent')audio=true;
      api.edit(c=>choose(c,index,g,name,role),g==='Sounds');
      catalog.used(key);
      id('applied').textContent=name+' applied to scene '+(index+1)+'.';
    });
    b.setAttribute('aria-label',g+' · '+name);
    addTile(key,b,g+' · '+name,preview(g,name,undefined,style.id));
   }
  }
  if(mode==='recent')tiles.sort((a,b)=>catalog.recentIndex(a.key)-catalog.recentIndex(b.key));
  zone.append(...tiles.map(entry=>entry.tile));
  if(search)id('assetResultCount').textContent=tiles.length===1?'1 result':tiles.length+' results';
  if(!zone.childElementCount)zone.append(node('p',search?(category?'No matches in '+category+'. Choose All categories to widen the search.':'No matches. Try another search.'):
   mode==='favorites'?'Favorite an asset to find it here.':mode==='recent'?'Use an asset to see it here.':'No assets in this category.'));
 }
 group.onchange=assets;q.oninput=assets;filter.onchange=assets;
 id('showStarters').onclick=()=>{id('edit').classList.remove('bigStage');group.value='Scene starters';filter.value='all';q.value='';id('showAssets').click()};
 id('actorRole').onchange=e=>role=e.target.value;
 for(const key of ['Scenes','Assets','Stage','Notes']){
  id('show'+key).onclick=()=>{
   for(const x of ['Scenes','Assets','Stage','Notes']){
    id('show'+x).setAttribute('aria-pressed',String(x===key));
    id('pane'+x).hidden=x!==key;
   }
   cues.refresh();id('board').classList.toggle('placingProp',key==='Stage'&&!!currentProp());
   if(key==='Assets'){assets();q.focus()}
   if(key==='Stage')stageTools()
  };
 }
 id('openWalk').onclick=()=>{
   id('edit').classList.remove('bigStage');
   if(!['host','guest'].includes(acting))acting='host';
   gesturesOpen=true;id('showStage').click();
   const box=id('walkDirection')||id('motionSection')||id('paneStage');
   box.open=true;box.scrollIntoView({block:'nearest'});
   box.querySelector('select')?.focus({preventScroll:true});
 };
 id('openDirection').onclick=()=>{
  id('edit').classList.remove('bigStage');id('showStage').click();
  const box=id('dialogueDirection')||id('paneStage');
  box.scrollIntoView({block:'nearest'});box.querySelector('select')?.focus({preventScroll:true});
 };
 function stageTools(){
  const pane=id('paneStage');pane.replaceChildren();if(!card)return;
  const d=design(card,index),duo=d.layout==='Workplace dialogue';
  const change=(key,value)=>api.edit(c=>c[key]=value);
  pane.append(select('Layout',templates,card.layout||'Classic',x=>api.edit(c=>choose(c,index,'Layouts',x,role))));
  if(eligible(d)){
   const s=card.blocking||defaults();
   const move=(k,v)=>api.edit(c=>{c.blocking??=defaults();c.blocking[k]=v});
   if((!duo&&acting==='guest')||(acting.startsWith('prop')&&!currentProp()))acting='host';
   const targets=duo?['host','guest','desk']:['host','desk'];
   for(const item of s.props||[])targets.push(item.id);
   const names=targets.map(x=>{
    if(!x.startsWith('prop'))return x==='desk'?'Desk':displayName(card,d,x)+(duo?(x==='host'?' · Presenter':' · Partner'):'');
    const p=s.props.find(item=>item.id===x);
    return (p.mediaId?p.text||'Image':p.kind)+' '+(Number(x.slice(-1))+1)
   });
   pane.append(select('Position',names,names[targets.indexOf(acting)],v=>{acting=targets[names.indexOf(v)];stageTools()}));
   const item=currentProp();
   if(!item)pane.append(actingTools({card,s,api,names,duo,speaker:d.speaker,node,button,select,move,change,open:cameraOpen,onOpen:v=>cameraOpen=v}));
   id('board').classList.toggle('placingProp',!!item);
   if(item){
    propTools(pane,item,api,node,button,select,key=>{
     visuals=true;selected=key;id('trackBody').hidden=false;id('toggleTracks').setAttribute('aria-expanded','true');lanes()
    },browseProps,()=>api.edit(c=>{
     c.blocking.props=c.blocking.props.filter(x=>x!==item);
     if(c.intervals)delete c.intervals[item.id];
     if(item.mediaId)disposeLibraryItem(api.project(),item);
     acting='host'
    }))
   }else if(acting!=='desk'){
    const key=acting+'Look',look=card[key]||{},name=d[acting],colors=palette(name,look);
    const box=node('details');box.open=personalize;
    box.ontoggle=()=>{if(box.isConnected)personalize=box.open};
    box.append(node('summary','Customize '+displayName(card,d,acting)));
    const setLook=(k,v)=>api.edit(c=>c[key]={...look,[k]:v});
    wardrobe(box,api,card,key,name,setLook,node,select,button);
    for(const [n,k,title] of [[3,'accent','Trim'],[4,'pants','Trousers'],[2,'shirt','Shirt'],[1,'hair','Hair or scarf'],[0,'skin','Skin tone']]){
     const l=node('label',title),color=node('input');l.className='lookField';
     color.type='color';color.value=colors[n]||look.pants||'#314462';color.onchange=()=>setLook(k,color.value);
     l.append(color);box.append(l)
    }
    const glasses=look.glasses??characterDefaults(name).glasses;
    box.append(button(glasses?'Remove glasses':'Add glasses',()=>setLook('glasses',!glasses)),button('Reset look',()=>api.edit(c=>delete c[key])));
    shelf(box,api,card,key,name,node,select,button);
    if(!isAnimated(name))pane.append(box);
    const movement=node('details');movement.id='motionSection';movement.open=gesturesOpen;
    movement.ontoggle=()=>{if(movement.isConnected)gesturesOpen=movement.open};
    movement.append(node('summary','Animate '+displayName(card,d,acting)));
    if(equipment(name))movement.append(node('p',equipment(name)==='wheelchair'?'The chair stays at this stage mark.':'Both crutches stay on the floor at this mark.'));
    else if(isAnimated(name))walkTools({box:movement,card,k:acting,d,api,marks:theatrical?theatre:marks,node,button,select,defaults,duo});
    else tripTools(movement,card,acting,api,theatrical?theatre:marks,node,button,select,defaults);
    movement.append(select('Gesture',isAnimated(name)?choicesFor(name,card[acting+'Rig']?.view):gestures,card[acting+'Gesture']||'Default',v=>api.edit(c=>{c.blocking??=defaults();c[acting+'Gesture']=v})));
    for(const [suffix,title] of [['In','Entrance'],['Out','Exit']]){
     const field=acting+suffix;
     movement.append(select(title,motions,card[field]||'None',v=>api.edit(c=>{c.blocking??=defaults();c[field]=v})))
    }
    movement.append(select('Speaker mouth',mouthModes,card.lip||'Natural',v=>change('lip',v)));
    const offsets=['160 ms earlier','80 ms earlier','With audio','80 ms later','160 ms later'];
    movement.append(select('Lip timing',offsets,offsets[2+(card.lag||0)/80],v=>change('lag',(offsets.indexOf(v)-2)*80)));
    movement.append(button('Speech and lip sync',()=>id('editSpeech').click()));pane.append(movement)
   }
   if(!item&&acting!=='desk'&&s.shot==='Wide'&&card.blocking)pane.append(node('p','Drag a character on stage or choose a starting position.'));
   const grid=node('div');grid.className='markGrid';
   (theatrical&&!item?theatre:marks).forEach((m,n)=>{
    const b=button(m,()=>api.edit(c=>{
     const pos=c.blocking??=defaults();
     if(item){delete item.panel;item.x=[20,50,80][n%3];item.z=[10,55,95][Math.floor(n/3)];return}
     reposition(pos,acting,n);
    }));
    b.setAttribute('aria-pressed',String(item?item.x===[20,50,80][n%3]&&item.z===[10,55,95][Math.floor(n/3)]:s[acting]===n));grid.append(b)
   });
   pane.append(grid);
   if(!item)pane.append(button(theatrical?'Use audience labels':'Use theatre labels',()=>{theatrical=!theatrical;stageTools()}));
   if(!item)pane.append(button('Add prop',browseProps));
   if(item&&item.panel&&item.panel!=='Stage')pane.append(node('p','Selecting a grid position returns the panel to the stage.'));

   for(const [k,label] of [['showDesk','desk'],['showArt','picture']])pane.append(button((s[k]?'Hide ':'Show ')+label,()=>move(k,!s[k])));
  }else{
   pane.append(button('Add presenter',()=>api.edit(c=>choose(c,index,'Layouts','Definition',role))),button('Add conversation',()=>api.edit(c=>choose(c,index,'Layouts','Workplace dialogue',role))));
  }
  d.points.forEach((x,j)=>{
    const l=node('label','Item '+(j+1)),field=node('input');field.maxLength=38;field.value=x;
    field.onchange=()=>change('points',d.points.map((v,k)=>j===k?field.value.trim():v));l.append(field);pane.append(l);
  });
  pane.append(select('Transition',changes,card.transition||'Cut',x=>change('transition',x)),select('Animation speed',speeds,card.speed||'Normal',x=>change('speed',x)));
 }
 function lanes(){
  const zone=id('lanes'),focused=document.activeElement;
  const focusKey=zone.contains(focused)?focused.dataset.trackRow:undefined;
  const scroll=zone.scrollTop;
  zone.replaceChildren();if(!card)return;
  const project=api.project(),length=span(card),items=rows(card,index,visuals,audio,project.soundtrack);
  const groupCounts={visuals:rows(card,index,true,false,project.soundtrack).length-rows(card,index,false,false,project.soundtrack).length,
   audio:1+Number(!!project.soundtrack)+Number(!!card.chime)};
  let folderKey='';
  const musicDuration=project.soundtrack?Math.max(0,Math.min(length,api.musicEnd()-timing(project)[index])):0;
  for(const [k,title] of items){
   const name=k==='music'&&!musicDuration?'Music · ended':title;
   const folder=k==='audio'||k==='visuals',open=k==='audio'?audio:visuals;
   const r=node('div');r.className='track';
   if(folder){folderKey=k;r.classList.add('trackFolder')}
   else if(folderKey)r.classList.add('trackChild',folderKey+'Child');
   const label=button(name,()=>{
    if(folder){if(k==='audio')audio=!audio;else visuals=!visuals;lanes();return}
    if(k==='voice'){id('reviseNarration').click();return}
    if(k==='music'){id('openAudioMix').click();return}
    selected=k;markTrack();trim()
   });
   label.title=name;label.dataset.trackRow=k;
   if(!folder&&k!=='voice'&&k!=='music'){label.dataset.trackKey=k;label.setAttribute('aria-pressed',String(selected===k))}
   if(folder){
    label.setAttribute('aria-expanded',String(open));
    label.setAttribute('aria-label',name);
    const count=node('span',String(groupCounts[k]));count.className='trackCount';count.setAttribute('aria-hidden','true');label.append(count)
   }
   const track=node('div');track.className='rail';
   const [a,b]=k==='music'?[0,musicDuration]:folder||k==='voice'?[0,length]:rangeFor(card,k);
   const bar=button('',()=>label.click());bar.className='strip '+k+(k==='music'&&card.musicMuted?' musicMuted':'');
   bar.tabIndex=-1;bar.setAttribute('aria-hidden','true');
   bar.style.left=100*a/length+'%';bar.style.width=100*(b-a)/length+'%';
   bar.title=name+' · '+(a/1000).toFixed(2)+' – '+(b/1000).toFixed(2)+' s';
   if(!folder)label.setAttribute('aria-description',(a/1000).toFixed(2)+' to '+(b/1000).toFixed(2)+' seconds');
   if(!folder&&(k!=='music'||musicDuration))track.append(bar);
   if(!folder&&k!=='voice'&&k!=='music'){
    for(const edge of [0,1]){
     const grip=node('span');grip.className='grip';grip.style.left=100*(edge?b:a)/length+'%';grip.title=edge?'Drag to change exit':'Drag to change entrance';
     grip.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();const rect=track.getBoundingClientRect(),from=card;
      let start=a,stop=b;grip.setPointerCapture(e.pointerId);
      grip.onpointermove=ev=>{
       if(card!==from)return;
       const v=Math.round((ev.clientX-rect.left)/rect.width*length);
       if(edge)stop=Math.max(start+1,Math.min(v,length));else start=Math.min(stop-1,length-34,Math.max(0,v));
       bar.style.left=100*start/length+'%';bar.style.width=100*(stop-start)/length+'%';
       grip.style.left=100*(edge?stop:start)/length+'%';
       id('trackNotice').textContent=name+' · '+(start/1000).toFixed(2)+' to '+(stop/1000).toFixed(2)+' s';
      };
      grip.onpointercancel=()=>lanes();
      grip.onpointerup=()=>{
       grip.onpointermove=null;
       if(card!==from)return;
       if(start===a&&stop===b){label.click();return}
       api.edit(c=>setRange(c,k,[start,stop===length?null:stop]),k==='sound')
      }
     };
     track.append(grip)
    }
   }
   r.append(label,track);zone.append(r);
  }
  if(!items.some(([k])=>k===selected))selected='';
  trim();
  if(focusKey)zone.querySelector('button[data-track-row="'+focusKey+'"]')?.focus({preventScroll:true});
  zone.scrollTop=scroll;
 }
 function markTrack(){
  id('lanes').querySelectorAll('button[data-track-key]').forEach(label=>label.setAttribute('aria-pressed',String(label.dataset.trackKey===selected)))
 }
 function trim(){
  const zone=id('trimRow');zone.replaceChildren();zone.hidden=!selected;if(!selected)return;
  const key=selected,[a,b]=rangeFor(card,key),end=span(card);
  const currentTitle=rows(card,index,visuals,audio).find(([k])=>k===key)?.[1]||key;
  zone.append(node('strong',currentTitle));
  function atPlayhead(edge){
   const project=api.project(),time=api.local(),notice=id('trackNotice');
   const anchors=snapTiming?timingAnchors(card,project.captions,timing(project)[index]):[];
   const window=edgeAt(card,key,edge,time,anchors);
   if(!window){notice.textContent=edge==='in'?'Move the playhead before the current end.':'Move the playhead after the current start.';return}
   const at=edge==='in'?window[0]:window[1]??end;
   if(window[0]!==a||(window[1]??end)!==b)api.edit(c=>setRange(c,key,window),key==='sound');
   notice.textContent=currentTitle+(edge==='in'?' appears at ':' goes away at ')+(at/1000).toFixed(2)+' s'+(Math.abs(at-time)>=1?' (snapped).':'.');
  }
  const snapLabel=node('label'),snap=node('input');
  snap.type='checkbox';snap.checked=snapTiming;snap.onchange=()=>{snapTiming=snap.checked};
  snapLabel.append(snap,' Snap to spoken lines and scene edges');
  zone.append(button('Show here',()=>atPlayhead('in')),button('Hide here',()=>atPlayhead('out')),snapLabel);
  if(key==='host'||key==='guest')zone.append(button('Preset actions',()=>openActorActions(key)));
  const numbers=node('details');numbers.className='timingNumbers';numbers.append(node('summary','Enter times'));
  function field(name,value){
   const l=node('label',name+' '),n=node('input');n.type='number';n.step='0.001';n.min='0';n.max=String(end/1000);n.value=String(value/1000);n.setAttribute('aria-label',name);
   l.append(n);numbers.append(l);return n;
  }
  const start=field('In (s)',a),stop=field('Out (s)',b);
  numbers.append(button('Apply times',()=>{
   const x=Math.round(start.valueAsNumber*1000),y=Math.round(stop.valueAsNumber*1000);
   if(!(x>=0&&x<y&&y<=end&&x<=Math.max(0,end-34))){id('trackNotice').textContent='Choose a start before the end within this scene.';return}
   api.edit(c=>setRange(c,key,[x,y===end?null:y]),key==='sound');
  }));
  zone.append(numbers,button('Reset',()=>api.edit(c=>setRange(c,key),key==='sound')),button('Done',()=>{selected='';markTrack();trim()}));
 }
 id('openSceneTiming').onclick=()=>{
  if(!card)return;
  if(id('trackBody').hidden)id('toggleTracks').click();
  id('sceneRail').scrollIntoView({block:'nearest'});id('toggleTracks').focus()
 };
 id('toggleTracks').onclick=()=>{const n=id('trackBody');n.hidden=!n.hidden;id('toggleTracks').setAttribute('aria-expanded',String(!n.hidden));if(!n.hidden)lanes()};
 function syncStage(c,i,t,refresh=false){
  if(!c)return;
  if(c!==card||index!==i||refresh){
   if(index!==i||c.id!==card?.id){selected='';if(acting.startsWith('prop'))acting='host'}
   index=i;card=c;cues.refresh();id('sceneNo').textContent='Scene '+(i+1)+' · '+(span(c)/1000).toFixed(2)+' s';
   id('trackNotice').textContent='';id('applied').textContent='';
   if(!id('paneStage').hidden){
    const tab=id('paneStage'),offset=tab.parentElement.scrollTop;
    const fields=()=>Array.from(tab.querySelectorAll('button,input,select,summary'));
    const target=fields().indexOf(document.activeElement);
    stageTools();
    if(target>=0)fields()[target]?.focus({preventScroll:true});
    tab.parentElement.scrollTop=offset;
   }
   if(!id('trackBody').hidden)lanes();
   if(!id('paneAssets').hidden){
    if(shownProject!==api.project()||shownStyle!==characterStyle(api.project().characterStyle).id)assets();
    else sceneAssets();
   }
  }
  id('lanes').style.setProperty('--pos',Math.min(100,Math.max(0,t/span(c)*100))+'%');
 }
 return {syncStage,addMediaProp}
}
export {review} from './review.js';
export {splitMarks} from './marks.js';
export {speechPanel} from './speechPanel.js';
export {dialogue,transcript,labelCaptions} from './dialogue.js';
export {cutEditor,releaseCuts} from './cuts.js';
