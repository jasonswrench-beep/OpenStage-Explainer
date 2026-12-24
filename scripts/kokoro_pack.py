"""Stage the reviewed offline English runtime. No downloads or code execution."""
from pathlib import Path
import hashlib
import json
import os
import shutil
import sys

ROOT = Path(__file__).resolve().parents[1]
PACK = ROOT / "ready" / "Kokoro"
STARTER = ROOT / "ready" / "English96"
VOICES = json.loads((ROOT / "src-tauri/src/kokoro_voices.json").read_text("utf8"))
INCLUDED = json.loads((ROOT / "src-tauri/src/kokoro_starter.json").read_text("utf8"))
REVISION = "f3ff3571791e39611d31c381e3a41a3af07b4987"
MODEL = Path("Voice/huggingface/hub/models--hexgrad--Kokoro-82M/snapshots") / REVISION
CONTENT = "696f5525bc977ebbda393f832e06337bd7d4ef5184603a44903baecc13a908d7"
STARTER_CONTENT = "267df62c92d9e27bf21aaeafb0cac5c320e4de9decc4ae7a847de8c46bb7a50a"
NOTICES = "be3398327d0c2fc5bfe13134798dde4fcb4bfba1e981792e0b33ed51bbec7a68"

def sha(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()

def linked(path):
    # Path.is_junction needs Python 3.12. The release window uses 3.11.
    return path.is_symlink() or bool(getattr(path.lstat(), "st_file_attributes", 0) & 0x400)

def check(value, message):
    if not value:
        raise ValueError(message)

def inventory(folder, starter=False):
    files = {}
    for section in ("Speech", "Voice"):
        base = folder / section
        check(base.is_dir(), f"Missing {section} in {folder}")
        for path, dirs, names in os.walk(base):
            d = Path(path)
            for entry in [d, *(d / n for n in dirs)]:
                check(not linked(entry), f"Unexpected link at {entry}")
            for name in names:
                f = d / name
                check(not f.is_symlink(), f"Unexpected link at {f}")
                files[f.relative_to(folder).as_posix()] = sha(f)
    raw = "".join(h + "  " + n + "\n" for n, h in sorted(files.items())).encode("utf8")
    expected = STARTER_CONTENT if starter else CONTENT
    check(hashlib.sha256(raw).hexdigest() == expected, "Kokoro files differ from the reviewed Windows runtime.")
    check(len(VOICES)==28, "Expected 28 English voices.")
    for key, h in VOICES.items():
        if starter and key not in INCLUDED:
            continue
        check(files.get((MODEL / "voices" / (key + ".pt")).as_posix()) == h, "Voice file mismatch: " + key)
    return files

def credits(source, starter=False):
    check(sha(source) == NOTICES, "Missing or unrecognized notices.")
    entries = json.loads(source.read_text("utf8"))["entries"]
    keep = [d for d in entries if d["role"] in ("Narration", "Speech model")]
    check({"kokoro", "Kokoro-82M", "Python", "torch", "misaki"} <= {d["name"] for d in keep},
          "Missing narration credits.")
    lines = ["OpenStage Explainer • Offline English narration\n",
             "Kokoro-82M v1.0 by hexgrad. https://huggingface.co/hexgrad/Kokoro-82M",
             "OpenStage Avatar modified the English pipeline to use offline dictionary spelling.",
             "The model and its original voice files are unchanged. No network service is required."]
    if starter:
        lines.append("OpenStage Explainer adapts Kokoro model.py and modules.py for a single-sequence "
                     "PyTorch ALBERT inference path. The packaged runtime includes the corresponding source.")
    for row in keep:
        lines.extend(["\n" + "-" * 72, row["name"] + " " + str(row["version"]), row["text"]])
    return ("\n".join(lines) + "\n").encode("utf8")

def verify(folder=PACK, starter=False):
    check(folder.is_dir() and not linked(folder),
          "Stage the offline speech files with scripts/kokoro_pack.py first.")
    entries = inventory(folder, starter)
    for file in ("Notices.json", "Read me.txt"):
        check((folder / file).is_file() and not (folder / file).is_symlink(), f"Missing {file}")
    check((folder / "Read me.txt").read_bytes() == credits(folder / "Notices.json", starter), "Incomplete credits.")
    check({f.name for f in folder.iterdir()} - {"Previews"} == {"Speech", "Voice", "Notices.json", "Read me.txt"},
          "Unexpected files in Kokoro pack.")
    for f in ("Notices.json", "Read me.txt"):
        entries[f] = sha(folder / f)
    return entries

def stage(source):
    check(not PACK.exists(), "ready/Kokoro already exists. Use --verify to check it.")
    files = inventory(source)
    notices = source.parent / "Notices.json"
    notice_text = credits(notices)
    print(f"Staging {len(files)} verified speech files and 28 voices.",flush=True)
    PACK.mkdir(parents=True)
    for path in files:
        dest = PACK / path
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source / path, dest)
    shutil.copyfile(notices, PACK / "Notices.json")
    (PACK / "Read me.txt").write_bytes(notice_text)

if __name__ == "__main__":
    if len(sys.argv)!=2:
        raise SystemExit("Pass the reviewed OpenStage Avatar Runtime folder or --verify.")
    if sys.argv[1]!="--verify":
        stage(Path(sys.argv[1]).resolve(strict=True))
    print("Verified offline speech pack.",len(verify()),"files.")
