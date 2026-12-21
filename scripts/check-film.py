"""Check that the featured lesson survives the native WebView and Windows storage."""
from pathlib import Path
import base64
import io
import json
import subprocess
import sys
import zipfile

base = Path(__file__).resolve().parents[1]
qa = base / 'qa' / f'run-{int(sys.argv[1])}' / 'Explainer Data'
report = [json.loads(line) for line in (qa / 'qa.jsonl').read_text(encoding='utf8').splitlines()]
assert all('error' not in row and 'csp' not in row and 'promise' not in row for row in report)
summary = report[-1]
assert summary['step'] == 'film' and summary['done'] and summary['images'] == 2 and summary['scenes'] == 14
desktop, = (qa / 'Exports/Projects').glob('*.osexplain')
data, = [line for line in (base/'scene/examples.js').read_text('utf8').splitlines() if line.startswith('window.filmData=')]
web = io.BytesIO(base64.b64decode(json.loads(data.removeprefix('window.filmData=').removesuffix(';')), validate=True))
movie, = (qa / 'Exports').glob('*/Lesson.mp4')
with zipfile.ZipFile(desktop) as saved, zipfile.ZipFile(web) as original:
    assert saved.testzip() is None and set(saved.namelist()) == set(original.namelist())
    for name in saved.namelist():
        if name != 'project.json':
            assert saved.read(name) == original.read(name)
    projects = [json.loads(z.read('project.json')) for z in [saved, original]]
    for project in projects:
        for field in ['id', 'revision', 'title']:
            del project[field]
        for card in project['cards']:
            card['speechMs'] = round(card['speechMs'], 6)
    assert projects[0] == projects[1]
for suffix in ['.vtt','.srt']:
    assert movie.with_suffix(suffix).read_bytes() == (base/'fixtures'/('Did-I-get-that-right'+suffix)).read_bytes()
streams = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
    'stream=codec_name,width,height,duration,nb_frames', '-of', 'json', str(movie)]))['streams']
video, audio = streams
assert (video['width'], video['height'], video['codec_name'], video['nb_frames']) == (1920, 1080, 'h264', '1630')
assert audio['codec_name'] == 'aac' and abs(float(audio['duration']) - float(video['duration'])) < .02
subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(movie),'-f','null','-'], check=True)
summary.update(streams=streams, matchingCaptions=['SRT','VTT'], matchingMedia=True)
(base / 'review/film.json').write_text(json.dumps(summary, indent=2), encoding='utf8')
print(json.dumps(summary))
