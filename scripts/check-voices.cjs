// Exercise the actual desktop page with an isolated bridge and a local sample.
// Rust and Python synthesis are tested separately by the hidden Windows trials.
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
  const report={fixture:true,sizes:[],requests:[],errors:[]};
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
      window.voiceCalls=[];
      window.__TAURI__={window:{getCurrentWindow:()=>({onCloseRequested:()=>{}})},core:{invoke:async(command,args)=>{
        if(command==="voices")return [sys,...(empty?[]:catalog.filter(([id])=>selected.has(id.slice(7))).map(row=>row.slice(0,3)))];
        if(command==="recent")return [];
        if(command==="author_job")return null;
        if(command==="kokoro_catalog")return catalog;
        if(command==="narrate"){
          window.voiceCalls.push(args);
          return Uint8Array.from(atob(wav),c=>c.charCodeAt(0)).buffer;
        }
        if(command==="download_kokoro_voice"){window.voiceLink=args.voiceId;return;}
        if(command==="add_kokoro_voice"){
          if(args.byteLength!==523420)throw Error("Bad sample");
          selected.add("af_nova");return "avatar:af_nova";
        }
        throw Error("Unexpected bridge command "+command);
      }}};
    },{catalog,starter,wav});
    await page.goto(origin+"/stage.html");
    await by("boot").waitFor({state:"detached"});
    await page.locator("#narration summary").click();
    await by("moreVoices").waitFor({state:"visible"});
    assert.equal(await by("reader").inputValue(),"avatar:af_heart");
    await by("hearVoice").click();
    await page.waitForFunction(()=>window.voiceCalls.length===1);
    const first=await page.evaluate(()=>window.voiceCalls[0]);
    assert.deepEqual(first,{voiceId:"avatar:af_heart",pace:1,preview:true,text:"Welcome to campus! Let's start at the library."});
    for(const [width,height] of [[1366,800],[980,680],[810,590],[640,490],[640,360]]){
      await page.setViewportSize({width,height});
      await by("moreVoices").focus();
      await by("moreVoices").press("Enter");
      await by("voiceLibrary").waitFor();
      assert.equal(await page.evaluate(()=>document.activeElement.id),"vlSearch");
      const values=await page.evaluate(()=>{
        const el=id=>document.getElementById(id),d=el("voiceLibrary"),g=el("vlGrid");
        return {
          rows:g.children.length,overflows:[d,g,...g.children,el("addVoices")].filter(e=>e.scrollWidth>e.clientWidth+1).length,
          visibleHeight:g.clientHeight,
          transcript:getComputedStyle(el("vlLine")).color
        };
      });
      report.sizes.push({width,height,...values});
      await page.screenshot({path:path.join(review,"voices-"+width+"x"+height+".png")});
      assert.equal(values.transcript,"rgb(255, 255, 255)");
      assert.equal(values.rows,28);assert.equal(values.overflows,0);assert(values.visibleHeight>=57);
      await page.keyboard.press("Escape");
      await by("voiceLibrary").waitFor({state:"hidden"});
      await page.screenshot({path:path.join(review,"narrator-"+width+"x"+height+".png")});
    }
    await page.setViewportSize({width:1200,height:800});
    await by("moreVoices").click();
    await by("vlStatusFilter").selectOption("extra");
    assert.equal(await page.locator("#vlGrid .vlRow").count(),18);
    await by("vlSearch").fill("Nova");
    await page.getByRole("button",{name:"Listen to Nova"}).click();
    await page.waitForFunction(()=>document.getElementById("vlAudio").currentTime>.005);
    await page.getByRole("button",{name:"Download Nova from Hugging Face"}).click();
    assert.equal(await page.evaluate(()=>window.voiceLink),"avatar:af_nova");
    await by("voiceFiles").setInputFiles([{name:"renamed.pt",mimeType:"application/octet-stream",buffer:Buffer.alloc(523420)},
                                           {name:"empty.pt",mimeType:"application/octet-stream",buffer:Buffer.alloc(1)}]);
    await page.waitForFunction(()=>document.getElementById("vlMessage").textContent.includes("skipped"));
    assert.match(await by("vlMessage").textContent(),/Added Nova/);
    assert.equal(await by("reader").inputValue(),"avatar:af_heart");
    await page.getByRole("button",{name:"Use Nova",exact:true}).click();
    assert.equal(await by("reader").inputValue(),"avatar:af_nova");
    assert(await by("vlAudio").evaluate(a=>a.paused));
    assert.equal(await page.locator('#sceneReader option[value="avatar:af_nova"]').count(),1);
    await page.goto(origin+"/stage.html?system");
    await by("boot").waitFor({state:"detached"});
    await page.waitForFunction(()=>document.getElementById("reader").value==="ms:one");
    assert(await by("moreVoices").evaluate(b=>b.hidden));
    assert.match(await by("voiceHint").textContent(),/Kokoro is unavailable/);
    assert.deepEqual(report.requests,[]);assert.deepEqual(report.errors,[]);
    console.log("Voice controls, appearance, keyboard, local samples, optional import and fallback passed.");
  }finally{
    fs.writeFileSync(path.join(review,"voice-layout.json"),JSON.stringify(report,null,2)+"\n");
    await browser.close();
  }
}
run().catch(e=>{console.error(e);process.exitCode=1});
