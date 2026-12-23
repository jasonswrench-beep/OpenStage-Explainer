import {pronunciationRules,changedReadings,ruleLimit,termLimit,readingLimit} from "./pronunciation.js";

export function installPronunciations({project,current,ready,pause,speak,save}){
  const get=id=>document.getElementById(id);
  const dialog=get("pronunciationDialog"),list=get("readingList"),notice=get("readingNote");
  const add=get("readingAdd"),cancel=get("readingCancel"),apply=get("readingApply"),reader=get("readingVoice");
  const player=new Audio();
  let job,request=0,url,editing=false;
  function stop(){
    request++;
    player.pause();
    if(url){URL.revokeObjectURL(url);url=undefined}
  }
  function readingError(error,row,focus=false){
    notice.classList.add("problem");
    notice.textContent=error.message??String(error);
    if(row&&error.field){
      const field=row.querySelector("[name="+error.field+"]");
      field.setAttribute("aria-invalid","true");
      field.setAttribute("aria-describedby","readingNote");
      if(focus)field.focus();
    }
  }
  function rows(focus=false){
    const entries=Array.from(list.children,row=>({
      row,term:row.querySelector("[name=term]").value,say:row.querySelector("[name=say]").value
    })).filter(item=>item.term.trim()||item.say.trim());
    try{return pronunciationRules(entries)}
    catch(error){readingError(error,entries[error.row]?.row,focus);return null}
  }
  function describe(){
    stop();
    notice.classList.remove("problem");
    for(const field of list.querySelectorAll("[aria-invalid]")){
      field.removeAttribute("aria-invalid");field.removeAttribute("aria-describedby");
    }
    add.disabled=list.childElementCount>=ruleLimit;
    for(const [i,row] of Array.from(list.children).entries()){
      for(const control of row.querySelectorAll("input,button")){
        control.setAttribute("aria-label",control.dataset.label+" "+(i+1));
      }
      row.querySelector("[data-listen]").disabled=!reader.value;
    }
    const next=rows();if(!next)return;
    const p=project(),n=editing?changedReadings(p.cards,p.pronunciations,next).length:0;
    notice.textContent=editing?(n===0?"No existing audio will change.":
      n===1?"One scene will be read again.":n+" scenes will be read again."):
      "These readings apply to this lesson when you choose Preview.";
  }
  async function listen(row,button){
    stop();
    const serial=request;
    try{
      const [rule]=pronunciationRules([{
        term:row.querySelector("[name=term]").value,say:row.querySelector("[name=say]").value
      }]);
      button.disabled=true;
      notice.textContent="Preparing the reading…";
      const wav=await speak(rule.say,reader.value);
      if(serial!==request||!dialog.open)return;
      url=URL.createObjectURL(new Blob([wav],{type:"audio/wav"}));
      player.src=url;
      await player.play();
      if(serial===request)notice.textContent="Reading “"+rule.say+"”.";
    }catch(e){
      if(serial===request)readingError(e,row,true);
    }finally{button.disabled=!reader.value}
  }
  function append(rule={}){
    const row=get("readingRow").content.firstElementChild.cloneNode(true);
    const term=row.querySelector("[name=term]"),say=row.querySelector("[name=say]");
    term.maxLength=termLimit;say.maxLength=readingLimit;
    term.value=rule.term??"";say.value=rule.say??"";
    const play=row.querySelector("[data-listen]");
    play.onclick=()=>listen(row,play);
    row.querySelector("[data-remove]").onclick=()=>{
      const nearby=row.nextElementSibling??row.previousElementSibling;
      row.remove();describe();(nearby?.querySelector("input")??add).focus();
    };
    list.append(row);
    return term;
  }
  async function open(fromLesson){
    await ready;
    if(dialog.open||document.querySelector("dialog[open]"))return;
    pause();editing=fromLesson;list.replaceChildren();reader.replaceChildren();
    const p=project(),active=fromLesson?p.cards[current()]?.voiceId:undefined;
    for(const option of get("reader").options){
      if(option.value&&!option.disabled&&option.value!=="silent"){
        reader.add(new Option(option.text,option.value,false,option.value===(active||get("reader").value)));
      }
    }
    reader.parentElement.hidden=!reader.options.length;
    for(const rule of p.pronunciations??[])append(rule);
    if(!list.childElementCount)append();
    describe();
    dialog.showModal();
    list.querySelector("input").focus();
  }
  get("draftReadings").onclick=()=>open(false);
  get("lessonReadings").onclick=()=>open(true);
  add.onclick=()=>{const field=append();describe();field.focus()};
  list.oninput=describe;
  reader.onchange=describe;
  cancel.onclick=()=>job?job.abort():dialog.close();
  dialog.oncancel=event=>{if(job){event.preventDefault();job.abort()}};
  dialog.onclose=()=>{if(!dialog.open){stop();list.replaceChildren()}};
  apply.onclick=async()=>{
    if(job)return;
    stop();
    const rules=rows(true);if(!rules)return;
    job=new AbortController();
    const controls=get("readingFields");
    try{
      controls.disabled=apply.disabled=true;
      cancel.textContent="Stop";
      await save(rules,editing,job.signal,(i,n,total)=>{
        notice.textContent="Reading scene "+(i+1)+" · "+(n+1)+" of "+total+".";
      });
      dialog.close();
    }catch(error){
      if(job.signal.aborted)notice.textContent="Stopped. Your previous readings are unchanged.";
      else readingError(error);
    }finally{
      job=undefined;
      controls.disabled=apply.disabled=false;cancel.textContent="Cancel";
    }
  };
}
