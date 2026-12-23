// Open the relocated, extracted packages in a fresh offline browser context.
// Read the long export with the actual distributed checker as a separate test.
const {chromium}=require("playwright");
const {pathToFileURL}=require("node:url");
const path=require("node:path"),fs=require("node:fs"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const [materials,extended]=process.argv.slice(2).map(Number);
assert.ok(Number.isInteger(materials)&&Number.isInteger(extended));
const url=(...parts)=>pathToFileURL(path.join(root,...parts)).href;
const run=async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless:true,args:["--mute-audio","--disable-background-networking"]});
  const results={errors:[],requests:[],playback:[]};
  try{
    for(const target of ["learner","collaborator","long"]){
      const context=await browser.newContext({viewport:{width:1280,height:800},offline:true,acceptDownloads:true});
      const page=await context.newPage();
      page.on("request",request=>{if(/^https?:/.test(request.url()))results.requests.push(request.url())});
      page.on("pageerror",error=>results.errors.push(error.message));
      if(target==="long"){
        await page.goto(url("tools/video-check/output/Check a video.html"));
        await page.waitForFunction(()=>document.querySelectorAll("#files .file").length===4);
        const dir=path.join(root,"qa","run-"+extended,"Explainer Data","Exports");
        const sources=fs.readdirSync(dir).map(name=>path.join(dir,name,"Lesson")).filter(file=>fs.existsSync(file+".mp4"));
        assert.equal(sources.length,1);
        await page.locator("#filePick").setInputFiles(["mp4","vtt","srt","txt"].map(ext=>sources[0]+"."+ext));
        await page.locator("#run").click();
        await page.locator("#report").waitFor({state:"visible",timeout:360000});
        const pending=page.waitForEvent("download");
        await page.locator("#report").click();
        const file=await pending;
        const data=results.checker=JSON.parse(fs.readFileSync(await file.path(),"utf8"));
        await file.delete();
        assert.equal(data.outcome,"checked",await page.locator("#result").innerText());
        assert.equal(data.movie.frames,23400);
        assert.equal(data.text.captions,194);
        assert.ok(data.text.sameTracks&&data.text.sameText);
        await context.close();
        continue;
      }
      await page.goto(url("qa","moved-"+materials,target,"lesson.html"));
      await page.waitForFunction(()=>document.querySelector("video")?.readyState>=1);
      await page.evaluate(async()=>{
        const video=document.querySelector("video");
        video.muted=true;
        await video.play();
      });
      await page.waitForFunction(()=>document.querySelector("video").currentTime>.25);
      const beginning=await page.evaluate(()=>{
        const video=document.querySelector("video");
        video.pause();
        const reached=video.currentTime;
        const jump=Array.from(document.querySelectorAll("button[data-time]")).find(b=>Number(b.dataset.time)>0);
        jump.click();
        return {played:reached,requested:Number(jump.dataset.time)/1000};
      });
      await page.waitForFunction(()=>{
        const video=document.querySelector("video");
        return !video.seeking&&video.readyState>=2&&video.textTracks[0]?.cues?.length>1;
      });
      const checked=await page.evaluate(()=>{
        const video=document.querySelector("video"),track=video.textTracks[0];
        const toggle=document.getElementById("closedCaptions");
        const before=track.mode;
        toggle.click();const during=track.mode;
        toggle.click();
        return {width:video.videoWidth,height:video.videoHeight,cues:track.cues.length,
          duration:video.duration,modes:[before,during,track.mode],reached:video.currentTime};
      });
      assert.equal(checked.width,1280);assert.equal(checked.height,720);
      assert.ok(Math.abs(checked.reached-beginning.requested)<.04);
      assert.deepEqual(checked.modes,["showing","hidden","showing"]);
      assert.match(await page.locator(".transcript").innerText(),/active listening/i);
      results.playback.push({target,...beginning,...checked});
      await context.close();
    }
    assert.deepEqual(results.errors,[]);assert.deepEqual(results.requests,[]);
    console.log("Relocated learners and collaborators",JSON.stringify(results.playback));
    console.log("Distributed checker",results.checker.outcome,results.checker.movie.frames,"frames");
  }finally{
    fs.writeFileSync(path.join(root,"review/offline-lessons.json"),JSON.stringify(results,null,2)+"\n");
    await browser.close();
  }
};
run().catch(error=>{console.error(error);process.exitCode=1});
