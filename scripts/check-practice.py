"""Verify an offline blank start and a one-scene edit made after relaunch."""
from pathlib import Path
from zipfile import ZipFile
import sys, json, hashlib, shutil, subprocess
import numpy as np
from PIL import Image

base=Path(__file__).resolve().parents[1]
home=base/'review'
source=base/'qa'/('run-'+str(int(sys.argv[1])))/'Explainer Data'
cast='--cast' in sys.argv
proof=home/('practice/Olive' if cast else 'practice')
proof.mkdir(exist_ok=True,parents=True)
exports=source/'Exports'
logs=[json.loads(row) for row in (source/'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert all(not any(k in entry for k in ['csp','error','promise']) for entry in logs)
def sha(data):
    return hashlib.sha256(data).hexdigest()
def project(path):
    with ZipFile(path) as z:
        assert z.testzip() is None
        p=json.loads(z.read('project.json'))
        for key in z.namelist():
            if key.startswith(('backgrounds/','takes/')):
                assert Path(key).stem==sha(z.read(key))
        for c in p['cards']:
            assert 'takes/'+c['take']+'.wav' in z.namelist()
            if 'background' in c:assert 'backgrounds/'+c['background']['id']+'.jpg' in z.namelist()
    return p
original,changed=sorted((exports/'Projects').glob('*.osexplain'))
a,b=map(project,[original,changed])
assert len(a['cards'])==len(b['cards'])==15
diff=[i for i,(one,two) in enumerate(zip(a['cards'],b['cards'])) if one!=two]
assert diff==[9],diff
first,second=a['cards'][9],b['cards'][9]
assert first['take']!=second['take']
assert first['text'].replace('calendar update','calendar reminder')==second['text']
assert first['background']['id']!=second['background']['id']
delay=second['ms']-first['ms']
assert abs(delay*30/1000-round(delay*30/1000))<.001
assert len(a['captions'])==len(b['captions'])
start=round(sum(c['ms'] for c in a['cards'][:9]))
end=round(sum(c['ms'] for c in a['cards'][:10]))
for x,y in zip(a['captions'],b['captions']):
    if x['end']<=start:assert x==y
    if x['start']>=end:
        assert x['text']==y['text']
        assert all(abs(y[k]-x[k]-delay)<=1 for k in ['start','end'])
def times(ms):
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
def words(text):
    return ' '.join(text.split())
def seconds(t):
    return f'{t:.6f}'
shots=sorted(source.glob('capture-*.png'))
assert len(shots)==4
report={'changedScene':10,'unchanged':14,'deltaMs':delay,'exports':[]}
for idx,(step,label,lesson,file,room,phrase) in enumerate([
        ('draftlesson','First-draft',a,original,'Corporate conference room','calendar update'),
        ('reviselesson','Revised-lesson',b,changed,'Open-plan office','calendar reminder')]):
    if cast:
        step=['castlesson','castrevise'][idx]
        assert all(c['host']=='Man in olive shirt' and c['hostLook']['name']=='Alex' for c in lesson['cards'])
    entry=next(e for e in logs if e['step']==step and e.get('done'))
    assert entry['words']==120 and entry['scenes']==15 and entry['room']==room and entry['editScene']==10
    folder,=[p for p in exports.glob('Lesson *') if ('revised' in p.name)==bool(idx)]
    movie=folder/'Lesson.mp4'
    transcript=(folder/'Lesson.txt').read_text(encoding='utf8')
    assert words(transcript)==words(' '.join(c['text'] for c in lesson['cards']))
    assert len(transcript.split())==120 and phrase in transcript
    for ext in ['srt','vtt']:
        body=(folder/('Lesson.'+ext)).read_text(encoding='utf-8-sig')
        for cue in lesson['captions']:
            span=times(cue['start'])+' --> '+times(cue['end'])
            if ext=='vtt':span=span.replace(',','.')
            assert span in body,(ext,span,body[:180])
            assert words(cue['text']) in words(body),cue['text']
    streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,duration,nb_frames,r_frame_rate','-of','json',movie]))['streams']
    v=next(s for s in streams if s['codec_name']=='h264')
    sound=next(s for s in streams if s['codec_name']=='aac')
    assert (v['width'],v['height'],v['r_frame_rate'])==(1920,1080,'30/1')
    assert abs(float(v['duration'])-float(sound['duration']))<1/30
    assert abs(float(v['duration'])*1000-lesson['captions'][-1]['end'])<1
    audio=np.frombuffer(subprocess.check_output(['ffmpeg','-nostdin','-v','error','-xerror','-i',movie,'-map','0:a:0','-ar','16000','-ac','1','-f','f32le','pipe:1']),np.float32)
    at=0
    for c in lesson['cards']:
        clip=audio[round(at*16):round((at+c['ms'])*16)]
        assert np.max(abs(clip))>.035 and np.sqrt((clip**2).mean())>.003
        at+=c['ms']
    errors=[]
    for offset,t in [(0,1.2),(1,entry['sampleAt'])]:
        target=np.array(Image.open(shots[idx*2+offset]).convert('RGB'),dtype=np.int16)
        data=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-ss',seconds(t),'-i',movie,'-frames:v','1','-vf','scale=1280:720:flags=area','-f','rawvideo','-pix_fmt','rgb24','pipe:1'])
        sample=np.frombuffer(data,np.uint8).reshape(720,1280,3)
        errors.append(round(float(abs(target-sample).mean()),4))
    assert max(errors)<8,errors
    subprocess.run(['ffmpeg','-v','error','-nostdin','-xerror','-i',movie,'-f','null','-'],check=True)
    for ext in ['.mp4','.vtt','.srt','.txt']:
        shutil.copyfile(folder/('Lesson'+ext),proof/(label+ext))
    shutil.copyfile(file,proof/(label+'.osexplain'))
    shutil.copyfile(shots[idx*2+1],proof/(label+'.png'))
    report['exports'].append(dict(step=step,scenes=len(lesson['cards']),room=room,captions=len(lesson['captions']),video=v,previewError=errors,sha256=sha(movie.read_bytes()),project=sha(file.read_bytes())))
(proof/'verification.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print(report)
