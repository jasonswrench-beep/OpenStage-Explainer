"""Render short offline auditions with the exact same worker and rate as the editor."""
import hashlib
import io
import json
import math
from pathlib import Path
import struct
import subprocess
import time
import wave
from array import array

from kokoro_pack import ROOT, PACK, VOICES, check, verify

LINE = "Welcome to campus! Let's start at the library."
DIR = PACK / "Previews"

def measurements(audio):
    with wave.open(io.BytesIO(audio)) as w:
        check((w.getnchannels(),w.getframerate(),w.getsampwidth()) == (1,24000,2), "Unexpected WAV format")
        seconds = w.getnframes()/24000
        samples = array('h', w.readframes(w.getnframes()))
    rms = math.sqrt(sum(x*x for x in samples)/len(samples))/32768
    check(1.4 < seconds < 9 and .01 < rms < .5, "Check voice output")
    return dict(seconds=round(seconds,3),rms=round(rms,4),sha256=hashlib.sha256(audio).hexdigest())

def verify_samples(folder=DIR):
    check(folder.is_dir() and not folder.is_symlink() and not folder.is_junction(), "Invalid previews folder")
    check(not (folder/'index.json').is_symlink(), "Invalid preview manifest")
    manifest=json.loads((folder/'index.json').read_text('utf8'))
    check(manifest['text']==LINE and set(manifest['voices'])==set(VOICES), "Wrong sample set")
    check(manifest['worker']==worker_hash(), "Rebuild previews with the current worker")
    check({f.name for f in folder.iterdir()}=={'index.json',*(v+'.wav' for v in VOICES)}, "Unexpected previews")
    for k, expected in manifest["voices"].items():
        p=folder/(k+'.wav')
        check(not p.is_symlink() and measurements(p.read_bytes())==expected, "Bad preview "+k)
    check(len({d['sha256'] for d in manifest['voices'].values()})==len(VOICES), "Duplicate audio")
    return manifest

def worker():
    return (ROOT/'src-tauri/src/speech.py').read_text('utf8')

def worker_hash():
    return hashlib.sha256(worker().encode('utf8')).hexdigest()

def render():
    verify()
    DIR.mkdir(exist_ok=True)
    manifest=dict(text=LINE,worker=worker_hash(),voices={})
    order=['af_heart','am_michael','af_bella','bm_george','bf_emma','am_fenrir','af_sarah','am_puck']
    order.extend(k for k in VOICES if k not in order)
    started=time.monotonic()
    run=PACK/'Speech'
    with subprocess.Popen([str(run/'python.exe'),'-I','-B','-u','-c',worker(),json.dumps(VOICES)],
                          cwd=run,stdin=subprocess.PIPE,stdout=subprocess.PIPE) as p:
        try:
            for k in order:
                before=time.monotonic()
                p.stdin.write((json.dumps([LINE,k,1])+'\n').encode('utf8'))
                p.stdin.flush()
                size=struct.unpack('<I',p.stdout.read(4))[0]
                check(44<size<540000,"Worker failed for "+k)
                data=p.stdout.read(size)
                check(size==len(data),"Incomplete sample")
                manifest['voices'][k]=measurements(data)
                print(k,manifest['voices'][k]['seconds'],'s, rendered in',round(time.monotonic()-before,3),'s',flush=True)
                (DIR/(k+'.wav')).write_bytes(data)
        finally:
            p.stdin.close()
    check(p.returncode==0, 'Speech worker stopped')
    (DIR/'index.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8',newline='\n')
    verify_samples()
    print('Verified all 28 distinct samples in',round(time.monotonic()-started,2),'seconds.')

if __name__=="__main__":
    render()
