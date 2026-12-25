// Layout and keyboard checks on the staged desktop page. The bridge is a
// fixture, so no local installation, library, voice or external server is used.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dist=path.resolve(__dirname,'../dist'),review=path.resolve(__dirname,'../review');
const origin='https://openstage.test';
async function run(){
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking']});
  const report={fixture:true,errors:[],requests:[],sizes:[]};
  try{
    const page=await browser.newPage({viewport:{width:1265,height:728}});
    page.setDefaultTimeout(12000);
    page.on('pageerror',error=>report.errors.push(String(error)));
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      const file=path.resolve(dist,'.'+decodeURIComponent(url.pathname));
      if(url.origin===origin&&file.startsWith(dist+path.sep)&&fs.existsSync(file)&&fs.statSync(file).isFile()){
        return route.fulfill({path:file});
      }
      if(url.pathname!=='/favicon.ico')report.requests.push(url.href);
      return route.abort();
    });
    await page.addInitScript(()=>{
      const when='1797875593224925';
      const good={state:'ready',when,version:when,revision:5,title:'Presentation B',scenes:15,missing:[],change:{scene:10,fields:['background']}};
      const bad={state:'unreadable',when,version:when,missing:[]};
      const projects=[{...good,id:'a'.repeat(32)},{...good,id:'b'.repeat(32),title:'Presentation A',recovered:true}];
      window.pendingTest=null;
      window.__TAURI__={window:{getCurrentWindow:()=>({onCloseRequested:()=>{}})},core:{invoke:async(command,args)=>{
        if(command==='voices')return [['test','Local test voice','en-US']];
        if(command==='recent')return projects;
        if(command==='author_job')return null;
        if(command==='project_versions'){
          if(window.holdNext){
            window.holdNext=false;
            return new Promise(resolve=>{window.pendingTest=()=>resolve([{...good,title:'Late result'}])});
          }
          if(args.project===projects[1].id)return [bad,{...good,state:'missing',missing:['Scene 10 narration'],hasScript:true,title:'Presentation A'},good];
          return [good,{...good,revision:4,title:'Earlier lesson',change:{scene:10,fields:['words']}},
            {...good,revision:3,title:'A'.repeat(55),change:null},{...good,revision:2,title:'<img alt=x>',change:null},{...good,state:'draft',revision:1}];
        }
        throw Error('Unexpected desktop action '+command);
      }}};
    });
    await page.goto(origin+'/stage.html');
    await page.waitForFunction(()=>!document.getElementById('boot')||document.getElementById('boot').textContent.includes('Could not'));
    assert.equal(await page.locator('#boot').count(),0,await page.locator('#boot').allTextContents().then(a=>a.join()));
    const ver=page.locator('#recoveryVersions');
    const recent=page.getByRole('button',{name:'Recovery for Presentation B',exact:true});
    const summary=page.locator('.firstLesson summary');
    for(const [width,height] of [[1265,728],[1366,690],[1024,660],[820,600],[640,360],[440,600]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>window.scrollTo(0,0));
      const geometry=await page.evaluate(()=>{
        const rect=s=>document.querySelector(s).getBoundingClientRect();
        const ok=s=>rect(s).right<=innerWidth&&rect(s).left>=0&&rect(s).bottom<=innerHeight&&rect(s).top>=0;
        return {width:innerWidth,height:innerHeight,overflow:document.documentElement.scrollWidth-innerWidth,
          preview:ok('#make'),sample:ok('#try'),quickStart:ok('.firstLesson summary')};
      });
      report.sizes.push(geometry);
      assert.equal(geometry.overflow,0,'Home overflow at '+width);
      assert.ok(geometry.quickStart&&geometry.sample,'Sample or help below first screen at '+width);
      if(width>=1024)assert.ok(geometry.preview,'Preview below first screen at '+width);
      if(width===1265)await page.screenshot({path:path.join(review,'home-layout.png')});
      await summary.focus();await page.keyboard.press('Enter');
      assert.ok(await page.locator('#openChecker').isVisible());
      await page.keyboard.press('Enter');
      await recent.focus();await page.keyboard.press('Enter');
      await ver.locator('.latestComplete').waitFor();
      assert.equal(await ver.locator('button').count(),5);
      assert.equal(await ver.locator('img').count(),0);
      assert.match(await ver.innerText(),/Scene 10 background changed/);
      assert.equal(await page.locator('#recoveryDialog').evaluate(el=>el.scrollWidth-el.clientWidth),0);
      assert.equal(await ver.evaluate(el=>el.scrollWidth-el.clientWidth),0);
      if(width===1265||width===640)await page.screenshot({path:path.join(review,'recovery-'+width+'.png')});
      await page.keyboard.press('Tab');
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(()=>document.activeElement?.textContent),'Open as a copy');
      await page.keyboard.press('Escape');
      assert.ok(await recent.evaluate(el=>document.activeElement===el));
    }
    await page.setViewportSize({width:1265,height:728});
    await page.evaluate(()=>{window.holdNext=true});
    await recent.click();
    await page.waitForFunction(()=>typeof window.pendingTest==='function');
    await page.keyboard.press('Escape');
    await page.locator('.saveWarning button').first().click();
    await ver.locator('[data-state="unreadable"]').waitFor();
    await page.evaluate(()=>window.pendingTest());
    assert.equal(await ver.locator('[data-state="unreadable"] button').count(),0);
    assert.equal(await ver.locator('[data-state="missing"] button').innerText(),'Recover script only');
    assert.doesNotMatch(await ver.innerText(),/Late result/);
    await page.screenshot({path:path.join(review,'recovery-incomplete.png')});
    await page.keyboard.press('Escape');
    await page.locator('#try').click();
    await page.waitForFunction(()=>!document.getElementById('make').disabled);
    assert.match(await page.locator('#script').inputValue(),/deadline/);
    assert.deepEqual(report.errors,[]);
    assert.deepEqual(report.requests,[]);
    report.passed=true;
    console.log('Recovery controls, delayed replies and first-use layout passed at',report.sizes.length,'window sizes.');
  }finally{
    fs.writeFileSync(path.join(review,'recovery-layout.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
}
run().catch(error=>{console.error(error);process.exitCode=1});
