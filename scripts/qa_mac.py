"""Run the editor's own tests in a test build on a Mac: python3 scripts/qa_mac.py TRIAL STEP [STEP ...]

The steps of one trial share a folder under qa/, laid out like an app, so later steps see what earlier ones saved.
"""
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / "qa" / ("mac-" + "".join(sys.argv[1:2])) / "Contents"
PROGRAM = RUN / "MacOS/OpenStage-Test"
DATA = RUN / "MacOS/Explainer Data"
RESOURCES = RUN / "Resources"


def prepare():
    (DATA / "inputs").mkdir(parents=True, exist_ok=True)
    if PROGRAM.exists():
        return
    shutil.copy2(ROOT / "qa/OpenStage-Test", PROGRAM)
    (RESOURCES / "Examples").mkdir(parents=True)
    shutil.copy(ROOT / "dist/lesson.txt", RESOURCES / "Examples/Lesson.txt")
    shutil.copy(ROOT / "tools/video-check/output/Check a video.html", RESOURCES)
    shutil.copy(ROOT / "docs/Quick-start-mac.txt", RESOURCES / "Quick start.txt")
    shutil.copy(ROOT / "docs/Local-data-mac.txt", RESOURCES / "Local data.txt")
    (RESOURCES / "Kokoro").symlink_to(ROOT / "ready/Mac")
    for name in ("Olive-cover", "Active-listening", "Look-at-the-speaker", "Face-the-speaker"):
        shutil.copy(ROOT / f"fixtures/{name}.osexplain", DATA / "inputs")


def step(name):
    env = dict(os.environ)
    if name == "kokoro":
        from mac_app import voice_file
        shutil.copy(voice_file("voices/bf_lily.pt"), DATA / "inputs")
    if name == "kokorosaved":
        saved = list((DATA / "Exports/Projects").glob("*.osexplain"))
        assert len(saved) == 1, saved
        shutil.copy(saved[0], DATA / "inputs/Performance.osexplain")
        env["OPENSTAGE_AVATAR_RUNTIME"] = "no-voice-pack"
    log = DATA / "qa.jsonl"
    seen = len(log.read_text("utf8").splitlines()) if log.exists() else 0
    process = subprocess.Popen([PROGRAM, "--portable", "--check=" + name], cwd=RUN / "MacOS", env=env)
    end = time.monotonic() + 900
    rows = []
    while True:
        code = process.poll()
        if log.exists():
            rows = log.read_text("utf8").splitlines()
            for row in rows[seen:]:
                print(row[:1500], flush=True)
            seen = len(rows)
        if code is not None:
            break
        if time.monotonic() > end:
            process.kill()
            raise SystemExit(name + " took too long.")
        time.sleep(1)
    last = json.loads(rows[-1]) if rows else {}
    if name == "close":
        kept = [p for p in (DATA / "projects").glob("*/*.osexplain") if "Keep the shoulder steady. Leave the hand relaxed." in p.read_text("utf8")]
        if code or not last.get("closing") or not kept:
            raise SystemExit("The script was not saved before closing.")
    elif code or not last.get("done") or last.get("step") != name:
        raise SystemExit(f"{name} failed with exit code {code}.")
    print("Passed", name, flush=True)


if __name__ == "__main__":
    prepare()
    for name in sys.argv[2:]:
        step(name)
