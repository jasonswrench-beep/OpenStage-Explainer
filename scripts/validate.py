"""Decode the complete movie, check every frame clock, subtitle, take and audio offset."""
import hashlib,html,io,json,re,subprocess,sys,wave,zipfile
from pathlib import Path
import numpy as np

here=Path(__file__).resolve().parents[1]/'examples'
def sha(path):
    with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def run(*args):return subprocess.check_output([str(x) for x in args])
def normalized(s):return ' '.join(html.unescape(s).split())
def captions(text):
    text=text.replace('\r','')
    def ms(t):
        h,m,s,frac=re.split(r'[:,.]',t)
        return (int(h)*3600+int(m)*60+int(s))*1000+int(frac)
    result=[]
    for block in re.split(r'\n\n+',text.strip()):
        if '-->' not in block: continue
        parts=block.splitlines()
        i=next(i for i,line in enumerate(parts) if '-->' in line)
        start,end=parts[i].split(' --> ')
        result.append({'start':ms(start),'end':ms(end),'text':normalized(' '.join(parts[i+1:]))})
    return result

def verify(folder,files=None):
    get=lambda name:(files or {}).get(name,folder/name)
    report=json.loads(get('run.json').read_text('utf8'))
    spec=report['fixture'];frames=spec['frames']
    video=get('lesson.mp4')
    assert report['completed'] and not report['network'] and not report['errors']
    assert sha(here/spec['file'])==spec['sha256'] and sha(video)==report['sha256']
    streams=json.loads(run('ffprobe','-v','error','-show_entries','stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,start_time,sample_rate,channels,time_base','-of','json',video))['streams']
    v=next(x for x in streams if x['codec_name']=='h264')
    a=next(x for x in streams if x['codec_name']=='aac')
    assert (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']))==(1920,1080,'30/1',frames)
    assert abs(float(v['duration'])-frames/30)<.0001
    drift=abs(float(v['duration'])-float(a['duration']))
    assert drift<1/30 and float(v['start_time'])==float(a['start_time'])==0
    # Decode every video frame and ensure time stamps cover the full range in order.
    raw=run('ffprobe','-v','error','-select_streams','v:0','-show_frames','-show_entries','frame=best_effort_timestamp_time','-of','csv=p=0',video)
    pts=np.array([float(x.split(b',')[0]) for x in raw.splitlines() if re.match(rb'^\d+\.',x)])
    assert len(pts)==frames,(len(pts),frames)
    frameError=np.abs(pts-np.arange(frames,dtype=np.float64)/30).max()
    assert frameError<1e-6,frameError
    with zipfile.ZipFile(get('copy.osexplain')) as z:
        model=json.loads(z.read('project.json'))
        takes={h:z.read(src) for h,src in model['assets'].items()}
    assert all(hashlib.sha256(b).hexdigest()==h for h,b in takes.items())
    srt=captions(get('lesson.srt').read_text('utf-8-sig'))
    vtt=captions(get('lesson.vtt').read_text('utf-8-sig'))
    expected=[dict(start=round(c['start']),end=round(c['end']),text=normalized(c['text'])) for c in model['captions']]
    assert srt==vtt==expected,(len(srt),len(vtt),len(expected))
    assert all(c['start']<c['end'] and (not i or c['start']>=vtt[i-1]['end']) for i,c in enumerate(vtt))
    assert vtt[0]['start']==0 and vtt[-1]['end']==round(frames*1000/30)
    script=normalized(' '.join(c['text'] for c in model['cards']))
    transcript=normalized(get('lesson.txt').read_text('utf-8-sig'))
    assert script==normalized(' '.join(c['text'] for c in vtt))==transcript
    assert len(script.split())==spec['words']
    pcm=np.frombuffer(run('ffmpeg','-nostdin','-v','error','-xerror','-i',video,'-map','0:a:0','-ar','16000','-ac','1','-f','s16le','pipe:1'),dtype='<i2').astype(np.float64)
    # Find the correlation peak for each original scene within +/- 70 ms of
    # its actual timeline position. Include the first and last spoken words.
    stamp=0
    pad=1120
    padded=np.pad(pcm,pad*2)
    rows=[]
    for n,card in enumerate(model['cards']):
        with wave.open(io.BytesIO(takes[card['take']])) as w:
            assert w.getframerate()==16000 and w.getsampwidth()==2 and w.getnchannels()==1
            voice=np.frombuffer(w.readframes(w.getnframes()),dtype='<i2').astype(np.float64)
        size=min(len(voice),round(card['speechMs']*16))
        x=voice[:size]
        start=round(stamp*16)
        y=padded[start+pad:start+3*pad+size]
        count=1<<(len(y)+len(x)-1).bit_length()
        dots=np.fft.irfft(np.fft.rfft(y,count)*np.fft.rfft(x[::-1],count),count)[size-1:len(y)]
        pos=int(np.argmax(dots))
        match=y[pos:pos+size]
        norm=float(np.linalg.norm(x)*np.linalg.norm(match))
        assert norm>100
        corr=float(dots[pos]/norm)
        offset=(pos-pad)/16
        rows.append({'scene':n+1,'offsetMs':offset,'correlation':round(corr,6)})
        stamp+=card['ms']+(card.get('hold') or 0)
    evidence={'sha256':report['sha256'],'streams':streams,'decodedFrames':len(pts),'frameTimeErrorUs':round(float(frameError)*1000000,4),
              'endDifferenceMs':round(drift*1000,4),'cues':len(vtt),'words':len(script.split()),'scenes':len(rows),
              'minimumCorrelation':min(r['correlation'] for r in rows),
              'largestOffsetMs':max(abs(r['offsetMs']) for r in rows),
              'offsetVariationMs':max(r['offsetMs'] for r in rows)-min(r['offsetMs'] for r in rows)}
    print(folder.name,{k:v for k,v in evidence.items() if k not in ['streams','sha256']},flush=True)
    evidence['speech']=rows
    ok=evidence['minimumCorrelation']>.93 and evidence['largestOffsetMs']<1000/30 and evidence['offsetVariationMs']<1000/30
    evidence['passed']=ok
    get('verified.json').write_text(json.dumps(evidence,indent=2)+'\n',encoding='utf8')
    assert ok,'Check decoded speech and synchronization'
