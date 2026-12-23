"""Build the Windows starter set. Keep full authoring resources out of releases."""
from collections import Counter
from pathlib import Path
import shutil
import subprocess
import sys

from kokoro_pack import PACK, STARTER, VOICES, INCLUDED, MODEL, check, sha, verify, credits
from kokoro_samples import verify_samples

def verify_kit(folder=STARTER):
    check(Counter(k[:2] for k in INCLUDED) == {"af":4,"am":4,"bf":1,"bm":1},
          "Expected four women and four men from the US and one each from the UK.")
    check(len(set(INCLUDED))==10 and set(INCLUDED)<=set(VOICES) and INCLUDED[0]=="af_heart",
          "Verify the starter selection and default voice.")
    files=verify(folder, starter=True)
    check({p.stem for p in (folder/MODEL/"voices").iterdir()} == set(INCLUDED),
          "Unexpected starter voice.")
    clips=folder/"Previews"
    verify_samples(clips)
    for clip in clips.iterdir():
        files["Previews/"+clip.name]=sha(clip)
    return files

OMIT = ("curated_tokenizers", "curated_transformers", "spacy_curated_transformers", "transformers")


def adapt_inference():
    # The pinned English model needs neither distributed training support nor
    # spaCy's optional transformer plugin. Preserve the upstream model weights.
    folder = STARTER / "Voice/site-packages/kokoro"
    for name in ("modules.py", "model.py"):
        path = folder / name
        data = path.read_bytes()
        original = b"from transformers import Albert"
        check(data.count(original) == 1, "Review Kokoro import in " + name)
        path.write_bytes(data.replace(original, b"from .offline_albert import Albert"))
    source = Path(__file__).with_name("kokoro_albert.py").read_bytes().replace(b"\r\n", b"\n")
    (folder / "offline_albert.py").write_bytes(source)
    (STARTER / "Read me.txt").write_bytes(credits(STARTER / "Notices.json", True))
    subprocess.run([str(STARTER / "Speech/python.exe"), "-I", "-B", "-W", "ignore::SyntaxWarning",
                    str(Path(__file__).with_name("kokoro_compile.py").resolve())], check=True)


def stage_kit():
    check(not STARTER.exists(), "Starter directory already exists. Run with --verify.")
    files=verify()
    verify_samples()
    STARTER.mkdir()
    for name in files:
        # Header files are for building C++ extensions, not CPU narration.
        if name.startswith("Voice/site-packages/torch/include/"):
            continue
        if name.startswith((MODEL/"voices").as_posix()+"/") and Path(name).stem not in INCLUDED:
            continue
        if name.startswith("Voice/site-packages/") and name.split("/")[2].startswith(OMIT):
            continue
        dest=STARTER/name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(PACK/name,dest)
    shutil.copytree(PACK/"Previews", STARTER/"Previews")
    adapt_inference()

if __name__=="__main__":
    if sys.argv[1:]==[]:
        stage_kit()
    elif sys.argv[1:]!=["--verify"]:
        raise SystemExit("Expected no arguments or --verify.")
    resources=verify_kit()
    print("Verified 10 installed voices, 28 samples and",len(resources),"files.")
    print("Bytes",sum((STARTER/name).stat().st_size for name in resources))
