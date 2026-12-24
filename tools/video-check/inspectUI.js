const fixtures=__FIXTURES__;
const el=id=>document.getElementById(id),movie=el('preview');
const files=new Map();
const fields={mp4:'Video',vtt:'WebVTT captions',srt:'SRT captions',txt:'Transcript'};
let viewer='',running=null,rows=[],current=-1,report=null,lib;
const hide=(id,on=true)=>el(id).hidden=on;
const put=(id,value)=>el(id).textContent=value;
const hash=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');
async function library(){
 if(!lib){
  const bytes=Uint8Array.from(atob(el('mediaCode').textContent),c=>c.charCodeAt(0));
  const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));
  try{lib=await import(url)}finally{URL.revokeObjectURL(url)}
 }
 return lib
}
function status(state,summary,title,message){
 el('result').dataset.state=state;
 put('summary',summary);put('headline',title);put('message',message)
}
function stop(){
 const old=running;running=null;old?.abort();
 hide('cancel');hide('meter');
 el('target').disabled=false;el('run').disabled=!files.has('mp4')
}
function reset(){
 stop();report=null;hide('report');hide('numbers');hide('captions');hide('now');
 rows=[];current=-1;movie.pause();put('pickerProblem','');put('now','');put('captionList','');
 el('find').value='';
 if(files.size===0)status('start','Ready when you are','Start with the MP4','The check reads every frame and sound sample. You can play the video here, too.');
 else if(files.has('mp4'))status('start','Ready to check','Review this export','Choose Check files to read the movie and compare the files you selected.');
 else status('start','Waiting for the movie','Add the MP4','Keep these files selected and add a video from the same export.')
}
function videoBlob(){
 movie.pause();movie.removeAttribute('src');movie.load();
 if(viewer)URL.revokeObjectURL(viewer);
 const file=files.get('mp4');viewer=file?URL.createObjectURL(file):'';
 if(viewer)movie.src=viewer;
 hide('preview',!viewer);hide('controls',!viewer);hide('empty',!!viewer);el('screen').classList.toggle('loaded',!!viewer);
 movie.muted=false;updateControls()
}
function update(){
 reset();const shelf=el('files');shelf.replaceChildren();
 for(const [key,label] of Object.entries(fields)){
  const file=files.get(key),row=document.createElement('div');
  const name=document.createElement('span'),format=document.createElement('b');
  row.className='file';format.textContent=key.toUpperCase();
  name.textContent=file?.name||label+(key==='mp4'?' · required':' · optional');
  name.title=name.textContent;name.className=file?'':'empty';
  row.append(format,name);
  if(file){
   const remove=document.createElement('button');remove.type='button';remove.textContent='Remove';
   remove.setAttribute('aria-label','Remove '+key.toUpperCase());
   remove.onclick=()=>{files.delete(key);if(key==='mp4')videoBlob();update();el('choose').focus()};
   row.append(remove)
  }
  shelf.append(row)
 }
 el('clear').disabled=!files.size;put('choose',files.size?'Add or replace files':'Choose files')
}
function collect(list){
 put('pickerProblem','');
 if(!list.length)return;
 const added=new Map();
 for(const f of list){
  const key=f.name.split('.').at(-1).toLowerCase();
  if(!Object.hasOwn(fields,key)||!f.name.includes('.')){put('pickerProblem','Choose the MP4, VTT, SRT or TXT from one export. The selection has not changed.');return}
  if(added.has(key)){put('pickerProblem','Choose one '+key.toUpperCase()+' file at a time. The selection has not changed.');return}
  if(!f.size||key!=='mp4'&&f.size>8000000){put('pickerProblem','The '+key.toUpperCase()+' file is empty or too large. Check the export folder.');return}
  added.set(key,f)
 }
 if(added.has('mp4')&&files.has('mp4'))files.clear();
 for(const [k,v] of added)files.set(k,v);
 if(added.has('mp4'))videoBlob();
 update()
}
el('choose').onclick=()=>el('filePick').click();
el('filePick').onchange=e=>{collect(Array.from(e.target.files));e.target.value=''};
el('clear').onclick=()=>{files.clear();videoBlob();el('target').value='';update();el('choose').focus()};
el('cancel').onclick=()=>{reset();status('start','Stopped','Check stopped','Your original files are unchanged. Choose Check files to start again.');el('run').focus()};
el('target').onchange=reset;
for(const name of ['dragover','drop'])window.addEventListener(name,e=>e.preventDefault());
const drop=el('drop');
drop.ondragover=()=>drop.classList.add('active');
drop.ondragleave=()=>drop.classList.remove('active');
drop.ondrop=e=>{drop.classList.remove('active');collect(Array.from(e.dataTransfer.files))};
function numbers(values){
 el('numbers').replaceChildren();
 for(const [title,value] of values){
  const box=document.createElement('div'),b=document.createElement('b'),small=document.createElement('span');
  b.textContent=value;small.textContent=title;box.append(b,small);el('numbers').append(box)
 }
 hide('numbers',!values.length)
}
function showActive(){
 const index=indexAt(rows,Math.round(movie.currentTime*1000));
 if(index===current)return;
 if(current>=0)el('line'+current)?.removeAttribute('aria-current');
 current=index;
 if(index!==-1)el('line'+index)?.setAttribute('aria-current','true');
 put('now',index===-1?'':rows[index].text);hide('now',index===-1)
}
function list(){
 const group=el('captionList'),s=tidy(el('find').value).toLowerCase();
 group.replaceChildren();let total=0;current=-1;
 rows.forEach((r,i)=>{
  if(!r.text.toLowerCase().includes(s))return;
  const button=document.createElement('button'),time=document.createElement('time'),text=document.createElement('span');
  button.id='line'+i;time.textContent=clock(r.start);text.textContent=r.text;
  button.append(time,text);
  button.onclick=()=>{
   movie.pause();
   const at=Math.ceil((r.start-.51)*.03)/30;
   movie.currentTime=Math.max(r.start/1000,Math.min(at+.00001,(r.end-1)/1000));showActive()
  };
  group.append(button);total++
 });
 if(!total)put('captionList','No matching captions.');
 put('count',s?total+' of '+rows.length:String(total));hide('captions',!rows.length);showActive()
}
// Put controls under the movie, leaving printed captions visible even on pause.
const bar=el('scrub');
function updateControls(){
 const enabled=movie.readyState>=1&&Number.isFinite(movie.duration);
 const count=report?.movie?.frames||Math.round(movie.duration*30)||1;
 const frame=Math.min(count-1,Math.max(0,Math.floor(movie.currentTime*30+.0001)));
 bar.max=String(Math.max(0,count-1));bar.value=String(frame);
 bar.setAttribute('aria-valuetext','Frame '+(frame+1)+' of '+count);
 put('stamp',clock(frame*1000/30));
 el('back').disabled=!enabled||!frame;el('next').disabled=!enabled||frame>=count-1;
 el('play').disabled=bar.disabled=!enabled;
 for(const [id,name] of [['play',movie.paused?'Play':'Pause'],['audio',movie.muted?'Unmute':'Mute']]){
  el(id).setAttribute('aria-label',name);el(id).title=name
 }
 hide('playIcon',!movie.paused);hide('pauseIcon',movie.paused);hide('loud',movie.muted);hide('mute',!movie.muted);
 showActive()
}
function seekFrame(frame){
 movie.pause();movie.currentTime=(Math.max(0,Math.min(+bar.max,frame))+.001)/30;
 updateControls()
}
el('play').onclick=movie.onclick=async()=>{
 if(!movie.paused){movie.pause();return}
 try{await movie.play()}catch(e){if(e.name!=='AbortError')put('pickerProblem','The video could not play. Check the MP4 file.')}
};
el('back').onclick=()=>seekFrame(+bar.value-1);
el('next').onclick=()=>seekFrame(+bar.value+1);
el('audio').onclick=()=>{movie.muted=!movie.muted};
bar.oninput=()=>seekFrame(+bar.value);
for(const event of ['loadedmetadata','timeupdate','seeked','volumechange','play','pause','ended'])movie.addEventListener(event,updateControls);
el('find').oninput=list;
const fault=reason=>{throw Error(reason)};
const safeError=error=>{
 const msg=String(error.message||'');
 return /^(?:SRT |WebVTT |Caption |Transcript |Choose |Test |Frame |The (?:picture|player|movie|soundtrack|final|transcript|three|ten) |This (?:file|browser) |No usable audio|Expected |Audio timing|Use the original|Add both|Add the |Select an MP4)/.test(msg)&&msg.length<270?
  msg:'Could not read this export. Choose the original OpenStage files and use a current desktop Chrome or Edge browser.'
};
function present(result){
 report=result;hide('report',false);updateControls();
 const data=result.movie;
 if(data)numbers([['Decoded frames',data.frames.toLocaleString('en-US')],['Frame size',data.width+' × '+data.height],['End difference',data.endDifferenceMs.toFixed(2)+' ms']]);
 if(result.problem){status('error','Needs attention','Check the selected files',result.problem);return}
 const text=result.text,summary=[];
 let note=false;
 if(data.quiet){
  summary.push('The soundtrack is silent or very quiet. Add a recording if you intended to include speech.');note=true
 }else summary.push('Sound is present. Listen for the words and check that the voice matches the picture.');
 if(text.captions){
  summary.push(text.captions+' captions fit the video.');
  if(text.sameTracks)summary.push('VTT and SRT match.');
  if(text.sameText)summary.push((text.described?'The spoken lines of the described transcript match all ':'The transcript matches all ')+text.words.toLocaleString('en-US')+' words.')
 }else if(text.transcript){summary.push('Add VTT or SRT to compare the transcript.');note=true}
 else summary.push('No caption file was selected.');
 if(result.reference)summary.push('Timing, frame count and wording match the '+result.reference+'-minute test.');
 status(note?'review':'ok',note?'Review recommended':'Checks complete',
  data.quiet?'Listen to the soundtrack':clock(data.seconds*1000)+' at 30 fps',summary.join(' '))
}
el('run').onclick=async()=>{
 if(running||!files.has('mp4'))return;
 reset();
 const task=running=new AbortController(),signal=task.signal,selection=new Map(files);
 const target=el('target').value,expected=fixtures[target];
 const result={edition:'OpenStage Explainer',check:'Local MP4 decode and timing',selected:[...selection.keys()].sort(),target:target||'custom',text:{},outcome:'incomplete'};
 const advance=(message,fraction)=>{
  if(task!==running)return;
  put('message',message);el('meter').value=fraction
 };
 const read=k=>selection.get(k).text();
 movie.pause();el('run').disabled=true;el('target').disabled=true;hide('cancel',false);hide('meter',false);
 status('busy','Checking files','Reading your export','Opening the movie…');
 el('meter').value=0;
 try{
  let vtt,srt,transcript;
  if(expected&&(!selection.has('srt')||!selection.has('vtt')||!selection.has('txt')))fault('Add both caption files and the transcript to check a test lesson.');
  if(selection.has('vtt'))vtt=parseTrack(await read('vtt'),'vtt');
  if(selection.has('srt'))srt=parseTrack(await read('srt'),'srt');
  if(vtt&&srt){compareTracks(vtt,srt);result.text.sameTracks=true}
  const track=vtt||srt;
  if(track)validateTrack(track,maxMovieSeconds*1000);
  if(selection.has('txt')){
   const content=transcriptBody(await read('txt'));
   transcript=content.body;result.text.transcript=true;result.text.described=content.described;
   if(!transcript)fault('The transcript is empty.');
   if(track){result.text.words=compareText(track,content.lines);result.text.sameText=true}
  }
  if(expected&&(await hash(JSON.stringify(track))!==expected.track||await hash(transcript)!==expected.transcript))
   fault('Test captions or transcript do not match the '+target+'-minute project. Choose the matching export.');
  signal.throwIfAborted();
  result.movie=await inspectMovie(selection.get('mp4'),await library(),advance,signal);
  signal.throwIfAborted();
  if(track){
   validateTrack(track,result.movie.seconds*1000);result.text.captions=track.length;
   rows=track;list()
  }
  if(expected){
   if(result.movie.frames!==expected.frames||result.movie.width!==1920||result.movie.height!==1080)
    fault('Test video needs '+expected.frames.toLocaleString('en-US')+' frames at 1920 × 1080. Choose the full HD export.');
   result.reference=target
  }
  result.outcome=result.movie.quiet||(result.text.transcript&&!track)?'review':'checked'
 }catch(error){
  if(signal.aborted)return;
  result.problem=safeError(error);result.outcome='incomplete'
 }finally{
  if(task===running){running=null;hide('cancel');hide('meter');el('run').disabled=false;el('target').disabled=false;present(result)}
 }
};
el('report').onclick=()=>{
 if(!report)return;
 const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)+'\n'],{type:'application/json'}));
 const a=document.createElement('a');a.download='OpenStage-video-check.json';a.href=url;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),15000)
};
update();

