// Only used when OpenStage Author opens this window for one video on a slide.
// Opened on its own, job is null and nothing in the editor changes.
const native=(command,args)=>window.__TAURI__.core.invoke(command,args);
export const job=await native("author_job");

// Author draws the caption track itself, so printing captions into the picture would show them twice.
export const burnCaptions=wanted=>!job&&wanted;

export function stageAspect({width,height}){
  const ratio=width/height;
  return ratio>1.2?"wide":ratio<.83?"tall":"square";
}

/** Give every scene a lasting identifier. Author uses them to keep questions with their scene when times change. */
export function identifyScenes(cards,make=()=>crypto.randomUUID().replaceAll("-","")){
  const used=new Set();
  let added=0;
  for(const card of cards){
    if(typeof card.id!=="string"||!card.id||card.id.length>64||used.has(card.id)){card.id=make();added++}
    used.add(card.id);
  }
  return added;
}

export const sceneMap=(cards,times)=>cards.map((card,i)=>({
  id:card.id,start:Math.round(times[i]),title:(card.chapter||card.heading||card.text||"Scene "+(i+1)).slice(0,120)
}));

/** The words and movie go over together. Rust adds the editable lesson and puts the finished set in place at once. */
export async function giveToAuthor(movie,info){
  const text=new TextEncoder().encode(JSON.stringify(info));
  const body=new Uint8Array(4+text.length);
  new DataView(body.buffer).setUint32(0,movie,true);
  body.set(text,4);
  await native("return_to_author",body);
}

export const description=()=>document.getElementById("authorDescription").value.trim();

// The lesson is saved and Author has its copy, so there is nothing left for the close guard to ask about.
export const leave=()=>window.__TAURI__.window.getCurrentWindow().destroy();

/** Change the words on the page to say what will happen, and hide choices that only make sense for files on disk. */
export function dressForAuthor(){
  const el=id=>document.getElementById(id);
  document.documentElement.classList.add("forAuthor");
  document.title="OpenStage Explainer • Video for Author";
  el("save").textContent="Save to Author";
  el("save").title="Put this video, its captions and transcript on your slide";
  el("guideExport").textContent="Save to Author";
  document.querySelector('[data-do="save"]').textContent="Save to Author";
  el("exportHeading").textContent="Save to OpenStage Author";
  el("startExport").firstChild.textContent="Save to Author ";
  // Captions always go to Author as their own track, so there is no choice to make about the picture.
  for(const id of ["burn","exportBurn"])el(id).closest("label").hidden=true;
  for(const node of [document.querySelector(".teachingExtras"),el("exportMaterials"),el("packageHelp")])node.hidden=true;
  el("exportPreset").querySelector('[value="youtube"]').textContent="Landscape · Full HD";
  const label=document.createElement("label"),box=document.createElement("textarea"),hint=document.createElement("p");
  label.className="authorDescription";
  box.id="authorDescription";box.rows=2;box.maxLength=2000;box.value=job.description??"";
  box.setAttribute("aria-describedby","authorHint");
  label.append("Describe the video for people who cannot see it",box);
  hint.id="authorHint";
  hint.textContent="Author adds the captions and transcript too. You can write the description there later.";
  el("packageHelp").before(label,hint);
  const note=document.createElement("p");
  note.id="authorNote";note.setAttribute("role","note");
  note.textContent=job.edit?
    "Opening the lesson from your slide…":
    "This lesson is for your slide in OpenStage Author. When it is ready, choose Save to Author. Close this window to leave the slide as it is.";
  document.querySelector(".lessonIntro .eyebrow").replaceWith(note);
  // An edit is about one lesson. The library stays available from Explainer itself.
  if(job.edit)for(const node of [el("back"),document.querySelector('[data-do="back"]')])node.hidden=true;
}

export const leaving="Close without saving to Author? Your slide stays as it is. The lesson is kept in Explainer under Recent projects.";
