// Both the Windows picker and the standalone listening guide use this catalog.
// The editor never fetches a URL. Each optional download goes to the user's browser.
export function voiceLibrary({rows,installed,previewLine,sample,download,choose,add,refreshVoices}){
  const $=id=>document.getElementById(id),panel=$("voiceLibrary"),grid=$("vlGrid");
  const player=$("vlAudio"), filters=["vlSearch","vlAccentFilter","vlGender","vlStatusFilter"].map($);
  const offlineGuide=!choose, clips=new Map(), voices=rows.map(([id,name,lang,clip])=>({
    id,name,lang,clip,gender:id.slice(8,9)==="f"?"Female":"Male",accent:lang==="en-GB"?"UK":"US"
  }));
  let selected,epoch=0;
  const stop=()=>{epoch++;player.pause()};
  const close=()=>{stop();panel.close()};
  const message=(text,error=false)=>{
    $("vlMessage").textContent=text;
    $("vlMessage").classList.toggle("error",error);
  };
  const button=(text,cls,label,action)=>{
    const b=document.createElement("button");b.type="button";b.className=cls;b.textContent=text;
    b.setAttribute("aria-label",label);b.onclick=action;return b;
  };
  function mark(){
    for(const row of grid.children){
      const active=row.dataset.id===selected;
      if(!row.dataset.id)continue;
      row.classList.toggle("current",active);
      const b=row.querySelector(".vlSample");
      if(!b)continue;
      const playing=active&&!player.paused;
      b.textContent=playing?"Ⅱ":"▶";
      b.setAttribute("aria-pressed",String(playing));
      b.setAttribute("aria-label",(playing?"Pause ":"Listen to ")+row.dataset.name);
    }
  }
  async function listen(v,play=true){
    if(!v)return;
    const order=++epoch;
    const same=v.id===selected;
    if(play&&same&&!player.paused){player.pause();return;}
    player.pause();
    selected=v.id;
    $("vlCurrent").textContent=v.name;
    $("vlAccent").textContent=(v.lang==="en-GB"?"British":"American")+" English · "+v.gender;
    mark();
    try{
      if(!same||!player.getAttribute("src")){
        player.removeAttribute("src");player.load();
        if(!clips.has(v.id)){
          const bytes=await sample(v.id);
          if(epoch!==order)return;
          const url=typeof bytes==="string"?bytes:URL.createObjectURL(new Blob([bytes],{type:"audio/wav"}));
          clips.set(v.id,url);
        }
        if(order!==epoch)return;
        player.src=clips.get(v.id);
      }
      if(play&&epoch===order){if(player.ended)player.currentTime=0;await player.play();}
    }catch(error){
      if(epoch===order)message("Sample unavailable. Check the voice pack or choose another name.",true);
    }
  }
  for(const event of ["play","pause","ended"])player.addEventListener(event,mark);
  function render(){
    const [search,lang,gender,status]=filters.map(f=>f.value.trim().toLowerCase());
    const have=installed();
    const list=voices.filter(v=>(!search||v.name.toLowerCase().includes(search))&&
      (!lang||lang===v.lang.toLowerCase())&&(!gender||v.gender.toLowerCase().startsWith(gender))&&
      (!status||have.has(v.id)===(status==="ready")));
    list.sort((a,b)=>Number(have.has(b.id))-Number(have.has(a.id))||
      Number(b.id==="avatar:af_heart")-Number(a.id==="avatar:af_heart")||
      a.accent.localeCompare(b.accent)*-1||a.gender.localeCompare(b.gender)||a.name.localeCompare(b.name));
    $("vlCount").textContent=list.length+" of "+voices.length+" · "+have.size+(offlineGuide?" included":" installed");
    grid.replaceChildren();
    for(const v of list){
      const row=document.createElement("div");row.className="vlRow";row.dataset.id=v.id;row.dataset.name=v.name;row.setAttribute("role","listitem");
      const name=document.createElement("div"),strong=document.createElement("strong"),sub=document.createElement("small");
      name.className="vlName";strong.textContent=v.name;
      sub.textContent=v.accent+" · "+v.gender;
      name.append(strong);
      if(v.id==="avatar:af_heart"){
        const tag=document.createElement("span");tag.className="vlTag";tag.textContent="Default";name.append(tag);
      }
      name.append(sub);
      if(v.clip)row.append(button("▶","vlSample","Listen to "+v.name,()=>listen(v)));
      row.append(name);
      if(have.has(v.id)){
        if(offlineGuide){
          const text=document.createElement("span");text.className="vlIncluded";text.textContent="Included";row.append(text);
        }else{
          row.append(button("Use","vlAction use","Use "+v.name,()=>{choose(v.id);close()}));
        }
      }else if(offlineGuide){
        const link=document.createElement("a");link.className="vlAction";link.textContent="Download ↗";
        link.setAttribute("aria-label","Download "+v.name+" from Hugging Face");
        link.href=download(v.id);link.target="_blank";link.rel="noreferrer noopener";row.append(link);
      }else{
        row.append(button("Download ↗","vlAction","Download "+v.name+" from Hugging Face",async()=>{
          try{
            await download(v.id);
            message("After downloading "+v.name+", choose Add voice files and select "+v.id.slice(7)+".pt.");
          }catch{message("Could not open the download in your browser. Try again when online.",true)}
        }));
      }
      grid.append(row);
    }
    if(!list.length){
      const p=document.createElement("p");p.className="vlEmpty";p.textContent="No matches. Clear the filters to see every voice.";grid.append(p);
    }
    grid.scrollTop=0;mark();
  }
  filters.forEach(f=>f.addEventListener(f.type==="search"?"input":"change",render));
  $("vlReset").onclick=()=>{for(const f of filters)f.value="";render();filters[0].focus()};
  $("vlLine").textContent="“"+previewLine+"”";
  if(offlineGuide){
    $("closeVoices").remove();$("addVoices").remove();$("voiceFiles").remove();
    $("vlStatusFilter").options[1].text="Included";
    $("vlInstructions").textContent="The ten included voices work offline in the Windows preview. Download opens Hugging Face. In the editor, choose More voices, then Add voice files to import the downloaded .pt files.";
    render();void listen(voices.find(v=>v.id==="avatar:af_heart"),false);return;
  }
  const file=$("voiceFiles"),addButton=$("addVoices");
  addButton.onclick=()=>file.click();
  file.onchange=async()=>{
    const files=Array.from(file.files);file.value="";
    if(!files.length)return;
    if(files.length>28){message("Select up to 28 Kokoro files at a time.",true);return;}
    addButton.disabled=true;message("Checking voice files…");
    const names=[],errors=[],already=[],before=installed();
    try{
      for(const f of files){
        try{
          if(f.size<500000||f.size>540000)throw Error("Choose an original English Kokoro .pt file from More voices.");
          const id=await add(new Uint8Array(await f.arrayBuffer()));
          const v=voices.find(row=>row.id===id);
          if(!v)throw Error("Unrecognized voice.");
          (before.has(id)?already:names).push(v.name);before.add(id);
        }catch(error){errors.push(String(error?.message??error))}
      }
      if(names.length){
        await refreshVoices();
        filters.forEach(f=>f.value="");filters[0].value=names.length===1?names[0]:"";render();
      }
      const result=[];
      if(names.length)result.push("Added "+names.join(", ")+". Choose Use to select a voice.");
      if(already.length)result.push("Already installed — "+already.join(", ")+".");
      if(errors.length)result.push(errors.length+" skipped. "+errors[0]);
      message(result.join(" "),!!errors.length);
    }catch{message("Reopen the editor to refresh your voice list.",true)}
    finally{addButton.disabled=false}
  };
  $("closeVoices").onclick=close;
  panel.oncancel=stop;
  panel.onclose=()=>{if(!panel.open)stop()};
  return id=>{
    message("");filters.forEach(f=>f.value="");render();panel.showModal();
    const next=voices.find(v=>v.id===id&&v.clip)??voices.find(v=>v.clip);
    if(next)void listen(next,false);
    else{$("vlAudio").parentElement.hidden=true}
    filters[0].focus();
  };
}

export async function setupVoiceLibrary({invoke,previewLine,stopVoiceSample,refreshVoices}){
  const main=document.getElementById("reader");
  const installed=()=>new Set(Array.from(main.options,o=>o.value).filter(v=>v.startsWith("avatar:")));
  if(!installed().size)return;
  const rows=await invoke("kokoro_catalog");
  if(!rows.length)return;
  const show=voiceLibrary({rows,installed,previewLine,
    sample:voiceId=>invoke("narrate",{voiceId,text:previewLine,preview:true,pace:1}),
    download:voiceId=>invoke("download_kokoro_voice",{voiceId}),
    choose:id=>{main.value=id;main.dispatchEvent(new Event("change",{bubbles:true}))},
    add:bytes=>invoke("add_kokoro_voice",bytes),refreshVoices
  });
  const button=document.getElementById("moreVoices");
  button.hidden=false;button.onclick=()=>{stopVoiceSample();show(main.value)};
}
