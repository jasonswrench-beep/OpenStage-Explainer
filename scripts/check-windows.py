"""Inspect only the fixed lesson samples produced by the hidden Windows integration tests."""
from pathlib import Path
import hashlib, sys, subprocess, io, json, zipfile, shutil
import numpy as np
from PIL import Image

here=Path(__file__).resolve().parents[1]
review=here/'review'
review.mkdir(exist_ok=True)
report={}
def trial(num):
    return here/'qa'/f'run-{int(num)}'/'Explainer Data'
def records(base):
    return [json.loads(row) for row in (base/'qa.jsonl').read_text(encoding='utf8').splitlines()]
def success(base,step):
    rows=[r for r in records(base) if r['step']==step]
    assert rows[-1].get('done') and all('error' not in row and 'csp' not in row for row in rows)
    return rows[-1]
def sha(data):
    return hashlib.sha256(data).hexdigest()
def member(path):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        p=json.loads(archive.read('project.json'))
        keys=set(c['take'] for c in p['cards'])
        if 'soundtrack' in p: keys.add(p['soundtrack']['take'])
        assert set(p['assets'])==keys
        assert len(archive.namelist())==len(keys)+1
        for key in keys:
            assert sha(archive.read('takes/'+key+'.wav'))==key
        return p
def video(path):
    streams=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries',
      'stream=codec_name,width,height,nb_frames,duration,r_frame_rate','-of','json',str(path)]))['streams']
    v,a=streams
    assert v['codec_name']=='h264' and v['nb_frames']=='453' and v['r_frame_rate']=='30/1' and (v['width'],v['height'])==(1920,1080)
    assert a['codec_name']=='aac' and abs(float(v['duration'])-float(a['duration']))<.04
    subprocess.run(['ffmpeg','-nostdin','-v','error','-xerror','-i',str(path),'-f','null','-'],check=True)
    return streams
main,voice,close,coverage,angles=map(trial,sys.argv[1:6])
for group,step in [(main,'main'),(main,'restart'),(voice,'voice'),(coverage,'coverage'),(angles,'angles')]:
    report[step]=success(group,step)
assert report['main']['companions']==[['examplesFolder','Examples'],['openChecker','Check a video.html'],['checkExport','Check a video.html']]
assert report['coverage']['renders']==336
assert report['angles']['poses']==304 and report['angles']['eyes']==192 and report['angles']['cues']==4
assert json.loads(report['voice']['aligned'])['matchRate']==1
draft=[p for p in (close/'projects').glob('*/*.osexplain') if p.stem.isdigit()]
assert len(draft)==1 and records(close)[-1]['closing']
envelope=json.loads(draft[0].read_bytes())
assert sha(envelope['payload'].encode('utf8'))==envelope['sha256']
assert json.loads(envelope['payload'])['draft']=='Keep the shoulder steady. Leave the hand relaxed.'
report['immediateClose']=True
exports=main/'Exports'
copies=sorted((exports/'Projects').glob('*.osexplain'))
assert len(copies)==2
report['roundTrips']=[]
for source,copy in zip(('Olive-cover','Active-listening'),copies):
    expected=member(main/'inputs'/(source+'.osexplain'))
    saved=member(copy)
    changed=sorted(key for key in (expected.keys()|saved.keys()) if expected.get(key)!=saved.get(key))
    assert changed==['id','revision','title'],changed
    report['roundTrips'].append({'name':source,'changed':changed,'wordCues':sum(len(c['marks']) for c in expected['cards']),'recordings':len(saved['assets'])})
    shutil.copyfile(copy,review/(source+'-Windows.osexplain'))
photos=sorted(main.glob('capture-*.png'))
assert report['main']['classrooms']==['animatedExample','peopleExample']
assert len(photos)==6
with Image.open(here/'dist/scene/campus.jpg') as room:
    assert list(room.size)==report['main']['campus']
for path,name in zip(photos[2:4],['Puppets','People']):
    shutil.copyfile(path,review/('Campus-'+name+'.png'))
assert sha(photos[2].read_bytes())!=sha(photos[3].read_bytes())
shutil.copyfile(photos[0],review/'Olive-in-Windows.png')
shutil.copyfile(photos[1],review/'Maya-in-Windows.png')
report['frameComparison']=[]
for pos in [4,5]:
    original,other=[np.asarray(Image.open(photos[i]),dtype=np.int16)[102:]for i in [1,pos]]
    difference=abs(original-other).max(axis=-1)
    assert difference.max()<=2 and np.count_nonzero(difference>0)<=50
    report['frameComparison'].append({'at':'2.300 s below title','step':'reopen' if pos==4 else 'recovery',
        'changedPixels':int(np.count_nonzero(difference)),'maxChannelDifference':int(difference.max())})
for i,shot in enumerate(sorted(coverage.glob('capture-*.png')),1):
    assert Image.open(shot).size==(1800,2128)
    shutil.copyfile(shot,review/f'Windows-shoulders-{i}.png')
movie=next(exports.glob('*/Lesson.mp4'))
report['movie']=video(movie)
assert all(movie.with_suffix('.'+suffix).is_file() for suffix in ['srt','vtt','txt','lesson.html','chapters.txt','storyboard.html'])
assert 'src="./Lesson.mp4"' in movie.with_suffix('.lesson.html').read_text(encoding='utf8')
shutil.copyfile(movie,review/'Olive-in-Windows.mp4')
package=next(exports.glob('*/Lesson.zip'))
shutil.copyfile(package,review/'Active-listening-Windows.zip')
player=here/'qa'/'playback'
player.mkdir(exist_ok=True)
with zipfile.ZipFile(package) as z:
    assert z.testzip() is None
    info=json.loads(z.read('openstage-lesson.json'))
    assert info['format']=='openstage.lesson' and info['source']=='source.osexplain' and info['durationMs']==15100
    assert len(z.namelist())==9
    for name in ['lesson.html','lesson.mp4','captions.vtt','captions.srt','chapters.txt','transcript.txt','storyboard.html','source.osexplain']:
        (player/name).write_bytes(z.read(name))
    p=member(io.BytesIO(z.read('source.osexplain')))
    assert p['cards']==saved['cards'] and p['soundtrack']==saved['soundtrack']
    assert 'src="./lesson.mp4"' in z.read('lesson.html').decode('utf8')
    report['package']={'files':z.namelist(),'media':video(player/'lesson.mp4'),'title':p['title']}
voiceCopy=next((voice/'Exports'/'Projects').glob('*.osexplain'))
assert len(member(voiceCopy)['cards'])==3
newCopies={member(path)['title']:path for path in (angles/'Exports'/'Projects').glob('*.osexplain')}
assert len(newCopies)==2
for source,title in [('Look-at-the-speaker','Eye directions'),('Face-the-speaker','Turned conversation')]:
    expected=member(angles/'inputs'/(source+'.osexplain'))
    copy=newCopies[title]
    saved=member(copy)
    changed=sorted(key for key in (expected.keys()|saved.keys()) if expected.get(key)!=saved.get(key))
    assert changed==['id','revision','title'],changed
    report['roundTrips'].append({'name':source,'changed':changed,'wordCues':sum(len(c['marks']) for c in expected['cards']),'recordings':len(saved['assets'])})
    shutil.copyfile(copy,review/(source+'-Windows.osexplain'))
movie=next((angles/'Exports').glob('*/Lesson.mp4'))
report['turnedMovie']=video(movie)
shutil.copyfile(movie,review/'Face-the-speaker-in-Windows.mp4')
photos=sorted(angles.glob('capture-*.png'))
assert len(photos)==5
report['turnedFrames']=[]
for path,seconds,name in zip(photos,[1.23,1.62,1.93,7.33,12.15],['Open','Blink','Glance','Profile','Reply']):
    data=subprocess.check_output(['ffmpeg','-v','error','-ss',str(seconds),'-i',str(movie),'-frames:v','1','-pix_fmt','rgb24','-f','rawvideo','-'])
    actual=np.frombuffer(data,dtype=np.uint8).reshape(1080,1920,3)
    with Image.open(path) as image:
        w,h=image.size
        expected=np.asarray(image.convert('RGB'),dtype=np.int16)
    assert 9*w==16*h
    # Nearest-pixel samples compare the actual preview to the decoded movie.
    # Include the character portion and skip text outside the illustration.
    xs=(np.arange(w)*1920//w)[w//20:19*w//20:2]
    ys=(np.arange(h)*1080//h)[h//4:7*h//10:2]
    ref=expected[h//4:7*h//10:2,w//20:19*w//20:2]
    difference=np.abs(actual[ys[:,None],xs]-ref)
    error=float(difference.mean())
    report['turnedFrames'].append({'time':seconds,'name':name,'meanRGBError':round(error,4),'preview':[w,h]})
    assert error<9,report['turnedFrames']
    shutil.copyfile(path,review/('Windows-'+name+'.png'))
with Image.open(photos[0]) as first,Image.open(photos[1]) as second:
    change=np.abs(np.asarray(first,dtype=np.int16)-np.asarray(second,dtype=np.int16))
    assert (change[h//3:2*h//3,2*w//5:3*w//5]>50).sum()>100
(reportpath:=review/'windows-checks.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
print(reportpath,report['roundTrips'],report['frameComparison'])
