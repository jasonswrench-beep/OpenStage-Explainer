import {importBackground,imageFor,backgroundBytes,validateBackgrounds,maxBackgrounds} from './backgroundAssets.js';
import {geometry,defaults,eligible} from './blocking.js';
import {design} from './design.js';
import {wireChoices} from './firstUse.js';
import {propOriginals} from './media.js';

const el=id=>document.getElementById(id);
const framing=id=>({id,x:50,y:50,floor:63});
const mb=n=>(n/1e6).toFixed(1);
const locationNumber=i=>String(i+1).padStart(2,'0');
const searchText=s=>s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f'’]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const usesStage=(c,i)=>eligible(design(c,i));
function stageCard(card,i,background){
  const next={...card,background};
  if(!usesStage(card,i))next.layout='Definition';
  next.blocking??={...defaults(),showDesk:false,showArt:false};
  return next;
}

export function backgroundPanel(api){
  const popup=el('backgroundDialog'),chooser=el('backgroundFiles'),list=el('bgItems');
  const x=el('backgroundAnchorX'),y=el('backgroundAnchorY'),floor=el('backgroundFloor');
  const fullFrame=el('bgFull'),title=el('bgShowTitle');
  const view=el('bgFrame'),g=view.getContext('2d');
  const full=document.createElement('canvas'),context=full.getContext('2d');
  const notice=el('bgMessage'),apply=el('applyBackground'),all=el('bgAll');
  const gallery=el('bgGallery'),rooms=window.openStageLocations;
  const search=el('bgSearch'),group=el('bgSet'),noResults=el('bgNoResults');
  const syncGallery=wireChoices(gallery,search),syncList=wireChoices(list,el('bgProject'));
  const terms=rooms.map(room=>searchText(room.name+' '+(room.keywords||'')));
  const samples=new Map();
  let project,index,card,items,selected,busy=false,pending=0,controls=new Map();
  let originals=[],initial=[];
  function filterIncluded(){
    const words=searchText(search.value).split(' ').filter(Boolean);
    let count=0;
    for(const [i,button] of Array.from(gallery.children).entries()){
      button.hidden=!!group.value&&Number(group.value)!==rooms[i].set||!words.every(word=>/^\d+$/.test(word)?Number(word)===i+1:terms[i].includes(word));
      if(!button.hidden)count++;
    }
    gallery.hidden=!count;noResults.hidden=!!count;
    syncGallery();
    gallery.scrollTop=0;gallery.scrollLeft=0;
    el('bgUsage').textContent=!count?'No matching locations':
      (group.value||words.length?count+' of ':'')+rooms.length+' locations · 4096 × 1024 px';
  }
  function source(included){
    group.hidden=search.hidden=gallery.hidden=noResults.hidden=!included;list.hidden=included;
    el('bgIncluded').setAttribute('aria-pressed',String(included));
    el('bgProject').setAttribute('aria-pressed',String(!included));
    if(included)filterIncluded();
    else el('bgUsage').textContent=(items.length+originals.length)+' of '+maxBackgrounds+' images'+(originals.length?' including '+originals.length+' prop originals':'')+' · '+mb([...items,...originals].reduce((n,it)=>n+backgroundBytes(it.id),0))+' of 96 MB';
    el('bgProject').textContent='Project ('+items.length+')';
  }
  async function showRoom(room){
    if(busy)return;
    const focus=document.activeElement;
    busy=true;updateButtons();
    try{
      let item=items.find(b=>b.id===room.id)??samples.get(room.id);
      if(!item){
        const url=room.url;
        const data=url.slice(url.indexOf(',')+1);
        const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),s=>s.charCodeAt(0));
        item=await importBackground(new File([bytes],room.name+'.jpg',{type:'image/jpeg'}));
        if(item.id!==room.id)throw Error('This background is damaged.');
        samples.set(item.id,item);
      }
      message(room.name+' selected. Apply to keep this background.');
      select(item);
    }catch(e){message(e.message,true)}
    finally{
      busy=false;updateButtons();
      if(focus===search||gallery.contains(focus))focus.focus({preventScroll:true});
    }
  }
  function populate(){
    if(gallery.childElementCount)return;
    for(const [i,room] of rooms.entries()){
      const button=document.createElement('button'),picture=new Image();
      button.type='button';button.dataset.index=i;button.dataset.id=room.id;
      picture.alt='';picture.loading='lazy';picture.decoding='async';picture.src=room.thumb||room.url;
      const number=document.createElement('span');
      number.className='bgNumber';number.textContent=locationNumber(i);
      button.setAttribute('aria-label',locationNumber(i)+' '+room.name);
      button.append(picture,number,room.name);
      button.onclick=()=>showRoom(room);
      gallery.append(button);
    }
  }
  function message(text,error=false){
    notice.classList.toggle('problem',error);notice.textContent=text;
  }
  function dirty(){
    return JSON.stringify(items)!==JSON.stringify(initial);
  }
  function state(){
    const shot={id:selected.id,x:+x.value,y:+y.value,floor:+floor.value};
    if(fullFrame.checked){
      shot.fullFrame=true;
      if(title.checked)shot.title=true;
    }
    return shot;
  }
  function updateButtons(){
    apply.disabled=busy||!selected;
    apply.textContent=all.checked?'Apply to stage scenes':usesStage(card,index)?'Apply to scene':'Switch to presenter and apply';
    el('bgLibrarySave').disabled=busy||!dirty();
    el('bgCancel').disabled=busy;
    popup.querySelector('.bgLayout').inert=busy;
  }
  function display(){
    pending=0;
    const next=selected?stageCard(card,index,state()):card;
    const h=960*full.height/full.width;
    const box=geometry(h,next.blocking??defaults(),next.background);
    const scale=full.width/960;
    // Use the same paint path as the final lesson, including real cast and props.
    api.paint(context,next);
    const bounds=usesStage(next,index)&&next.blocking?box:{x:0,y:0,w:960,h};
    view.width=Math.round(bounds.w*scale);
    view.height=Math.round(bounds.h*scale);
    g.drawImage(full,bounds.x*scale,bounds.y*scale,bounds.w*scale,bounds.h*scale,0,0,view.width,view.height);
    if(selected){
      const ratio=selected.width/selected.height-box.w/box.h;
      el('bgAcross').hidden=ratio<.00001;
      el('bgVertical').hidden=ratio>-.00001;
    }
  }
  function refresh(){
    el('bgTitleOption').hidden=el('bgFullNote').hidden=!fullFrame.checked;
    for(const [key,input] of [['X',x],['Y',y],['Floor',floor]]){
      el('bgValue'+key).textContent=input.value+'%';
    }
    if(!pending)pending=requestAnimationFrame(display);
    updateButtons();
  }
  function select(entry){
    if(selected)controls.set(selected.id,state());
    selected=entry;
    for(const b of [...list.children,...gallery.children])b.setAttribute('aria-pressed',String(b.dataset.id===entry?.id));
    syncList();syncGallery();
    el('bgEmpty').hidden=!!entry;
    el('bgSettings').hidden=!entry;
    el('bgRestore').hidden=!card.background;
    el('bgScope').hidden=!usesStage(card,index)||project.cards.filter(usesStage).length<2;
    if(el('bgScope').hidden)all.checked=false;
    if(entry){
      const used=project.cards.filter(c=>c.background?.id===entry.id).length;
      const preset=rooms.find(r=>r.id===entry.id);
      const settings=controls.get(entry.id)??(card.background?.id===entry.id?card.background:
        project.cards.find(c=>c.background?.id===entry.id)?.background)??{...framing(entry.id),floor:preset?.floor??63,x:preset?.x??50};
      x.value=settings.x;y.value=settings.y;floor.value=settings.floor;
      el('bgName').value=entry.name;
      el('bgName').readOnly=!items.includes(entry);
      el('bgResolution').textContent=entry.width+' × '+entry.height+' px · '+mb(backgroundBytes(entry.id))+' MB · '+used+(used===1?' scene':' scenes');
      el('bgRemove').hidden=used>0||!items.includes(entry)||!!project.media?.some(m=>m.originalId===entry.id);
      if(!usesStage(card,index))message('Applying the background switches this scene to a presenter layout. Save the library alone to keep the layout.');
    }else{
      el('bgResolution').textContent='Current scene';
    }
    refresh();
  }
  function thumbnails(){
    list.replaceChildren();
    for(const item of items){
      const b=document.createElement('button'),cv=document.createElement('canvas');
      const title=document.createElement('span'),detail=document.createElement('small');
      b.type='button';b.dataset.id=item.id;b.title=title.textContent=item.name;
      detail.textContent=item.width+' × '+item.height+(item.id===card.background?.id?' · On stage':'');
      cv.width=420;cv.height=120;cv.setAttribute('aria-hidden','true');
      const c=cv.getContext('2d'),k=Math.max(cv.width/item.width,cv.height/item.height);
      const w=item.width*k,h=item.height*k;
      c.imageSmoothingQuality='high';
      c.drawImage(imageFor(item.id),(cv.width-w)/2,(cv.height-h)/2,w,h);
      b.append(cv,title,detail);
      b.onclick=()=>{message('');select(item)};
      list.append(b);
    }
    source(false);
  }
  function open(){
    if(!api.ready()||popup.open)return;
    api.pause();
    project=api.get();index=api.index();card=project.cards[index];
    originals=propOriginals(project);
    initial=(project.backgrounds??[]).filter(b=>!originals.includes(b));
    items=structuredClone(initial);controls.clear();selected=null;
    full.width=el('board').width;full.height=el('board').height;
    all.checked=false;
    fullFrame.checked=!!card.background?.fullFrame;
    title.checked=!!card.background?.title;
    el('bgScene').textContent='Scene '+(index+1)+' · '+(card.heading||card.text).slice(0,75);
    el('bgScopeText').textContent='Apply to all '+project.cards.filter(usesStage).length+' presenter and dialogue scenes';
    message('');
    group.value=search.value='';populate();thumbnails();source(items.length===0);
    select(items.find(item=>item.id===card.background?.id)??items[0]);
    popup.showModal();popup.scrollTop=0;
    el('bgBrowse').focus();
  }
  async function receive(files){
    if(busy||!files.length)return;
    busy=true;updateButtons();
    let chosen,added=0,duplicates=0;
    const problems=[];
    try{
      for(const [i,file] of files.entries()){
        if(items.length+originals.length>=maxBackgrounds){problems.push('The project holds '+maxBackgrounds+' backgrounds and PNG originals in total.');break}
        message('Reading '+(i+1)+' of '+files.length+'…');
        try{
          const item=await importBackground(file);
          if(originals.some(b=>b.id===item.id)){problems.push('This PNG is already in My media.');continue}
          const prior=items.find(it=>it.id===item.id);
          if(prior){duplicates++;chosen??=prior;continue}
          validateBackgrounds({...project,backgrounds:[...items,...originals,item]});
          items.push(item);added++;
          if(added===1)chosen=item;
        }catch(e){problems.push(file.name+' — '+e.message)}
      }
      thumbnails();
      select(chosen??selected);
      list.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:'nearest',inline:'nearest'});
      const parts=[];
      if(added)parts.push(added+' added. Apply or save the library to keep the originals in your project.');
      if(duplicates)parts.push(duplicates+' already in the library.');
      if(problems.length)parts.push(problems[0]+(problems.length>1?' (+'+(problems.length-1)+' more)':''));
      message(parts.join(' '),!!problems.length);
    }finally{
      busy=false;updateButtons();
      (list.querySelector('[tabindex="0"]')||el('bgBrowse')).focus();
    }
  }
  function commit(mode){
    if(busy||!api.ready()||api.get()!==project||api.index()!==index)return;
    try{
      let count=0;
      const cards=project.cards.map((c,i)=>{
        if(mode==='remove'&&i===index){const n={...c};delete n.background;return n}
        if(mode==='apply'&&(all.checked?usesStage(c,i):i===index)){
          count++;
          return stageCard(c,i,state());
        }
        return c;
      });
      const library=mode==='apply'&&!items.includes(selected)?[...items,selected]:items;
      const next={...project,cards,backgrounds:[...library,...originals]};
      if(!next.backgrounds.length)delete next.backgrounds;
      validateBackgrounds(next);
      api.commit(next,mode==='remove'?'Built-in set restored.':mode==='library'?'Project backgrounds updated.':
        selected.name+' applied to '+(count===1?'scene '+(index+1):count+' scenes')+'.');
      popup.close();
    }catch(e){message(e.message,true)}
  }
  el('openBackgrounds').onclick=el('assetBackgrounds').onclick=open;
  el('bgIncluded').onclick=()=>{source(true);message('Choose a location. Applying it saves the original with this project.')};
  group.onchange=filterIncluded;
  search.oninput=filterIncluded;
  el('bgClearSearch').onclick=()=>{group.value=search.value='';filterIncluded();search.focus()};
  search.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'&&search.value){
      e.preventDefault();search.value='';filterIncluded();
    }else if(e.key==='ArrowDown'||e.key==='Enter'){
      e.preventDefault();
      const first=gallery.querySelector('button:not([hidden])');
      if(e.key==='Enter')first?.click();
      else first?.focus();
    }
  };
  el('bgProject').onclick=()=>{source(false);message('');select(items.find(item=>item.id===selected?.id)??items[0])};
  el('bgBrowse').onclick=()=>chooser.click();
  chooser.onchange=()=>{const files=Array.from(chooser.files);chooser.value='';receive(files)};
  popup.ondragover=e=>{e.preventDefault();popup.classList.add('dragging')};
  popup.ondragleave=e=>{if(!popup.contains(e.relatedTarget))popup.classList.remove('dragging')};
  popup.ondrop=e=>{e.preventDefault();popup.classList.remove('dragging');receive(Array.from(e.dataTransfer.files))};
  for(const input of [x,y,floor,fullFrame,title])input.oninput=refresh;
  all.onchange=updateButtons;
  el('bgName').oninput=e=>{
    const name=e.target.value.trim();
    if(!name)return;
    selected.name=name;
    const button=list.children[items.indexOf(selected)];
    button.title=button.querySelector('span').textContent=name;
    updateButtons();
  };
  el('bgName').onblur=e=>{if(selected)e.target.value=selected.name};
  el('bgReset').onclick=()=>{
    const preset=rooms.find(r=>r.id===selected?.id);
    x.value=preset?.x??50;y.value=50;floor.value=preset?.floor??63;refresh();
  };
  el('bgRemove').onclick=()=>{
    items=items.filter(b=>b.id!==selected.id);
    thumbnails();select(items[0]);message('Save the library or apply a background to keep this removal.');
  };
  el('bgRestore').onclick=()=>commit('remove');
  el('bgLibrarySave').onclick=()=>commit('library');
  apply.onclick=()=>commit('apply');
  el('bgCancel').onclick=()=>popup.close();
  popup.oncancel=e=>{if(busy)e.preventDefault()};
  popup.onclose=()=>{cancelAnimationFrame(pending);pending=0;list.replaceChildren();popup.classList.remove('dragging')};
  window.addEventListener('castready',()=>{if(popup.open)refresh()});
}
