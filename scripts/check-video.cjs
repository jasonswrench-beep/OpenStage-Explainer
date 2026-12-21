// Exercise the distributed page through real file selections. It must work offline.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url'),{createHash}=require('node:crypto');
const local=f=>path.resolve(__dirname,'..',f),read=p=>JSON.parse(fs.readFileSync(p)),qa=n=>local('review/'+n);
const extracted=process.env.WINDOWS_KIT||'',prefix=extracted?'extracted-':'';
const page=path.join(extracted||local('tools/video-check/output'),'Check a video.html');
const info={sha256:createHash('sha256').update(fs.readFileSync(page)).digest('hex'),cases:[],errors:[],requests:[],widths:[]};
assert.ok(fs.readFileSync(page).equals(fs.readFileSync(local('tools/video-check/output/Check a video.html'))));
const offset=Number(process.argv[2]||340);
assert.ok(Number.isSafeInteger(offset));
const windows=n=>{
 const folder=local('qa/run-'+(n+offset)+'/Explainer Data/Exports');
 const candidates=fs.readdirSync(folder).map(s=>path.join(folder,s,'Lesson')).filter(f=>fs.existsSync(f+'.mp4'));
 assert.equal(candidates.length,1);return candidates[0]
};
const textFile=(name,body)=>({name,mimeType:'text/plain',buffer:Buffer.from(body)});
const all=name=>['mp4','vtt','srt','txt'].map(ext=>name+'.'+ext);
const olive=qa('practice/Olive/Revised-lesson'),first=qa('practice/Olive/First-draft');
const quick=windows(682);
const native=windows(683);
const test=(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--mute-audio','--disable-background-networking']});
 const ctx=await b.newContext({offline:true,acceptDownloads:true,viewport:{width:1366,height:850}});
 const p=await ctx.newPage(),$=id=>p.locator('#'+id);
 p.on('pageerror',e=>info.errors.push(e.message.slice(0,160)));
 p.on('request',r=>{if(/^https?:/i.test(r.url()))info.requests.push(r.url())});
 p.setDefaultTimeout(45000);
 const snap=name=>p.screenshot({fullPage:true,path:qa(prefix+'check-'+name+'.png')});
 const select=async files=>{await $('filePick').setInputFiles(files)};
 const clear=async()=>{if(await $('clear').isEnabled())await $('clear').click()};
 const run=async (name,outcome,pattern)=>{
  await $('run').click();await $('report').waitFor({state:'visible',timeout:300000});
  const shown=await $('result').innerText();
  if(pattern)assert.match(shown,pattern);
  const pending=p.waitForEvent('download');await $('report').click();
  const d=await pending,data=read(await d.path());await d.delete();
  assert.ok(!/D:\\|C:\\|\.mp4|\.vtt|\.srt|\.txt|Revised-lesson|calendar reminder|Maya|Nobody told|\\Users\\/i.test(JSON.stringify(data)));
  console.log(name,data.outcome,data.movie?.frames||data.problem||'');info.cases.push({name,...data});
  assert.equal(data.outcome,outcome,shown);return data
 };
 const viewport=async(width,height)=>{
  await p.setViewportSize({width,height});
  const result=await p.evaluate(()=>{
   const rect=id=>document.getElementById(id).getBoundingClientRect();
   return {spill:document.documentElement.scrollWidth-window.innerWidth,clear:rect('preview').bottom<=rect('controls').top+.51,
    bad:[...document.querySelectorAll('select,button,input')].filter(n=>n.offsetWidth&&!n.closest('#captionList')).filter(n=>{
      const r=n.getBoundingClientRect();return r.left<-.5||r.right>innerWidth+.5||n.clientWidth<n.scrollWidth-2
    }).map(n=>n.id||n.textContent)}
  });
  info.widths.push({width,...result});assert.equal(result.spill,0);assert.ok(result.clear);assert.deepEqual(result.bad,[])
 };
 try{
  await p.goto(pathToFileURL(page).href);
  await p.waitForFunction(()=>document.querySelectorAll('#files .file').length===4);
  await snap('blank');assert.ok(await $('run').isDisabled());
  await select(all(olive));
  const practice=await run('narrated practice','checked',/120 words/);
  assert.ok(practice.movie.frames>0&&practice.text.captions>0);assert.ok(practice.text.sameTracks&&practice.text.sameText);
  assert.ok(practice.movie.endDifferenceMs < 1000/30);
  await $('find').fill('calendar reminder');assert.equal(await p.locator('#captionList button').count(),1);
  await p.locator('#captionList button').first().click();
  await p.waitForFunction(()=>{const m=document.querySelector('video');return !m.seeking&&m.currentTime>0&&m.paused});
  assert.match(await $('now').innerText(),/calendar reminder/);
  const frame=Number(await $('scrub').inputValue());
  await $('next').click();assert.equal(Number(await $('scrub').inputValue()),frame+1);
  await $('back').click();assert.equal(Number(await $('scrub').inputValue()),frame);
  await $('play').focus();await p.keyboard.press('Space');
  await p.waitForFunction(start=>document.querySelector('video').currentTime>start+0.4,frame/30);await $('play').click();
  assert.equal(await $('preview').evaluate(m=>m.paused),true);
  await $('audio').click();assert.ok(await $('preview').evaluate(m=>m.muted));
  for(const size of [[320,720],[390,845],[716,800],[768,960],[1024,768],[1366,850]]){
   await viewport(...size);
   if([390,1366].includes(size[0]))await snap('lesson-'+size[0])
  }
  await select([first+'.srt']);await run('mixed captions','incomplete',/differ at caption/);
  await select([olive+'.srt',first+'.txt']);await run('mixed transcript','incomplete',/differ at word/);
  await select([textFile('chapters.txt','Other')]);await run('incorrect transcript','incomplete',/word 1/);
  await clear();
  await select([olive+'.vtt',first+'.vtt']);assert.ok(await $('run').isDisabled());assert.match(await $('pickerProblem').innerText(),/one VTT/);
  await select([textFile('empty.mp4','')]);assert.match(await $('pickerProblem').innerText(),/empty/);
  await select([textFile('bad.mp4','Not an MPEG file')]);await run('damaged video','incomplete');
  await select([olive+'.mp4']);await select([textFile('bad.vtt','WEBVTT\n\n00:00:00.000 --> 00:00:51.999\nTest')]);
  await run('caption beyond last frame','incomplete',/beyond the picture/);
  await select([textFile('bad.vtt','WEBVTT\n\n00:00:00.000 --> 00:00:02.500\nTest\n\n00:00:02.200 --> 00:00:03.100\nTest')]);
  await run('caption overlap','incomplete',/overlaps/);
  await select([textFile('markup.vtt','WEBVTT\n\n00:00:00.000 --> 00:00:01.250\n<img src="x"> &amp; words')]);
  await run('text is never executed','checked');
  assert.equal(await p.locator('#captionList img').count(),0);assert.match(await $('captionList').innerText(),/<img/);
  await clear();await select(all(windows(673)));
  const described=await run('described dialogue','checked',/spoken lines/);
  assert.ok(described.text.described&&described.text.sameText);assert.equal(described.movie.frames,453);
  const muted=qa('muted.mp4');
  // Mirror the desktop export's timeline. Drop FFmpeg's extra AAC priming
  // packet before time zero so the test isolates silence from timing errors.
  require('node:child_process').execFileSync('ffmpeg',['-v','error','-nostdin','-y','-i',olive+'.mp4',
    '-c:v','copy','-video_track_timescale','30','-filter:a','volume=0','-c:a','aac',
    '-bsf:a',"noise=drop='lt(pts,0)'",'-use_editlist','0',muted]);
  await select([muted,olive+'.vtt',olive+'.srt',olive+'.txt']);
  const silent=await run('silent lesson','review',/silent or very quiet/);assert.equal(silent.movie.peak,0);
  await select(all(quick));await $('target').selectOption('10');
  await run('wrong reference','incomplete',/do not match/);
  await $('target').selectOption('3');await $('run').click();await $('cancel').click();
  assert.equal(await $('headline').innerText(),'Check stopped');assert.ok(await $('report').isHidden());
  const three=await run('three minute reference','checked',/3-minute test/);
  assert.equal(three.movie.frames,5400);assert.equal(three.text.captions,62);assert.ok(three.movie.endDifferenceMs < 1000/30);
  await clear();await select(all(native));await $('target').selectOption('10');
  const ten=await run('ten minute reference','checked',/10-minute test/);
  assert.equal(ten.movie.frames,18000);assert.equal(ten.text.captions,132);assert.equal(ten.text.words,1440);
  assert.ok(ten.movie.endDifferenceMs < 1000/30);
  await $('scrub').focus();await p.keyboard.press('End');
  await p.waitForFunction(()=>document.querySelector('video').currentTime>599.96);
  assert.equal(await $('scrub').inputValue(),'17999');await clear();
  assert.equal(await $('preview').getAttribute('src'),null);
  assert.deepEqual(info.errors,[]);assert.deepEqual(info.requests,[]);info.pass=true
 }catch(e){
  info.problem=e.message.slice(0,360);await snap('problem').catch(()=>{});throw e
 }finally{fs.writeFileSync(qa(prefix+'video-check.json'),JSON.stringify(info,null,2)+'\n');await b.close()}
})();
test.catch(e=>{console.error(e.stack.slice(0,530));process.exitCode=1})
