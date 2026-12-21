"""Check the Windows QA outputs with the same frame, timing and speech criteria as Chromium."""
import hashlib,json,sys,wave,io,zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
evidence=root/'review'/'duration'
evidence.mkdir(exist_ok=True,parents=True)
tests=root/'examples'

from validate import sha,verify
specs=json.loads((tests/'fixtures.json').read_text('utf8'))['cases']
def read(p):
    with zipfile.ZipFile(p) as z:
        model=json.loads(z.read('project.json'))
        files={name:hashlib.sha256(z.read(name)).hexdigest() for name in z.namelist() if name!='project.json' and not name.endswith('/')}
        assert all(files[name]==h for h,name in model['assets'].items())
        return model,files
def load(n):
    run=root/'qa'/('run-'+str(n))
    folder=run/'Explainer Data'
    assert sha(run/'OpenStage-Test.exe')==sha(root/'qa/OpenStage-Test.exe')
    logs=[json.loads(s) for s in (folder/'qa.jsonl').read_text('utf8').splitlines()]
    assert logs[-1]['done'] and not any('error' in e or 'csp' in e or 'promise' in e for e in logs)
    final={e['step']:e for e in logs if e.get('done')}
    return folder/'Exports',final,logs
def full(n):
    exports,final,logs=load(n)
    assert sorted(final)==['continuous','retained']
    assert final['retained']['reopened'] and final['retained']['durationMs']==600000
    digest=final['continuous']['take']
    assert digest==final['retained']['take']
    copies=sorted((exports/'Projects').glob('*.osexplain'))
    assert len(copies)==2
    for p in copies:
        project,files=read(p)
        assert len(project['cards'])==1 and project['cards'][0]['take']==digest
        assert len(files)==1
        with zipfile.ZipFile(p) as z:
            data=z.read(project['assets'][digest])
            assert len(data)==52920044
            with wave.open(io.BytesIO(data)) as sound:
                assert (sound.getnchannels(),sound.getsampwidth(),sound.getframerate(),sound.getnframes())==(1,2,44100,26460000)
    report={'step':'Open a recording, save, relaunch and reopen the portable file','trial':n,'take':digest,
        'durationSeconds':600,'bytes':len(data),'copies':[sha(f) for f in copies],'sameAudio':True}
    (evidence/'continuous.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
    print('Continuous recording',report)
def movie(n,index):
    exports,final,logs=load(n)
    step=['shortfilm','endurance'][index]
    meta=final[step];spec=specs[index]
    assert meta['scenes']==spec['scenes'] and meta['durationMs']==spec['frames']*1000//30 and meta['words']==spec['words']
    video,=exports.rglob('Lesson.mp4')
    copy,=(exports/'Projects').glob('*.osexplain')
    before,original=read(tests/spec['file'])
    after,saved=read(copy)
    assert original==saved
    assert before['captions']==after['captions']
    for a,b in zip(before['cards'],after['cards'],strict=True):
        for k in ('id','text','take','marks','background','wordIds'):
            assert a.get(k)==b.get(k),k
    dest=evidence/step
    dest.mkdir(exist_ok=True)
    info={'fixture':spec,'trial':n,'completed':True,'network':[],'errors':[],'sha256':sha(video),
          'exportSeconds':round(meta['exportSeconds'],3),'importSeconds':round(meta['importSeconds'],3),
          'minutes':spec['frames']//1800,'engine':'Windows WebView2 isolated QA','observations':'Runtime log checked for script, promise and CSP failures. No network trace collected.',
          'encoder':next(e['encoder'] for e in logs if 'encoder' in e),'portable':sha(copy),'media':len(saved)}
    (dest/'run.json').write_text(json.dumps(info,indent=2)+'\n',encoding='utf8')
    files={'lesson.'+ext:video.with_suffix('.'+ext) for ext in ('mp4','txt','srt','vtt')}
    files['copy.osexplain']=copy
    verify(dest,files)
if __name__=='__main__':
    step=sys.argv[1]
    n=int(sys.argv[2])
    if step=='continuous':full(n)
    elif step=='quick':movie(n,0)
    elif step=='endurance':movie(n,1)
    else:raise ValueError('Choose continuous, quick or endurance')
