import {design} from "./design.js";
import {assetCredits,sceneNumbers,stillTime,validateCreditNotes} from "./materials.js";

export function installMaterials({get,project,current,preview,save}){
  const poster=get("includePoster"),stills=get("includeScenes"),credits=get("includeCredits");
  const choice=get("posterScene"),numbers=get("imageNumbers"),notes=get("creditNotes");
  const note=get("materialNote"),button=get("saveMaterials"),panel=get("exportMaterials");
  const selected=()=>stills.checked?sceneNumbers(numbers.value,project().cards.length):[];
  function update(){
    get("posterChoice").hidden=!poster.checked;
    get("imageChoice").hidden=!stills.checked;
    get("creditChoice").hidden=!credits.checked;
    let field=numbers;
    numbers.removeAttribute("aria-invalid");
    notes.removeAttribute("aria-invalid");
    try{
      const picks=selected(),parts=[];
      field=notes;
      if(credits.checked)validateCreditNotes(notes.value);
      if(poster.checked)parts.push("Poster from scene "+choice.value);
      if(picks.length)parts.push(picks.length+" scene image"+(picks.length===1?"":"s"));
      if(credits.checked)parts.push("Credits.txt");
      note.textContent=parts.length?parts.join(" · "):"Choose the files you want to share.";
      note.classList.remove("problem");
      button.disabled=!parts.length;
      return true;
    }catch(error){
      field.setAttribute("aria-invalid","true");
      note.classList.add("problem");note.textContent=error.message;button.disabled=true;
      return false;
    }
  }
  poster.onchange=choice.onchange=()=>{update();preview()};
  stills.onchange=credits.onchange=numbers.oninput=notes.oninput=update;
  button.onclick=save;
  return {
    reset(){
      panel.open=false;
      poster.checked=stills.checked=credits.checked=false;
      notes.value="";numbers.value="all";choice.replaceChildren();
      const fragment=document.createDocumentFragment();
      project().cards.forEach((card,i)=>fragment.append(
        new Option((i+1)+" · "+(card.heading||card.text).slice(0,60),String(i+1),false,i===current())));
      choice.append(fragment);update();
    },
    read(){
      if(!update()){panel.open=true;(numbers.hasAttribute("aria-invalid")?numbers:notes).focus();return null}
      const voices=new Map(Array.from(get("reader").options,o=>[o.value,o.text]));
      return {sceneImages:selected(),posterScene:poster.checked?Number(choice.value):undefined,
        credits:credits.checked?assetCredits(project(),notes.value,voices,design):undefined};
    },
    posterTime(times){
      if(!poster.checked)return;
      const i=Number(choice.value)-1;
      return stillTime(project().cards[i],times[i]);
    }
  };
}
