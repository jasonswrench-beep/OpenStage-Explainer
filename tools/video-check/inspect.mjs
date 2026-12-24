// Compare OpenStage sidecar files without interpreting lesson text as markup.
// Mirrors the editor's mono Float32 mixer budget, including pauses.
export const maxMovieSeconds=Math.floor(768*1024*1024/4/44100);
export const tidy=text=>text.replace(/^\uFEFF/,'').normalize('NFC').trim().replace(/\s+/gu,' ');
const entities={'&amp;':'&','&gt;':'>','&lt;':'<','&quot;':'"','&apos;':"'",'&#39;':"'"};
const unescapeVtt=text=>text.replace(/&(?:amp|lt|gt|quot|apos|#39);/g,x=>entities[x]);
export function clock(ms){
 const t=Math.max(0,Math.round(ms)),pad=n=>String(n).padStart(2,'0');
 return Math.floor(t/60000)+':'+pad(Math.floor(t/1000)%60)+'.'+String(t%1000).padStart(3,'0')
}
function stamp(t,kind){
 const match=t.match(/^(\d{2}):([0-5]\d):([0-5]\d)([.,])(\d{3})$/);
 if(!match||match[4]!==({srt:',',vtt:'.'})[kind])return NaN;
 return ((+match[1]*60+ +match[2])*60+ +match[3])*1000+ +match[5]
}
export function parseTrack(text,kind){
 const name=kind==='srt'?'SRT':'WebVTT';
 if(text.length>8000000)throw Error(name+' is too large. Select a caption file saved by OpenStage.');
 const parts=text.replace(/^\uFEFF/,'').trim().replace(/\r\n?/g,'\n').split(/\n[ \t]*\n+/);
 if(kind==='vtt'&&parts.shift()!=='WEBVTT')throw Error('WebVTT needs a WEBVTT header. Choose the original .vtt file.');
 if(!parts.length||parts.length>65536)throw Error(name+' has no readable captions or too many entries.');
 return parts.map((block,i)=>{
  const lines=block.split('\n'),description=name+' caption '+(i+1);
  if(kind==='srt'&&lines.shift()?.trim()!==String(i+1))throw Error(description+' has the wrong number.');
  const times=(lines.shift()||'').trim().split(/\s+-->\s+/);
  const [start,end]=times.map(t=>stamp(t,kind));
  if(times.length!==2||!Number.isInteger(start)||!Number.isInteger(end))throw Error(description+' has an invalid timestamp.');
  if(end<=start)throw Error(description+' must end after it starts.');
  const raw=lines.join(' '),value=tidy(kind==='vtt'?unescapeVtt(raw):raw);
  if(!value)throw Error(description+' is blank.');
  return {start,end,text:value}
 })
}
export function validateTrack(rows,ms,name='Caption'){
 for(let i=0;i<rows.length;i++){
  const r=rows[i];
  if(i&&r.start<rows[i-1].end)throw Error(name+' '+(i+1)+' overlaps the previous caption at '+clock(r.start)+'.');
  if(r.end>Math.round(ms))throw Error(name+' '+(i+1)+' ends at '+clock(r.end)+', beyond the picture at '+clock(ms)+'.')
 }
}
export function compareTracks(a,b){
 const i=a.findIndex((r,k)=>!b[k]||r.start!==b[k].start||r.end!==b[k].end||r.text!==b[k].text);
 if(i!==-1||a.length!==b.length){
  const k=i===-1?a.length:i,r=a[k]||b[k];
  throw Error('WebVTT and SRT differ at caption '+(k+1)+' ('+clock(r.start)+'). Choose files from the same export.')
 }
}
// The transcript names each speaker in a dialogue. The captions do so only when
// "Name speakers in captions" is on, and then in every caption. A name at the
// start of a line or caption may be on one side only. Two different names, or
// any other difference in the words, still fail. Spoken words can look like a
// name too ("Note: call first"), so a name is skipped only when it does not match.
const label=/^[^:\uFF1A]{1,28}[:\uFF1A](?= )/u;
const units=parts=>parts.map(tidy).filter(Boolean).map(text=>({
 words:text.split(' '),name:label.exec(text)?.[0].split(' ')||[]
}));
export function compareText(rows,transcript){
 const said=units([].concat(transcript).flatMap(text=>text.split(/\r?\n/))),shown=units(rows.map(r=>r.text));
 const total=said.reduce((n,line)=>n+line.words.length,0);
 let line=0,at=0,row=0,on=0,count=0;
 const starts=(unit,words,from)=>unit.name.every((word,k)=>words[from+k]===word);
 for(;;){
  while(line<said.length&&at===said[line].words.length){line++;at=0}
  while(row<shown.length&&on===shown[row].words.length){row++;on=0}
  const a=said[line],b=shown[row];
  if(!a&&!b)return total;
  if(a&&b){
   const nameA=at===0&&a.name.length,nameB=on===0&&b.name.length;
   if(nameA&&!starts(a,b.words,on)&&(!nameB||starts(b,a.words,nameA))){at=nameA;count+=nameA;continue}
   if(nameB&&!starts(b,a.words,at)&&(!nameA||starts(a,b.words,nameB))){on=nameB;continue}
   if(a.words[at]===b.words[on]){at++;on++;count++;continue}
  }
  const index=Math.min(row,rows.length-1);
  throw Error('Transcript and captions differ at word '+(count+1)+', near caption '+(index+1)+' ('+clock(rows[index].start)+').')
 }
}
// A described transcript puts chapter titles, visual descriptions and
// reflections on separate lines around the spoken words. Only skip those
// lines inside a timestamped OpenStage scene. Leave speaker names intact.
export function transcriptBody(text){
 const normalized=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 const chunks=normalized.split(/\n[ \t]*\n+/).map(line=>line.split('\n'));
 if(!chunks.every(lines=>/^\[\d{2}:[0-5]\d:[0-5]\d\.\d{3}\]$/.test(lines[0])))return {body:tidy(text),lines:text.split(/\r?\n/),described:false};
 const spoken=[];
 for(const lines of chunks){
  const parts=lines.slice(1);
  if(parts[0]?.startsWith('Chapter: '))parts.shift();
  if(parts[0]?.startsWith('Visual: '))parts.shift();
  if(/^\[\d{2}:[0-5]\d:[0-5]\d\.\d{3}\] Reflection: /.test(parts.at(-1)))parts.pop();
  spoken.push(...parts)
 }
 return {body:tidy(spoken.join(' ')),lines:spoken,described:true}
}
export function indexAt(rows,ms){
 let a=0,b=rows.length;
 while(a<b){const mid=(a+b)>>1;if(rows[mid].start<=ms)a=mid+1;else b=mid}
 return a&&ms<rows[a-1].end?a-1:-1
}
export function validateFrame(t,index){
 if(!Number.isFinite(t)||Math.abs(t-index/30)>0.000004)throw Error('Frame '+(index+1)+' falls outside its 30 fps position at '+clock(index/30*1000)+'.')
}
export function frameStats(packetCount,decoded,lastEnd){
 if(!packetCount||packetCount>maxMovieSeconds*30)throw Error('Choose an OpenStage movie within the audio mix budget.');
 if(decoded!==packetCount)throw Error('The player decoded '+decoded+' of '+packetCount+' video frames. Export the movie again.');
 if(!Number.isFinite(lastEnd)||Math.abs(lastEnd-decoded/30)>.00001)throw Error('The final video frame has the wrong duration.');
 return {frames:decoded,fps:30,seconds:decoded/30}
}
export const profileSizes=[[1920,1080],[1080,1920],[1080,1080],[1280,720],[720,1280],[720,720]];
export async function inspectMovie(file,library,progress,signal){
 const {Input,MP4,BlobSource,EncodedPacketSink,VideoSampleSink,AudioSampleSink}=library;
 const input=new Input({formats:[MP4],source:new BlobSource(file)});
 const stop=()=>input.dispose();
 signal.addEventListener('abort',stop,{once:true});
 try{
  signal.throwIfAborted();
  if(!await input.canRead())throw Error('This file does not contain a readable MP4 movie.');
  const videos=await input.getVideoTracks(),sounds=await input.getAudioTracks();
  if(videos.length!==1||sounds.length!==1)throw Error('Expected one picture track and one sound track. Select a movie exported by OpenStage.');
  const [v]=videos,[a]=sounds;
  if(await v.getCodec()!=='avc'||await a.getCodec()!=='aac')throw Error('Choose H.264 video with AAC audio from an OpenStage export.');
  const width=await v.getDisplayWidth(),height=await v.getDisplayHeight();
  if(!profileSizes.some(([w,h])=>w===width&&h===height))throw Error('Choose an OpenStage export at its original size.');
  if(!await v.canDecode()||!await a.canDecode())throw Error('This browser cannot decode both tracks. Try a current desktop Chrome or Edge browser.');
  let packets=0,lastEnd=0;
  for await(const p of new EncodedPacketSink(v).packets(undefined,undefined,{metadataOnly:true})){
   if(++packets>maxMovieSeconds*30)throw Error('Choose a movie within the OpenStage audio mix budget.');
   lastEnd=Math.max(lastEnd,p.timestamp+p.duration)
  }
  if(!packets)throw Error('The movie contains no video frames.');
  let frames=0;
  progress('Checking the picture',0);
  for await(const sample of new VideoSampleSink(v).samples()){
   try{
    validateFrame(sample.timestamp,frames++);
    if(frames%30===0||frames===packets)progress('Decoding frame '+frames.toLocaleString('en-US')+' of '+packets.toLocaleString('en-US'),.85*frames/packets)
   }finally{sample.close()}
  }
  const picture=frameStats(packets,frames,lastEnd);
  let audioSamples=0,audioEnd=0,peak=0,chunks=0;
  const channels=await a.getNumberOfChannels(),rate=await a.getSampleRate();
  if(![1,2].includes(channels)||rate!==44100)throw Error('Expected a 44.1 kHz OpenStage soundtrack.');
  progress('Checking the soundtrack',.85);
  let scratch=new Float32Array(2048);
  for await(const sample of new AudioSampleSink(a).samples()){
   try{
    if(Math.abs(sample.timestamp-audioEnd)>.0001)throw Error('Audio timing changes unexpectedly at '+clock(sample.timestamp*1000)+'.');
    if(sample.numberOfFrames>scratch.length)scratch=new Float32Array(sample.numberOfFrames);
    for(let k=0;k<sample.numberOfChannels;k++){
     sample.copyTo(scratch,{planeIndex:k,format:'f32-planar'});
     for(let i=0;i<sample.numberOfFrames;i++)peak=Math.max(peak,Math.abs(scratch[i]))
    }
    audioSamples+=sample.numberOfFrames;
    audioEnd=sample.timestamp+sample.duration;
    if(audioEnd>maxMovieSeconds+1)throw Error('The soundtrack is longer than the editor supports.');
    if(++chunks%120===0)progress('Checking the soundtrack',.85+.15*Math.min(1,audioEnd/picture.seconds))
   }finally{sample.close()}
  }
  if(!audioSamples||!Number.isFinite(peak))throw Error('No usable audio samples were decoded.');
  const end=Math.abs(audioEnd-picture.seconds);
  if(end>=1/30)throw Error('The soundtrack and picture finish '+(end*1000).toFixed(2)+' ms apart, at least one video frame.');
  return {...picture,width,height,rate,channels,audioSamples,peak:+peak.toFixed(6),quiet:peak<.001,
    audioSeconds:audioSamples/rate,endDifferenceMs:+(Math.abs(audioSamples/rate-picture.seconds)*1000).toFixed(3)}
 }finally{
  signal.removeEventListener('abort',stop);
  if(!signal.aborted)input.dispose()
 }
}

