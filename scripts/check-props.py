"""Verify artwork reuse and compare prop animation across save, relaunch and MP4 export."""
from pathlib import Path
import hashlib
import json
import subprocess
import sys
import zipfile

base = Path(__file__).resolve().parents[1]
review = base / 'review'
qa = base / 'qa' / f'run-{int(sys.argv[1])}' / 'Explainer Data'
events = [json.loads(line) for line in (qa/'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert __debug__ and not any({'error', 'promise', 'csp'}.intersection(row) for row in events)
results = {r['step']:r for r in events if r.get('done')}
assert list(results) == ['props', 'propreturn']
assert results['props']['thumbnails'] == 61
assert results['props']['props'] == results['propreturn']['props']
sha = lambda data: hashlib.sha256(data).hexdigest()
originals = {sha((base/'scene/illustrations'/f'{n}.webp').read_bytes()) for n in ('01','13','18')}
lessons = {}
for path in (qa/'Exports/Projects').glob('*.osexplain'):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        doc = json.loads(z.read('project.json'))
        assert [c['blocking']['props'] for c in doc['cards']] == results['props']['props']
        assert {m['originalId'] for m in doc['media']} == originals
        art = [name for name in z.namelist() if name.endswith('.webp')]
        assert len(art) == len(originals) and {Path(f).stem for f in art} == originals
        for name in z.namelist():
            if name != 'project.json':
                assert sha(z.read(name)) == Path(name).stem
        title = doc.pop('title')
        for key in ['id','revision']:
            del doc[key]
        lessons[title] = doc
assert lessons['Prop rehearsal'] == lessons['Reopened props']
movie, = (qa/'Exports').glob('*/Lesson.mp4')
streams = json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
    'stream=codec_name,width,height,nb_frames,duration,r_frame_rate','-of','json',str(movie)]))['streams']
video, sound = streams
assert (video['codec_name'],video['width'],video['height'],video['nb_frames']) == ('h264',1920,1080,'453')
assert sound['codec_name']=='aac' and abs(float(sound['duration'])-float(video['duration']))<.06
frames = sorted(qa.glob('capture-*.png'))
times = [r['frame'] for r in events if 'frame' in r and r['step']=='props']
assert len(frames) == len(times)*2 == 12
assert times == [r['frame'] for r in events if 'frame' in r and r['step']=='propreturn']

def pixels(source,t=None):
    # Ignore optional captions and the lesson title outside the stage viewport.
    args = ['-ss',str(t)] if t is not None else []
    return subprocess.check_output(['ffmpeg','-v','error',*args,'-i',str(source),'-frames:v','1',
        '-vf','scale=960:540,crop=864:248:48:145,scale=384:110','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])

def difference(a,b):
    assert len(a)==len(b)>0
    return round(sum(abs(x-y) for x,y in zip(a,b))/len(a),4)

diffs = []
for index,t in enumerate(times):
    before, after = pixels(frames[index]), pixels(frames[index+len(times)])
    delta = dict(seconds=t,roundtrip=difference(before,after),export=difference(after,pixels(movie,t)))
    print(delta)
    assert delta['roundtrip']==0 and delta['export']<8
    diffs.append(delta)
results.update(streams=streams,sha256=sha(movie.read_bytes()),meanPixelDifference=diffs)
(review/'props.json').write_text(json.dumps(results,indent=2),encoding='utf8')
print('Checked 61 previews, three original images, four instances, two portable saves and six movie frames.')
