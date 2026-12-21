"""Make one continuous ten-minute voice import and 60 genuine timed cues from the saved project."""
import hashlib,io,json,wave,zipfile
from pathlib import Path
base=Path(__file__).resolve().parents[1]
root=base/'qa'
root.mkdir(exist_ok=True)
def digest(f):
    with f.open('rb') as data:return hashlib.file_digest(data,'sha256').hexdigest()
spec=json.loads((base/'examples/fixtures.json').read_text())['cases'][1]
file=base/'examples'/spec['file']
assert digest(file)==spec['sha256']
def time(ms):
    return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}'
def make_wav(dest,samples):
    with wave.open(str(dest),'wb') as w:
        w.setnchannels(1); w.setsampwidth(2);w.setframerate(16000); w.writeframes(samples)
with zipfile.ZipFile(file) as z:
    project=json.loads(z.read('project.json'))
    audio=bytearray()
    frame=0
    cues=[]
    for card in project['cards']:
        with wave.open(io.BytesIO(z.read(project['assets'][card['take']]))) as clip:
            assert clip.getframerate()==16000 and clip.getnchannels()==1 and clip.getsampwidth()==2
            pcm=clip.readframes(clip.getnframes())
        start=round(frame*1000/30)
        frame+=round(card['ms']*30/1000)
        end=round(frame*1000/30)
        # Use the original marks to split each scene into readable captions
        # in the separate VTT. For UI import, one timed caption means one scene.
        audio.extend(pcm)
        gap=round(frame*16000/30)*2-len(audio)
        assert gap>0
        audio.extend(bytes(gap))
        cues.append({'start':start,'end':end,'text':card['text']})
    assert len(audio)==16000*600*2 and frame==18000
    make_wav(root/'Narration.wav',audio)
    make_wav(root/'Over-limit.wav',audio+bytes(320))
    def body(c):
        return f"{time(c['start'])} --> {time(c['end'])}\n{c['text']}"
    # The recording is real. Use numbered timing labels to isolate cue timing
    # in the import exercise independently of per-caption reading limits.
    marks=[dict(start=c['start'],end=c['end'],text=f"Timing check for scene {i+1}.") for i,c in enumerate(cues)]
    (root/'Timing.vtt').write_text('WEBVTT\n\n'+'\n\n'.join(map(body,marks))+'\n',encoding='utf8',newline='\n')
    (root/'Narration.vtt').write_text('WEBVTT\n\n'+'\n\n'.join(map(body,project['captions']))+'\n',encoding='utf8',newline='\n')
manifest={name:digest(root/name) for name in ['Narration.wav','Over-limit.wav','Timing.vtt','Narration.vtt']}
(root/'narration.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
print(len(audio)//2,'mono samples,',len(cues),'timing markers,',len(project['captions']),'spoken caption entries.')
