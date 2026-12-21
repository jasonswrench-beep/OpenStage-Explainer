"""Compare the walking lesson with its Windows playback, portable save and native movie."""
import base64
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile
import numpy as np
from PIL import Image

base = Path(__file__).resolve().parents[1]
review = base / 'review'
qa = base / 'qa' / f'run-{int(sys.argv[1])}' / 'Explainer Data'
source = qa / 'Which-way-to-the-library.osexplain'
data = (base/'scene/walkExample.js').read_text('utf8').strip()
source.write_bytes(base64.b64decode(json.loads(data.removeprefix('window.walkData=').removesuffix(';')), validate=True))
assert hashlib.sha256(source.read_bytes()).hexdigest() == json.loads((base/'scene/source.json').read_text('utf8'))['walk']
events = [json.loads(line) for line in (qa / 'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert not any({'error', 'promise', 'csp'} & row.keys() for row in events)
first, second = [e for e in events if e.get('done')]
assert (first['step'], second['step']) == ('walk', 'walkagain')
assert (first['copies'], second['copies']) == (1, 2)
assert first['playedThrough'] > 750 and second['playedThrough'] > 750
assert first['embedded'] == second['embedded'] == True
assert first['undo'][0] == first['undo'][2] != first['undo'][1]
for key in ['duration', 'scenes', 'turnMenus', 'title']:
    assert first[key] == second[key], key
assert first['turnMenus']
report = {'initial':first, 'reopened':second}

def inspect(path):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        normalized = json.loads(archive.read('project.json'))
        assets = {}
        for name in archive.namelist():
            if name == 'project.json':
                continue
            assets[name] = hashlib.sha256(archive.read(name)).hexdigest()
            assert Path(name).stem == assets[name]
        uid = normalized.pop('id')
        normalized.pop('revision', None)
        for card in normalized['cards']:
            if 'speechMs' in card:
                card['speechMs'] = round(card['speechMs'], 6)
        return uid, normalized, assets

copy, = (qa / 'Exports/Projects').glob('*.osexplain')
original, project, media = inspect(source)
desktop, reopened, restored = inspect(copy)
assert original != desktop
# Refreshing the lesson groups consecutive lines from the same speaker.
# Compare each speaker's text and all changes of speaker on the media clock.
def spoken_runs(captions):
    runs = []
    for cue in captions:
        who, line = cue['text'].split(': ', 1)
        words = line.split()
        if runs and runs[-1][0] == who:
            runs[-1][2] = cue['end']
            runs[-1][3].extend(words)
        else:
            runs.append([who, cue['start'], cue['end'], words])
    return runs

source_cues, native_cues = project.pop('captions'), reopened.pop('captions')
assert spoken_runs(source_cues) == spoken_runs(native_cues)
report['captions'] = {'source':len(source_cues), 'native':len(native_cues),
    'matchedRuns':[[who, a, b] for who, a, b, _ in spoken_runs(source_cues)]}
assert project == reopened
assert media == restored and len(media) > 0
assert len(project['cards']) == first['scenes']
report.update(matchingMedia=len(media), projectDigest=hashlib.sha256(source.read_bytes()).hexdigest())
movie, = (qa / 'Exports').glob('*/Lesson.mp4')
streams = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
    'stream=codec_name,width,height,duration,nb_frames,r_frame_rate', '-of', 'json', str(movie)]))['streams']
video, sound = streams
assert (video['codec_name'], video['width'], video['height'], video['r_frame_rate']) == ('h264', 1920, 1080, '30/1')
assert abs(int(video['nb_frames']) - first['duration'] * 30) <= 1
assert sound['codec_name'] == 'aac' and abs(float(video['duration']) - float(sound['duration'])) < .08
subprocess.run(['ffmpeg', '-v', 'error', '-xerror', '-i', str(movie), '-f', 'null', '-'], check=True)
report['streams'] = streams
frames = sorted(qa.glob('capture-*.png'))
times = [r['frame'] for r in events if 'frame' in r and r['step'] == 'walk']
assert len(frames) == len(times) * 2 and len(times) >= 16
assert times == [r['frame'] for r in events if 'frame' in r and r['step'] == 'walkagain']

def rgb(file):
    with Image.open(file) as img:
        return np.asarray(img.convert('RGB').resize((480, 270)), dtype=np.int16)

def select_frames(video):
    frames = '+'.join(f'eq(n\\,{round(t*30)})' for t in times)
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', str(video),
        '-vf', f'select={frames},scale=480:270', '-fps_mode','passthrough', '-pix_fmt', 'rgb24', '-f', 'rawvideo', 'pipe:1'])
    return np.frombuffer(raw, dtype=np.uint8).reshape((len(times), 270, 480, 3))

def compare(a, b):
    return round(float(np.mean(np.abs(a - b))), 4)

samples = []
previous = None
video_samples = select_frames(movie)
for i, time in enumerate(times):
    # On separate WebView2 launches, subpixel antialiasing can differ at
    # individual edges. Check both the worst channel and the affected area.
    full = [np.asarray(Image.open(frames[k]),dtype=np.int16) for k in (i,i+len(times))]
    delta = np.abs(full[0]-full[1])
    n = int(np.count_nonzero(delta))
    peak = int(delta.max())
    assert n < 64 and peak <= 5, (time, n, peak)
    before = rgb(frames[i])
    after = rgb(frames[i + len(times)])
    encoded = video_samples[i]
    row = {'seconds':time, 'roundtrip':compare(before, after), 'mp4':compare(after, encoded),
           'changedChannels':n, 'peak':peak}
    if previous is not None:
        row['motion'] = compare(previous, after)
    previous = after
    samples.append(row)
    print(row, flush=True)
    assert row['roundtrip'] < .001 and row['mp4'] < 5, row
assert sum(r.get('motion', 0) > 1 for r in samples) >= 5
report['meanPixelDifference'] = samples
shutil.copyfile(copy, review / source.name)
shutil.copyfile(movie, review / source.with_suffix('.mp4').name)
for fmt in ['.srt', '.vtt']:
    shutil.copyfile(movie.with_suffix(fmt), review / source.with_suffix(fmt).name)
(review / 'walk.json').write_text(json.dumps(report, indent=2), encoding='utf8')
print('Verified native playback, turn controls, portable save and reimport, and', len(samples), 'movie frames.')
