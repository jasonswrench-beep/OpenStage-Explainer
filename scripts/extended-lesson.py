"""Join the two reviewed spoken lessons into a 13-minute import exercise.

Produce a WAV and actual timed captions, with no new synthesis, in the
isolated QA directory. Neither file is distributed with the app.
"""
import hashlib
import io
import json
from pathlib import Path
import wave
from zipfile import ZipFile

base = Path(__file__).resolve().parents[1]
cases = json.loads((base/"examples/fixtures.json").read_text("utf8"))["cases"]
out = base/"qa"
out.mkdir(exist_ok=True)
audio = bytearray()
cues = []
frame = 0


def timestamp(ms):
    return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02}.{ms%1000:03}"


for spec in reversed(cases):
    source = base/"examples"/spec["file"]
    with source.open("rb") as handle:
        assert hashlib.file_digest(handle, "sha256").hexdigest() == spec["sha256"]
    offset = round(frame*1000/30)
    with ZipFile(source) as z:
        p = json.loads(z.read("project.json"))
        for card in p["cards"]:
            with wave.open(io.BytesIO(z.read(p["assets"][card["take"]]))) as w:
                assert (w.getnchannels(), w.getsampwidth(), w.getframerate()) == (1, 2, 16000)
                audio.extend(w.readframes(w.getnframes()))
            frame += round(card["ms"]*30/1000)
            boundary = round(frame*16000/30)*2
            if len(audio) <= boundary:
                audio.extend(bytes(boundary-len(audio)))
            else:
                del audio[boundary:]
        for c in p["captions"]:
            text = " ".join(c["text"].split())
            assert len(text) <= 157 and len(text.split()) <= 25
            start, end = (timestamp(offset+round(c[k])) for k in ("start", "end"))
            cues.append(f"{start} --> {end}\n{text}")
assert frame == 780*30 and len(audio) == 780*32000 and len(cues) == 194
with wave.open(str(out/"Extended.wav"), "wb") as dest:
    dest.setparams((1,2,16000,0,"NONE","not compressed"))
    dest.writeframes(audio)
(out/"Extended.vtt").write_text("WEBVTT\n\n"+"\n\n".join(cues)+"\n","utf8",newline="\n")
print("Extended QA narration, 780 seconds with 194 timed cues.")
