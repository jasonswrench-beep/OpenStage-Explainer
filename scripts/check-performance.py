"""Verify the actor choices, camera tracks and listener responses in the Windows app."""
from pathlib import Path
import hashlib
import json
import shutil
import subprocess
import sys
import zipfile

base = Path(__file__).resolve().parents[1]
qa = base / 'qa' / f'run-{int(sys.argv[1])}' / 'Explainer Data'
review = base / 'review'
events = [json.loads(row) for row in (qa / 'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert not any({'error','promise','csp'}.intersection(r) for r in events)
report = {r['step']:r for r in events if r.get('done')}
assert list(report)==['performance','roundtrip']
assert report['performance']['settings']==report['roundtrip']['settings']
assert 'Wave' in report['performance']['turnedGestures']
assert 'Double nod' in report['performance']['listeners']
assert 'Pan to listener' in report['performance']['camera']
profile = {}
for copy in (qa/'Exports/Projects').glob('*.osexplain'):
    with zipfile.ZipFile(copy) as z:
        assert z.testzip() is None
        p=json.loads(z.read('project.json'))
        for name in z.namelist():
            if name != 'project.json':
                assert hashlib.sha256(z.read(name)).hexdigest()==Path(name).stem
        assert len(p['cards'])==3
        a,b,c=p['cards']
        assert all(card['host']=='Woman in teal' and card['hostRig']['view']=='three-quarter' for card in p['cards'])
        assert [x['hostGesture'] for x in [a,b,c]]==['Wave','At rest','Present']
        assert (b['blocking']['shot'],b['interaction'])==('Pan to listener','Double nod')
        assert b['reactionWord']==7 and b['text'].split()[b['reactionWord']]=='report' and 'reactionWord' not in c
        assert (c['blocking']['shot'],c['interaction'])==('Reveal both','Curious tilt')
    if p['title']=='Camera rehearsal':
        shutil.copyfile(copy,review/'Camera-rehearsal.osexplain')
    profile[p['title']]=p
a=profile['Camera rehearsal']
b=profile['Imported performance']
assert a['id']!=b['id']
for key in ['id','revision','title']:
    del a[key],b[key]
assert a==b
movie,=(qa/'Exports').glob('*/Lesson.mp4')
streams = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
    'stream=codec_name,width,height,nb_frames,duration,r_frame_rate','-of','json',str(movie)]))['streams']
video, sound=streams
assert (video['codec_name'],video['width'],video['height'],video['nb_frames'])==('h264',1920,1080,'453')
assert sound['codec_name']=='aac' and abs(float(sound['duration'])-float(video['duration']))<.06
report['streams']=streams
frames = sorted(qa.glob('capture-*.png'))
times = [row['frame'] for row in events if 'frame' in row and row['step']=='performance']
assert len(frames)==len(times)*2==14
assert times==[row['frame'] for row in events if 'frame' in row and row['step']=='roundtrip']

def pixels(source,t=None):
    # The browser displays captions by default whereas the movie includes
    # optional captions. Restrict this check to the stage viewport.
    args=['-ss',str(t)] if t is not None else []
    return subprocess.check_output(['ffmpeg','-v','error',*args,'-i',str(source),'-frames:v','1',
        '-vf','scale=960:540,crop=864:248:48:145,scale=384:110','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])

def diff(a,b):
    assert len(a)==len(b)>0
    return round(sum(abs(x-y) for x,y in zip(a,b))/len(a),4)

shot_pixels=[pixels(frame) for frame in frames]
deltas=[]
for i,t in enumerate(times):
    orig,after=shot_pixels[i],shot_pixels[i+len(times)]
    d = {'seconds':t,'roundtrip':diff(orig,after),'export':diff(after,pixels(movie,t))}
    print(d)
    assert d['roundtrip']==0 and d['export']<8
    deltas.append(d)
report['meanPixelDifference']=deltas
report['movement']={'pan':diff(shot_pixels[1],shot_pixels[3]),'reveal':diff(shot_pixels[4],shot_pixels[6])}
assert min(report['movement'].values())>3
shutil.copyfile(movie,review/'Camera-rehearsal.mp4')
(review/'performance.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print('Portable save, second launch, and seven preview/export samples verified.')

