"""Validate a real 13-minute spoken lesson after a portable save, reopen and encode."""
import hashlib
import json
from pathlib import Path
import re
import sys
import wave
import zipfile
import numpy as np
from validate import sha, normalized, captions, run

root = Path(__file__).resolve().parents[1]
trial = int(sys.argv[1])
folder = root / f"qa/run-{trial}/Explainer Data"
assert sha(folder.parent/"OpenStage-Test.exe") == sha(root/"qa/OpenStage-Test.exe")
output = folder / "Exports"
video, = output.rglob("Lesson.mp4")
logs = [json.loads(line) for line in (folder/"qa.jsonl").read_text("utf8").splitlines()]
assert not any(set(row) & {"error", "promise", "csp"} for row in logs)
assert [x["step"] for x in logs if x.get("done")] == ["extended96", "extendedreturn"]
assert not list(output.glob(".writing-*"))
models = []
for copy in sorted((output/"Projects").glob("*.osexplain")):
    with zipfile.ZipFile(copy) as z:
        project = json.loads(z.read("project.json"))
        models.append(project)
        assert len(project["cards"]) == 194
        for digest, filename in project["assets"].items():
            assert hashlib.sha256(z.read(filename)).hexdigest() == digest
before, after = models
for field in ("cards", "captions", "assets", "source", "draft"):
    assert before[field] == after[field], field
expected = captions((folder/"inputs/Extended.vtt").read_text("utf8"))
assert captions(video.with_suffix(".srt").read_text("utf8")) == expected
assert captions(video.with_suffix(".vtt").read_text("utf8")) == expected
script = normalized(" ".join(c["text"] for c in expected))
assert script == normalized(video.with_suffix(".txt").read_text("utf8"))
assert len(expected) == 194 and expected[-1]["end"] == 780000
assert len(script.split()) == 1904
streams = json.loads(run("ffprobe", "-v", "error", "-show_streams", "-of", "json", video))["streams"]
v, = [x for x in streams if x["codec_name"] == "h264"]
a, = [x for x in streams if x["codec_name"] == "aac"]
assert (v["width"], v["height"], v["avg_frame_rate"], int(v["nb_frames"])) == (1280, 720, "30/1", 23400)
assert abs(float(v["duration"]) - 780) < .0001
assert float(v["start_time"]) == float(a["start_time"]) == 0
drift = abs(float(v["duration"]) - float(a["duration"]))
assert drift < 1/30
raw = run("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_frames",
          "-show_entries", "frame=best_effort_timestamp_time", "-of", "csv=p=0", video)
pts = np.array([float(line.split(b",")[0]) for line in raw.splitlines() if re.match(rb"^\d+\.",line)])
assert len(pts) == 23400
frame_error = np.abs(pts - np.arange(len(pts), dtype=np.float64)/30).max()
assert frame_error < 1e-6
# Compare decoded narration with each timed segment of the 16 kHz reference.
pcm = np.frombuffer(run("ffmpeg", "-nostdin", "-v", "error", "-xerror", "-i", video,
                        "-map", "0:a:0", "-ar", "16000", "-ac", "1", "-f", "s16le", "-"), dtype="<i2")
with wave.open(str(folder/"inputs/Extended.wav"),"rb") as w:
    reference = np.frombuffer(w.readframes(w.getnframes()),dtype="<i2")
assert len(reference) == 16000*780
pad = 1120
padded = np.pad(pcm, pad)
details = []
for index, cue in enumerate(expected):
    start, end = 16*cue["start"], 16*cue["end"]
    x = reference[start:end].astype(np.float64)
    y = padded[start:end+2*pad].astype(np.float64)
    count = 1 << (len(x)+len(y)-1).bit_length()
    dots = np.fft.irfft(np.fft.rfft(y,count)*np.fft.rfft(x[::-1],count),count)[len(x)-1:len(y)]
    pos = int(np.argmax(dots))
    match = y[pos:pos+len(x)]
    norm = np.sqrt(np.sum(x*x)*np.sum(match*match))
    assert norm > 100, index
    details.append({"scene":index+1, "offsetMs":(pos-pad)/16,"correlation":round(float(dots[pos]/norm),6)})
summary = {
    "trial": trial, "editor": sha(folder.parent/"OpenStage-Test.exe"), "video":sha(video),
    "bytes":video.stat().st_size, "frames": len(pts), "scenes":len(details),
    "durationSeconds":780, "audioVideoEndDifferenceMs":round(drift*1000,3),
    "maxFrameErrorMs":round(float(frame_error)*1000,6),
    "minimumSpeechCorrelation":min(r["correlation"] for r in details),
    "maxSpeechOffsetMs":max(abs(r["offsetMs"]) for r in details),
    "matchingSubtitleCues":len(expected), "matchingTranscriptWords":len(script.split()),
    "importSeconds":logs[-1]["importSeconds"],"exportSeconds":logs[-1]["exportSeconds"],
}
print(json.dumps(summary,indent=2))
(root/"review"/"extended.json").write_text(json.dumps({**summary,"speech":details},indent=2)+"\n","utf8")
assert summary["minimumSpeechCorrelation"] > .90 and summary["maxSpeechOffsetMs"] < 1000/30
