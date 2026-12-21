"""Verify native save, restart, recovery, gallery originals and both export formats."""
from pathlib import Path
import hashlib
import io
import json
import shutil
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
qa = root / 'qa' / f'run-{int(sys.argv[1])}' / 'Explainer Data'
review = root / 'review'
review.mkdir(exist_ok=True)
events = [json.loads(line) for line in (qa / 'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert all('error' not in row and 'csp' not in row and 'promise' not in row for row in events)
report = {row['step']: row for row in events if row.get('done')}
assert report['locations']['count'] == 52
rooms=json.loads((root/'fixtures/rooms.json').read_text(encoding='utf8'))
actual=report['locations']['newRooms']
assert len(rooms)==len(actual)==22 and len({r['frame'] for r in actual})==22
for i,(room,seen) in enumerate(zip(rooms,actual),31):
    assert seen['name']==room['name'] and seen['position']==i
    assert seen['id']==room['id']==hashlib.sha256((root/'scene'/(room['id']+'.jpg')).read_bytes()).hexdigest()
assert report['reopen']['restored'] == 4
assert set(report['locations']['backgrounds']) == {'Counseling office', 'Open-plan office', 'Neighborhood park', 'Forest clearing'}
# qa::start aborts if the actual window is visible. WebView2 can report the
# document as active in a hidden host when background throttling is disabled.
assert [e['opened'] for e in events if 'opened' in e] == ['/stage.html', '/stage.html']

def sha(data):
    return hashlib.sha256(data).hexdigest()

def check_project(path):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        p = json.loads(archive.read('project.json'))
        photos = {entry['id'] for entry in p['backgrounds']}
        assert len(photos) == 4
        assert {c['background']['id'] for c in p['cards']} < photos
        assert p['cards'][0]['background']['id'] == rooms[12]['id']
        for digest in photos:
            assert sha(archive.read(f'backgrounds/{digest}.jpg')) == digest
        for c in p['cards']:
            digest = c['take']
            assert sha(archive.read(f'takes/{digest}.wav')) == digest
        return p

save, = (qa / 'Exports/Projects').glob('*.osexplain')
project = check_project(save)
movie, = (qa / 'Exports').glob('Lesson */Lesson.mp4')
bundle, = (qa / 'Exports').glob('Lesson */Lesson.zip')
with zipfile.ZipFile(bundle) as z:
    assert z.testzip() is None
    assert 'lesson.html' in z.namelist()
    assert z.read('captions.vtt').startswith(b'WEBVTT')
    recovered = check_project(io.BytesIO(z.read('source.osexplain')))
    assert recovered['id'] != project['id']
    assert recovered['cards'] == project['cards']
    assert recovered['backgrounds'] == project['backgrounds']
    assert b'ftyp' in z.read('lesson.mp4')[:16]
info = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
    'stream=codec_name,width,height,nb_frames,duration,r_frame_rate', '-of', 'json', str(movie)]))
video, sound = info['streams']
assert (video['codec_name'], video['nb_frames'], video['width'], video['height']) == ('h264', '453', 1920, 1080)
assert sound['codec_name'] == 'aac' and abs(float(sound['duration']) - float(video['duration'])) < .06
report['streams'] = info['streams']
frames = sorted(qa.glob('capture-*.png'))
assert len(frames) == 4

def pixels(path, seek=False):
    return subprocess.check_output(['ffmpeg', '-v', 'error', *(['-ss', '1.5'] if seek else []),
        # The test gives the project a new title on save, then Recovery appends
        # "(Recovered)". Compare the stage between the title and progress bars.
        '-i', str(path), '-frames:v', '1', '-vf', 'crop=iw:ih*7/9:0:ih/9,scale=480:210',
        '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])

def delta(a, b):
    assert len(a) == len(b) > 0
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)

initial, changed, restart, restored = [pixels(p) for p in frames]
diff = {'location': delta(initial, changed), 'restart': delta(changed, restart),
        'recovery': delta(changed, restored), 'mp4': delta(changed, pixels(movie, True))}
assert diff['location'] > 1 and diff['restart'] == 0 and diff['recovery'] == 0 and diff['mp4'] < 6, diff
report['meanPixelDifference'] = diff
shutil.copyfile(save, review / 'Location-rehearsal.osexplain')
shutil.copyfile(movie, review / 'Location-rehearsal.mp4')
shutil.copyfile(frames[1], review / 'Location-rehearsal.png')
(review / 'locations.json').write_text(json.dumps(report, indent=2), encoding='utf8')
print(json.dumps(diff))
