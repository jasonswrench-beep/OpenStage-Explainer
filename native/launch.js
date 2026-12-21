const splash=document.getElementById("boot");
try {
  if(!window.__TAURI__?.core?.invoke) throw Error("Open the Windows preview from the application.");
  const classroom=new Image();
  classroom.src=new URL("./campus.jpg",import.meta.url).href;
  await classroom.decode();
  window.openStageCampus=classroom;
  await import("./studio.js");
  splash.remove();
} catch(error) {
  console.error(error);
  splash.textContent="Could not open OpenStage. "+(error?.message??error);
}
