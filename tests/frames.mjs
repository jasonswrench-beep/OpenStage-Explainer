// Call in a local Chromium test page. The sink receives only new PNGs, one at a time.
export async function frames(sink) {
  const { sample } = await import("../dist/render.js");
  const scene=await (await fetch("../dist/scene.json")).json();
  const draw=sample(scene,scene.title);
  const c=document.createElement("canvas"); c.width=1920; c.height=1080;
  const ctx=c.getContext("2d"); const ids=[];
  let last="",index=0;
  for(let i=0;i<450;i++){
    draw(ctx,i*1000/30,true);
    const png=c.toDataURL("image/png");
    if(png!==last){last=png;index=i;await sink(index,png.split(",")[1]);}
    ids.push(index);
  }
  return ids;
}
