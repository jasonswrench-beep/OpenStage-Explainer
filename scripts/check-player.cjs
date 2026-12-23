const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const local=(...segments)=>path.join(root,...segments);
const url=name=>pathToFileURL(local(name)).href;
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",headless:true,args:["--mute-audio"]});
 try{
  const context=await browser.newContext({viewport:{width:1360,height:900}});
  const errors=[],requests=[];
  await context.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
  context.on("page",p=>p.on("pageerror",e=>errors.push(e.message)));
  const page=await context.newPage();
  await page.goto(url("qa/playback/lesson.html"));
  await page.waitForFunction(()=>document.querySelector("video")?.readyState>0);
  await page.evaluate(async()=>{
   const v=document.getElementById("lessonVideo");v.muted=true;
   await v.play();
  });
  // Decode time varies when another build is using the CPU. Check media time.
  await page.waitForFunction(()=>document.getElementById("lessonVideo").currentTime>=.3,null,{timeout:10000});
  const progress=await page.evaluate(()=>{
   const v=document.getElementById("lessonVideo");v.pause();
   const played=v.currentTime;
   const jumps=Array.from(document.querySelectorAll("button[data-time]"));
   const last=jumps.filter(b=>Number(b.dataset.time)>0).at(-1);
   if(!last)throw Error("Missing chapter");
   last.click();
   return {played,jumps:jumps.length,requested:Number(last.dataset.time)/1000};
  });
  await page.waitForFunction(()=>{
   const v=document.getElementById("lessonVideo");
   return !v.seeking&&v.readyState>=2&&v.textTracks[0]?.cues?.length>1;
  },null,{timeout:10000});
  const playback=await page.evaluate(progress=>{
   const v=document.getElementById("lessonVideo");
   return {...progress,duration:v.duration,width:v.videoWidth,height:v.videoHeight,
      cues:v.textTracks[0].cues.length,reached:v.currentTime};
  },progress);
  assert.ok(playback.played>.15&&playback.width===1920&&playback.height===1080&&playback.cues>1&&Math.abs(playback.reached-playback.requested)<.04,JSON.stringify(playback));
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  const result={playback,externalRequests:requests.length,errors};
  fs.writeFileSync(local("review/offline-playback.json"),JSON.stringify(result,null,2));
  console.log(result)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
