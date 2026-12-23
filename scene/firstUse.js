// Navigation is shared by the standalone editor and the packaged WebView.
const byId=id=>document.getElementById(id);
const openDialog=()=>document.querySelector('dialog[open]');
function focus(node){
  if(!node||node.disabled||!node.getClientRects().length)return false;
  node.focus({preventScroll:true});
  node.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
  return document.activeElement===node;
}

export function focusScript(){
  const ready=()=>{
    if(byId('home').hidden||openDialog())return;
    window.scrollTo({top:0,behavior:'instant'});
    byId('script').focus({preventScroll:true});
  };
  const boot=byId('boot');
  if(!boot){ready();return}
  // Loading the large, offline HTML can take several seconds. Wait for its
  // real ready signal instead of attempting to focus a hidden control.
  const observer=new MutationObserver(()=>{
    if(!boot.isConnected){observer.disconnect();ready()}
  });
  observer.observe(boot.parentNode,{childList:true});
}

export function focusControl(id){
  if(id==='exportResult'){
    const success=!byId('resultLine').hidden;
    if(success&&(focus(byId('open'))||focus(byId('folder'))||
        focus(byId('browserFiles')?.querySelector('button,a[href]'))))return;
    focus(byId('save'));return;
  }
  if(id==='current'){
    if(focus(byId('steps').querySelector('[aria-current=true]')))return;
    id='play';
  }
  if(id==='play'){
    window.scrollTo({top:0,behavior:'instant'});
  }
  focus(byId(id));
}

export function labelScene(button,part,i,total,text){
  const description='Scene '+(i+1)+' of '+total;
  button.setAttribute('aria-label',description+'. '+button.firstElementChild.textContent+'. '+text);
  part.setAttribute('aria-label',description+'. '+text);
  button.tabIndex=part.tabIndex=-1;
}

export function markCurrent(steps,parts,index,previous){
  for(const group of [steps,parts]){
    if(group[previous]){
      group[previous].tabIndex=-1;
      group[previous].setAttribute('aria-current','false');
    }
    if(group[index]){
      group[index].tabIndex=0;
      group[index].setAttribute('aria-current','true');
    }
  }
}

// A gallery contributes one Tab stop even when all 52 rooms are visible.
// Focus is only a preview of the choice. Enter or Space selects the item.
export function wireChoices(group,back,grid=false){
  const visible=()=>Array.from(group.children).filter(button=>!button.hidden);
  const sync=preferred=>{
    const items=visible();
    const active=items.includes(preferred)?preferred:
      items.find(item=>item.getAttribute('aria-pressed')==='true')||items[0];
    for(const item of group.children)item.tabIndex=item===active?0:-1;
  };
  group.addEventListener('focusin',event=>sync(event.target));
  group.addEventListener('keydown',event=>{
    if(event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
    const items=visible(),index=items.indexOf(event.target);
    if(index<0)return;
    const rowSize=grid?items.filter(item=>item.offsetTop===items[0].offsetTop).length:1;
    const target={ArrowUp:index-rowSize,ArrowDown:index+rowSize,ArrowLeft:index-1,
      ArrowRight:index+1,Home:0,End:items.length-1}[event.key];
    if(typeof target!=='number')return;
    event.preventDefault();
    if(target<0)focus(back);
    else focus(items[Math.min(items.length-1,target)]);
  });
  return sync;
}

export function installNavigation(busy){
  const help=byId('keyboardHelp'),showHelp=byId('showKeyboard');
  const reader=byId('script'),edit=byId('edit'),home=byId('home');
  const steps=byId('steps'),timeline=byId('timeline'),play=byId('play');
  const action=id=>{
    const control=byId(id);
    if(!control||control.disabled||control.closest('[inert]')||!control.getClientRects().length)return;
    control.click();
  };
  showHelp.onclick=()=>{if(!openDialog())help.showModal()};
  byId('closeKeyboard').onclick=()=>help.close();
  byId('quickBackground').onclick=()=>byId('openBackgrounds').click();
  byId('backgroundDialog').addEventListener('close',()=>{
    if(document.activeElement===document.body)focusControl('current');
  });
  byId('dialog').addEventListener('close',()=>{
    if(document.activeElement===document.body)focusControl('current');
  });
  // Closing a disclosure hides its menu buttons. Give focus back to the
  // summary unless the action moved it into another control or a dialog.
  const tools=byId('editMenus');
  tools.addEventListener('focusout',event=>{
    const menu=event.target.closest('details');
    if(menu&&!menu.contains(event.relatedTarget)&&event.relatedTarget)menu.open=false;
  });
  for(const menu of tools.querySelectorAll('details')){
    menu.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
      const list=Array.from(menu.querySelectorAll('button:not(:disabled):not([hidden])'));
      if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
      const dir=e.key==='ArrowUp'?-1:1;
      e.preventDefault();menu.open=true;
      const eligible=list.filter(b=>b.getClientRects().length);
      const i=eligible.indexOf(e.target);
      focus(eligible[i<0?(dir===1?0:eligible.length-1):(i+dir+eligible.length)%eligible.length]);
    });
  }
  const shortcuts={showKeyboard:'Control+/ Meta+/',make:'Control+Enter Meta+Enter',
    readingApply:'Control+Enter Meta+Enter',apply:'Control+Enter Meta+Enter',applyBackground:'Control+Enter Meta+Enter',
    copy:'Control+s Meta+s',save:'Control+Enter Meta+Enter',startExport:'Control+Enter Meta+Enter'};
  for(const [id,keys] of Object.entries(shortcuts))byId(id).setAttribute('aria-keyshortcuts',keys);
  play.setAttribute('aria-describedby','sceneKeys');
  const locate=(group,key)=>{
    const list=Array.from(group.children);
    const pos=list.findIndex(button=>button.getAttribute('aria-current')==='true');
    const offset=key==='ArrowUp'||key==='ArrowLeft'?-1:1;
    const index=key==='Home'?0:key==='End'?list.length-1:Math.max(0,Math.min(list.length-1,pos+offset));
    if(!list[index])return;
    if(group===steps){
      edit.classList.remove('bigStage');
      if(byId('paneScenes').hidden||!byId('paneScenes').getClientRects().length)byId('showScenes').click();
    }
    list[index].click();
    focus(list[index]);
  };
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.isComposing||event.altKey||event.shiftKey)return;
    const target=event.target,key=event.key;
    const mod=event.ctrlKey||event.metaKey;
    const modal=openDialog();
    if(mod&&key==='/'&&!modal&&!busy()){
      event.preventDefault();if(!event.repeat)showHelp.click();return;
    }
    if(busy())return;
    if(mod&&key==='Enter'){
      let id;
      if(modal){
        if(modal.id==='dialog'&&(target===byId('words')||target===byId('heading')))id='apply';
        if(modal.id==='exportOptions'&&target!==byId('exportCancel')&&!target.closest('#exportMaterials'))id='startExport';
        if(modal.id==='pronunciationDialog'&&target.matches('input,#readingApply'))id='readingApply';
        if(modal.id==='backgroundDialog'&&target.matches('#bgGallery button[aria-pressed=true],#bgItems button[aria-pressed=true]'))id='applyBackground';
      }else if(!home.hidden&&(target===reader||target===byId('lessonDraftTitle')||
        target===byId('make')||target===byId('startHostName')||target===byId('startGuestName')))id='make';
      else if(!edit.hidden&&!target.closest('textarea,select,[contenteditable],input:not(#name)'))id='save';
      if(id){event.preventDefault();if(!event.repeat)action(id)}
      return;
    }
    if(mod||modal||edit.hidden)return;
    const group=target.closest('#timeline,#steps');
    if(!group&&target!==play)return;
    if(!['ArrowRight','ArrowLeft','Home','End','ArrowUp','ArrowDown'].includes(key))return;
    if(target===play&&['ArrowUp','ArrowDown'].includes(key))return;
    event.preventDefault();locate(group||steps,key);
  });
}
