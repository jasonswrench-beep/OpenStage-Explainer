// Exercise the packaged UI with keyboard input and an isolated local bridge.
// The native checks use real Kokoro and inspect files written by Rust.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,".."),dist=path.join(root,"dist"),review=path.join(root,"review");
const ids=Object.keys(require("../src-tauri/src/kokoro_voices.json"));
const starter=require("../src-tauri/src/kokoro_starter.json");
const catalog=ids.map(k=>["avatar:"+k,k[3].toUpperCase()+k.slice(4),k[0]==="a"?"en-US":"en-GB",true]);
const origin="https://openstage.test";
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||"C:/Program Files/Google/Chrome/Application/chrome.exe",
    args:["--mute-audio","--disable-background-networking"]});
  const report={fixture:true,sizes:[],accessibility:[],requests:[],errors:[]};
  try{
    const page=await browser.newPage({viewport:{width:1366,height:840}});
    const by=id=>page.locator("#"+id);
    page.on("pageerror",e=>report.errors.push(e.message.slice(0,160)));
    page.setDefaultTimeout(20000);
    await page.route("**/*",async route=>{
      const url=new URL(route.request().url());
      const file=path.resolve(dist,"."+decodeURIComponent(url.pathname));
      if(url.origin===origin&&file.startsWith(dist+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
        return route.fulfill({path:file});
      }
      if(url.pathname!=="/favicon.ico")report.requests.push(url.href);
      return route.abort();
    });
    const wav=fs.readFileSync(path.join(root,"fixtures/listen.wav")).toString("base64");
    await page.addInitScript(({catalog,starter,wav})=>{
      const selected=new Set(starter);
      const sys=["ms:one","Microsoft Local test voice","en-US"];
      const empty=location.search==="?system";
      window.voiceCalls=[];window.stills=[];window.projects=[];
      window.__TAURI__={window:{getCurrentWindow:()=>({onCloseRequested:()=>{}})},core:{invoke:async(command,args)=>{
        if(command==="voices")return [sys,...(empty?[]:catalog.filter(([id])=>selected.has(id.slice(7))).map(row=>row.slice(0,3)))];
        if(command==="recent")return [];
        if(command==="author_job")return null;
        if(command==="kokoro_catalog")return catalog;
        if(command==="narrate"){
          window.voiceCalls.push(args);
          await new Promise(resolve=>setTimeout(resolve,80));
          return Uint8Array.from(atob(wav),c=>c.charCodeAt(0)).buffer;
        }
        if(command==="download_kokoro_voice"){window.voiceLink=args.voiceId;return;}
        if(command==="add_kokoro_voice"){
          if(args.byteLength!==523420)throw Error("Bad sample");
          selected.add("af_nova");return "avatar:af_nova";
        }
        if(command==="save_project"){window.projects.push(structuredClone(args.data));return}
        if(command==="put_take")return "a".repeat(64);
        if(command==="begin_video")return 731;
        if(command==="video_still"){
          const view=new DataView(args.buffer,args.byteOffset,args.length);
          const bitmap=await createImageBitmap(new Blob([args.slice(8)],{type:"image/png"}));
          window.stills.push([view.getUint32(0,true),view.getUint32(4,true),bitmap.width,bitmap.height]);
          bitmap.close();return;
        }
        if(command==="finish_video"){
          window.published=JSON.parse(new TextDecoder().decode(args.slice(4)));
          return "Test folder";
        }
        if(command==="cancel_video"){window.canceled=args.id;return}
        throw Error("Unexpected bridge command "+command);
      }}};
    },{catalog,starter,wav});
    await page.goto(origin+"/stage.html");
    await by("boot").waitFor({state:"detached"});
    const press=key=>page.keyboard.press(key);
    const active=()=>page.evaluate(()=>document.activeElement.id||document.activeElement.name);
    const audit=async(name)=>{
      if(process.env.CHECK_SCREENSHOTS)await page.screenshot({path:path.join(review,name+".png")});
      const axePath=process.env.AXE_PATH;
      if(!axePath)return;
      if(!await page.evaluate(()=>Boolean(window.axe)))await page.evaluate(require(axePath).source);
      const errors=await page.evaluate(async()=>{
        const result=await window.axe.run(document,{runOnly:["wcag2a","wcag2aa","wcag21a","wcag21aa"]});
        return result.violations.map(v=>[v.id,v.nodes.length,v.nodes.slice(0,3).map(n=>n.target)]);
      });
      report.accessibility.push({name,errors});
    };
    const fits=async id=>{
      const bounds=await by(id).evaluate(el=>{
        const r=el.getBoundingClientRect();
        return {width:innerWidth,height:innerHeight,fits:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,
          overflow:el.scrollWidth-el.clientWidth};
      });
      report.sizes.push({id,...bounds});
      assert.ok(bounds.fits&&bounds.overflow<3,JSON.stringify({id,...bounds}));
    };
    assert.equal(await active(),"script");
    await by("script").fill(["SQL is a language.","Keep the original text.","Select an example.","Explain your reasoning.","Show a result.","Review your work.","Test the query.","Save your notes.","Check your answer."].join("\n"));
    await audit("lesson-start");
    await page.locator("#narration summary").click();
    await by("draftReadings").focus();await press("Enter");
    await by("pronunciationDialog").waitFor({state:"visible"});
    const term=page.locator('#readingList input[name="term"]').first(),say=page.locator('#readingList input[name="say"]').first();
    assert.equal(await active(),"term");
    await term.fill("SQL");await press("Control+Enter");
    assert.equal(await active(),"say");assert.equal(await say.getAttribute("aria-invalid"),"true");
    assert.match(await by("readingNote").innerText(),/both boxes/);
    await say.fill("sequel");await press("Tab");await press("Space");
    await page.waitForFunction(()=>window.voiceCalls.length===1);
    assert.equal((await page.evaluate(()=>window.voiceCalls[0])).text,"sequel");
    await by("readingAdd").click();assert.equal(await active(),"term");
    await page.locator("#readingList [data-remove]").last().click();
    assert.equal(await active(),"term");
    await audit("lesson-readings");
    for(const [width,height] of [[1366,800],[940,590],[660,470],[640,360],[390,670]]){
      await page.setViewportSize({width,height});await fits("pronunciationDialog");
    }
    await page.setViewportSize({width:1366,height:840});
    await by("readingApply").focus();await press("Enter");
    await by("pronunciationDialog").waitFor({state:"hidden"});
    assert.equal(await active(),"draftReadings");
    await by("saveNarrationDraft").click();
    await by("resumeNarrationDraft").waitFor({state:"visible"});
    await by("draftReadings").click();await say.fill("ess cue ell");await press("Control+Enter");
    await by("pronunciationDialog").waitFor({state:"hidden"});
    page.once("dialog",dialog=>dialog.accept());
    await by("resumeNarrationDraft").click();
    await page.waitForFunction(()=>document.getElementById("importNote").textContent.includes("Draft resumed"));
    await by("draftReadings").click();
    assert.equal(await say.inputValue(),"sequel");
    await press("Escape");await by("pronunciationDialog").waitFor({state:"hidden"});
    await by("script").focus();await press("Control+Enter");
    await by("jobMeter").waitFor({state:"visible"});
    await page.waitForFunction(()=>document.querySelector("#jobMeter").value>=1);
    assert.ok(await by("play").isVisible());
    await page.waitForFunction(()=>!document.querySelector("#save").disabled&&!document.querySelector("#edit").hidden);
    assert.equal(await active(),"play");
    const generated=await page.evaluate(()=>({first:window.voiceCalls[1].text,project:window.projects.at(-1)}));
    assert.equal(generated.first,"sequel is a language.");
    assert.equal(generated.project.cards[0].text,"SQL is a language.");
    assert.match(generated.project.captions[0].text,/SQL/);
    assert.equal(generated.project.cards.length,9);
    await audit("lesson-edit");
    for(const [width,height] of [[1600,920],[1366,768],[1200,690],[950,638],[820,565]]){
      await page.setViewportSize({width,height});
      const sizes=await page.evaluate(()=>{
        const box=id=>document.getElementById(id).getBoundingClientRect();
        return [box("side").bottom,box("tools").bottom,box("steps").height,document.getElementById("side").scrollWidth,
          document.getElementById("side").clientWidth];
      });
      report.sizes.push({id:"side",width,height,sizes});
      assert.ok(sizes[1]<=sizes[0]+1&&sizes[2]>=75&&sizes[3]<=sizes[4]+1,JSON.stringify({width,height,sizes}));
    }
    await page.setViewportSize({width:1366,height:840});
    await by("sceneNumber").fill("9");await press("Enter");
    assert.ok(await page.evaluate(()=>document.activeElement===document.querySelector("#steps").lastElementChild));
    await press("ArrowLeft");assert.equal(await by("sceneNumber").inputValue(),"8");
    await by("lessonReadings").click();await by("pronunciationDialog").waitFor({state:"visible"});
    assert.equal(await say.inputValue(),"sequel");
    await say.fill("ess cue ell");assert.match(await by("readingNote").innerText(),/one scene/i);
    await press("Escape");assert.equal(await active(),"lessonReadings");
    await by("save").focus();await press("Control+Enter");
    await by("exportOptions").waitFor({state:"visible"});
    await by("exportPreset").selectOption("classroom");
    await page.locator("#exportMaterials summary").click();
    for(const id of ["includePoster","includeScenes","includeCredits"])await by(id).check();
    await by("posterScene").selectOption("4");
    assert.match(await by("exportPreview").getAttribute("aria-label"),/scene 4/);
    await by("imageNumbers").fill("1, 10");
    assert.equal(await by("imageNumbers").getAttribute("aria-invalid"),"true");
    assert.ok(await by("saveMaterials").isDisabled());
    await by("imageNumbers").fill("1, 8-9");
    await by("creditNotes").fill("Class exercise.");await press("Control+Enter");
    assert.ok(await by("exportOptions").isVisible());
    await audit("lesson-materials");
    for(const [width,height] of [[1366,800],[940,590],[660,470],[640,360],[390,670]]){
      await page.setViewportSize({width,height});await fits("exportOptions");
    }
    await page.setViewportSize({width:1366,height:840});
    await by("saveMaterials").focus();await press("Enter");
    await page.waitForFunction(()=>document.querySelector("#resultLine").textContent.includes("Teaching files saved"));
    assert.equal(await active(),"folder");
    const result=await page.evaluate(()=>({images:window.stills,header:window.published,canceled:window.canceled}));
    assert.equal(result.header.materialsOnly,true);
    assert.equal(result.header.posterScene,4);
    assert.match(result.header.credits,/Class exercise/);
    assert.equal(result.canceled,undefined);
    assert.deepEqual(result.images,[0,1,8,9].map(n=>[731,n,1280,720]));
    assert.deepEqual(report.errors,[]);assert.deepEqual(report.requests,[]);
    assert.deepEqual(report.accessibility.flatMap(entry=>entry.errors),[]);
    console.log(JSON.stringify({checks:report.sizes.length,images:result.images.length,accessibility:report.accessibility}));
  }finally{
    fs.mkdirSync(review,{recursive:true});
    fs.writeFileSync(path.join(review,"lesson-tools.json"),JSON.stringify(report,null,2)+"\n");
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
