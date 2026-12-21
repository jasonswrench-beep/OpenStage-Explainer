import {people} from './design.js';
import {portrait} from './characterStudio.js';
import {isAnimated,equipment} from './animated.js';
import {isClassic} from './classicActor.js';
import {wireChoices} from './firstUse.js';

// New lessons may opt in to a cast. Empty choices keep the existing starter,
// template, saved look or collection. Projects use the usual scene fields.
export function chooseStartingCast(startDesign){
  const byId=id=>document.getElementById(id);
  const box=byId('initialCast'),dialog=byId('browseInitialCast'),grid=byId('initialCastTiles');
  const search=byId('initialCastSearch'),description=byId('initialCastCount');
  const syncButtons=wireChoices(grid,search,true);
  const names=people.filter(p=>isAnimated(p)||isClassic(p));
  const pretty=p=>p.replace(/^Classic /,'');
  names.sort((a,b)=>pretty(a).localeCompare(pretty(b),'en'));
  let editing,tiles;
  const visible=(role,mode)=>role==='host'?mode==='presenter'||mode==='conversation':mode==='conversation';
  function picture(name){
    const canvas=document.createElement('canvas');
    canvas.width=136;canvas.height=162;canvas.setAttribute('aria-hidden','true');
    portrait(canvas,name,{},.355);
    return canvas
  }
  function build(role){
    const suffix=role==='host'?'Host':'Guest';
    const slot=byId('initial'+suffix),pick=byId('start'+suffix),name=byId('start'+suffix+'Name');
    const browse=byId('choose'+suffix),thumb=byId('start'+suffix+'Preview');
    const group=document.createElement('optgroup');
    group.label='Animated cast';
    const originals=document.createElement('optgroup');
    originals.label='Original designs';
    for(const person of names)(isClassic(person)?originals:group).append(new Option(pretty(person),person));
    pick.append(group,originals);
    const refresh=()=>{
      const selected=pick.value;
      thumb.replaceChildren();
      if(selected)thumb.append(picture(selected));
      thumb.hidden=!selected;
      name.parentElement.hidden=!selected;
      if(!selected)name.value='';
    };
    const slotInfo={role,slot,pick,name,refresh};
    pick.onchange=refresh;
    browse.onclick=()=>{
      editing=slotInfo;
      if(!tiles)tiles=names.map(person=>{
        const b=document.createElement('button'),label=document.createElement('span');
        b.type='button';label.textContent=pretty(person);
        b.append(picture(person),label);
        b.onclick=()=>{
          editing.pick.value=person;
          editing.refresh();
          dialog.close()
        };
        grid.append(b);
        return {b,person}
      });
      byId('initialCastTitle').textContent='Choose '+(role==='host'?'a presenter':'a partner');
      search.value='';
      filter();dialog.showModal();grid.scrollTop=0;search.focus();
    };
    refresh();
    return slotInfo
  }
  const roles=[build('host'),build('guest')];
  function filter(){
    let count=0;
    const query=search.value.trim().toLowerCase().split(/\s+/);
    for(const {b,person} of tiles){
      b.hidden=!query.every(q=>person.toLowerCase().includes(q));
      b.setAttribute('aria-pressed',String(editing.pick.value===person));
      if(!b.hidden)count++
    }
    syncButtons();
    description.textContent=count===0?'No matches. Try a color or job.':count+' of '+tiles.length;
  }
  search.oninput=filter;
  search.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='Escape'&&search.value){
      e.preventDefault();search.value='';filter();
    }else if(e.key==='ArrowDown'||e.key==='Enter'){
      e.preventDefault();
      const matches=tiles.filter(({b})=>!b.hidden);
      if(e.key==='Enter'&&matches.length===1)matches[0].b.click();
      else matches[0]?.b.focus();
    }
  };
  byId('initialCastClose').onclick=()=>dialog.close();
  function sync(){
    box.hidden=!visible('host',startDesign.value);
    for(const item of roles)item.slot.hidden=!visible(item.role,startDesign.value);
  }
  function value(){
    const entries={};
    for(const {role,pick,name} of roles){
      if(!visible(role,startDesign.value)||!pick.value)continue;
      entries[role]={person:pick.value,name:name.value.trim()};
    }
    return entries;
  }
  function restore(entries){
    for(const item of roles){
      const requested=entries?.[item.role];
      item.pick.value=names.includes(requested?.person)?requested.person:'';
      item.name.value=typeof requested?.name==='string'?requested.name.slice(0,28):'';
      item.refresh();
    }
    sync();
  }
  function apply(cards){
    for(const [role,{person,name}]of Object.entries(value())){
      for(const card of cards){
        if(card.layout!=='Definition'&&card.layout!=='Workplace dialogue')continue;
        if(role==='guest'&&card.layout!=='Workplace dialogue')continue;
        card[role]=person;
        if(name)card[role+'Look']={name};
        else delete card[role+'Look'];
        delete card[role+'Rig'];
        if(equipment(person)==='forearm-crutches')card[role+'Gesture']=card[role+'Gesture']==='Nod'?'Nod':'At rest';
      }
    }
  }
  return {sync,apply,value,restore}
}
