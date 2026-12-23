// Recovery metadata comes from the native reader. Never use save titles or
// filenames as markup, and never derive a version identifier from its date.
const dateFormat = new Intl.DateTimeFormat(undefined, {
  month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit",second:"2-digit"
});
function savedAt(when){
  const date=new Date(Number(when)/1000);
  return Number.isFinite(date.valueOf())?dateFormat.format(date):"Unknown save time";
}
const sceneCount=n=>n+" scene"+(n===1?"":"s");

export function recentDetails(row){
  if(row.unreadable)return "No readable saves · "+savedAt(row.when);
  if(row.recovered)return "Latest save unreadable · Review versions";
  return [row.draft?"Script draft":sceneCount(row.scenes),savedAt(row.when)].join(" · ");
}

export function changedScenes(change){
  if(!change)return "";
  if(change.scene){
    const field=change.fields.join(" and ");
    return "Scene "+change.scene+(field?" "+field:"")+" changed";
  }
  if(change.count)return sceneCount(change.count)+" changed";
  return "Scene count changed from "+change.from+" to "+change.to;
}

export function recoveryRows(versions){
  const latest=versions.find(v=>v.state==="ready"&&!v.missing.length);
  return versions.map(v=>{
    const ready=v.state==="ready"&&!v.missing.length;
    const scriptOnly=v.state==="draft"||(v.state==="missing"&&v.hasScript);
    const title=v.state==="unreadable"?"Unreadable save":v.title||"Untitled lesson";
    const label=ready?(v===latest?"Latest complete":"Complete"):
      v.state==="draft"?"Script draft":v.state==="missing"?"Incomplete":"Unavailable";
    const action=ready?"Open as a copy":scriptOnly?"Recover script only":"";
    const detail=[v.revision?"Save "+v.revision:"",savedAt(v.when),ready?sceneCount(v.scenes):""].filter(Boolean).join(" · ");
    let note=ready?changedScenes(v.change):"";
    if(v.state==="unreadable")note="This save could not be verified. Try a different version.";
    if(v.missing.length)note="Unavailable — "+v.missing.join(", ")+".";
    if(scriptOnly)note+=(note?" ":"")+"Only the saved script will be copied. Preview it to make new scenes.";
    return {title,label,detail,note,action,scriptOnly,latest:v===latest,version:v.version,state:v.state};
  });
}

export function renderRecovery(list,versions,openCopy){
  const rows=recoveryRows(versions);
  list.replaceChildren();
  for(const item of rows){
    const row=document.createElement("li"),info=document.createElement("div");
    row.dataset.state=item.state;
    if(item.latest)row.classList.add("latestComplete");
    const add=(tag,content)=>{
      const element=document.createElement(tag);
      element.textContent=content;
      info.append(element);
    };
    add("span",item.label);
    add("strong",item.title);
    add("small",item.detail);
    if(item.note)add("p",item.note);
    row.append(info);
    if(item.action){
      const button=document.createElement("button");
      button.type="button";
      button.textContent=item.action;
      button.setAttribute("aria-label",[item.action,item.title,item.label,item.detail].join(", "));
      button.onclick=()=>openCopy(item.version,item.scriptOnly);
      row.append(button);
    }
    list.append(row);
  }
  list.scrollTop=0;
  if(!rows.length)return "There are no saved versions for this lesson yet.";
  if(!rows.some(row=>row.action))return "No recoverable versions. Use Open a project to load an editable .osexplain backup.";
  if(rows[0].state==="unreadable")return "The newest save could not be read. Choose an earlier version.";
  return "";
}
