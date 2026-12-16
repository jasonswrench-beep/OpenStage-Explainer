"""Run from the repository root with Python, numpy, FFmpeg and ffprobe installed."""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

def read(*cmd):
    return subprocess.check_output(cmd)

def check(path):
    meta=json.loads(read("ffprobe","-loglevel","error","-show_streams","-of","json",path))
    video=next(x for x in meta["streams"] if x["codec_type"]=="video")
    sound=next(x for x in meta["streams"] if x["codec_type"]=="audio")
    assert (video["width"],video["height"],video["codec_name"],int(video["nb_frames"]),sound["codec_name"])==(1920,1080,"h264",450,"aac")
    assert video["r_frame_rate"]=="30/1"
    raw=read("ffmpeg","-v","error","-i",path,"-vf","select=between(n\\,120\\,149),crop=640:320:640:280","-fps_mode","passthrough","-pix_fmt","rgb24","-f","rawvideo","-")
    frames=np.frombuffer(raw,np.uint8).reshape((30,320,640,3))
    t=np.linspace(0,1,3000)
    pts=np.array([(1-t)**3*362+3*(1-t)**2*t*427+3*(1-t)*t*t*533+t**3*598,
                  248-246*t*(1-t)]).T*2
    dist=np.r_[0,np.cumsum(np.linalg.norm(np.diff(pts,axis=0),axis=1))]
    pos=[];errors=[]
    for i,f in enumerate(frames):
        red,green,blue=np.moveaxis(f,-1,0)
        y,x=np.where((red>160)&(green<90)&(blue>40)&(blue<145))
        assert len(x)>4,(i,len(x))
        point=np.array([x.mean()+640.5,y.mean()+280.5])
        target=pts[np.searchsorted(dist,dist[-1]*i/33)]
        errors.append(float(np.linalg.norm(point-target)))
        pos.append(tuple(point.round().tolist()))
    pcm=np.frombuffer(read("ffmpeg","-v","error","-i",path,"-vn","-ar","22050","-ac","1","-f","f32le","-"),np.float32)
    with wave.open("fixtures/listen.wav","r") as f: src=np.frombuffer(f.readframes(f.getnframes()),"<i2").astype(np.float32)/32768
    def shift(sec):
        off=int(sec*22050)
        window=src[off:off+8000]
        test=pcm[off-4400:off+12400]
        r=np.correlate(test,window,mode="valid")
        return round(float((r.argmax()-4400)/22.05),2)
    offsets=[shift(s)+float(sound.get('start_time',0))*1000 for s in [1,3.35,4]]
    print(Path(path).name, "frames",video["nb_frames"],"positions",len(set(pos)),"max error px",round(max(errors),3),"audio lags ms",offsets,flush=True)
    assert len(set(pos))==30 and max(errors)<=3
    assert max(map(abs,offsets))<=1000/30,offsets

for arg in sys.argv[1:]:
    check(arg)

