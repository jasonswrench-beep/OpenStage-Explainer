"""Check native export variants in a new location. Only reviewed filenames can be copied."""
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile
import numpy as np
from PIL import Image
from validate import captions, normalized, sha

base = Path(__file__).resolve().parents[1]
qa = base/"qa"
build = sha(qa/"OpenStage-Test.exe")


def exercise(trial, steps):
    folder = qa/f"run-{int(trial)}/Explainer Data"
    assert sha(folder.parent/"OpenStage-Test.exe") == build
    logs = [json.loads(line) for line in (folder/"qa.jsonl").read_text("utf8").splitlines()]
    assert not any(set(row) & {"error", "promise", "csp"} for row in logs)
    assert [x["step"] for x in logs if x.get("done")] == steps
    output = folder/"Exports"
    assert not list(output.glob(".writing-*"))
    return output, {x["step"]: x for x in logs if x.get("done")}


def model(path):
    with zipfile.ZipFile(path) as archive:
        data = json.loads(archive.read("project.json"))
        for key, name in data["assets"].items():
            assert hashlib.sha256(archive.read(name)).hexdigest() == key
        return data


def picture(raw):
    with Image.open(io.BytesIO(raw)) as image:
        assert image.format == "PNG" and image.size == (1280,720)
        pixels = np.asarray(image.convert("RGB"),dtype=np.int16)
        assert pixels.std() > 12
        return pixels


def close(a,b):
    # GPU antialiasing may round individual subpixels differently.
    return np.abs(a-b).mean() < .05


def put(target,data):
    if not target.exists():
        target.parent.mkdir(parents=True,exist_ok=True)
        with target.open("xb") as handle:
            handle.write(data)
    assert target.read_bytes() == data


speed, readings, materials = map(int, sys.argv[1:4])
_, timing = exercise(speed,["speed96"])
times = timing["speed96"]
assert times["scenes"] == 15 and times["cancelKeepsScript"]
assert 0 < times["firstScene"] <= times["playing"] < times["total"] and times["retake"] > 0
saved, checks = exercise(readings,["readings96","readback96"])
assert checks["readings96"]["exactMatch"] and checks["readings96"]["changed"] == [True,False,False]
first, second = [model(path) for path in sorted(saved.rglob("*.osexplain"))]
assert first["pronunciations"] == second["pronunciations"] == [{"term":"QDA","say":"qualitative data analysis"}]
for field in ("cards","assets","captions","draft","source"):
    assert first[field] == second[field], field
assert [card["take"] for card in first["cards"]] == checks["readback96"]["preserved"]
words = normalized(first["draft"])
assert words.startswith("QDA ") and words == normalized(" ".join(card["text"] for card in first["cards"]))
script, = saved.rglob("Lesson.txt")
assert words == normalized(script.read_text("utf8"))
for ext in (".srt",".vtt"):
    assert words == normalized(" ".join(c["text"] for c in captions(script.with_suffix(ext).read_text("utf8"))))
for ext in (".storyboard.html",".lesson.html"):
    text = script.with_suffix(ext).read_text("utf8")
    assert "QDA" in text and "qualitative data analysis" not in text and "cue dee ay" not in text

reopened = "--reopened" in sys.argv[4:]
output, runs = exercise(materials,["materials96","materialsreturn"] if reopened else ["materials96"])
assert runs["materials96"]["canceled"]
assert len(list(output.iterdir())) == 4 + int(reopened)
folder, = output.glob("Materials *")
stills = {"Poster.png","Scene-0001.png","Scene-0002.png","Scene-0003.png"}
assert set(f.name for f in folder.iterdir()) == stills|{"Credits.txt"}
images = {name:picture((folder/name).read_bytes()) for name in stills}
assert close(images["Poster.png"],images["Scene-0002.png"])
assert not close(images["Scene-0001.png"],images["Scene-0003.png"])
credits = (folder/"Credits.txt").read_text("utf8")
for expected in ("Asset credits","Class exercise by Studio 96.","Kokoro-82M","Clock stand","Heart (US)","Michael (US)"):
    assert expected in credits
for private in ("\\Users\\","\\DEV\\","file:","data:image","blob:","takes/"):
    assert private not in credits
selected = stills-{"Scene-0002.png"}
mp4, = output.rglob("Lesson.mp4")
assert (mp4.parent/"Credits.txt").read_text("utf8") == credits
assert set(p.name for p in mp4.parent.glob("*.png")) == selected
for name in selected:
    assert close(images[name],picture((mp4.parent/name).read_bytes()))
moved = qa/f"moved-{materials}"
common = selected|{"lesson.mp4","lesson.html","chapters.txt","storyboard.html","openstage-lesson.json",
                   "Credits.txt","captions.srt","captions.vtt","transcript.txt"}
copies = {}
for path in output.rglob("Lesson.zip"):
    with zipfile.ZipFile(path) as z:
        assert z.testzip() is None
        meta = json.loads(z.read("openstage-lesson.json"))
        editable = "source" in meta
        expected = common|({"source.osexplain"} if editable else set())
        assert len(z.namelist()) == len(expected) and set(z.namelist()) == expected
        key = "collaborator" if editable else "learner"
        assert key not in copies
        copies[key] = {"files":len(expected),"sha256":sha(path)}
        assert meta["poster"] == "Poster.png" and meta["posterScene"] == 2
        assert meta["sceneImages"] == ["Scene-0001.png","Scene-0003.png"]
        assert z.read(meta["credits"]).decode("utf8") == credits
        assert z.read(meta["video"])[4:8] == b"ftyp"
        assert 'src="./lesson.mp4"' in z.read(meta["player"]).decode("utf8")
        for name in selected:
            assert close(images[name],picture(z.read(name)))
        cues = captions(z.read("captions.vtt").decode("utf8"))
        assert len(cues)>1 and cues == captions(z.read("captions.srt").decode("utf8"))
        transcript = z.read("transcript.txt").decode("utf8")
        assert "[00:00:00.000]" in transcript and "Visual:" in transcript
        assert "Maya:" in transcript and "Eli:" in transcript
        if editable:
            assert meta["source"] == "source.osexplain"
            source = model(io.BytesIO(z.read(meta["source"])))
            assert len(source["cards"]) == 3 and len(source["assets"]) >= 3
        for name in sorted(expected):
            put(moved/key/name,z.read(name))
assert set(copies) == {"learner","collaborator"}
if reopened:
    file, = (output/"Projects").glob("*.osexplain")
    reopened_source = model(file)
    for field in ("cards","assets","captions","draft","source"):
        assert source.get(field) == reopened_source.get(field), field
    assert runs["materialsreturn"]["takes"] == [card["take"] for card in source["cards"]]
report = {"qaSha256":build,"practice":times,"readings":checks,"reopenedSource":reopened,
          "images":["1280 × 720",*sorted(stills)],"cancelThenExport":True,"packages":copies}
(base/"review"/"teaching-files.json").write_text(json.dumps(report,indent=2)+"\n","utf8")
print("Checked practice timing, retake, cancellation, draft speech, portable narration and captions.")
print("Verified teaching folder, MP4 and both ZIPs.", copies)
