"""Build the Windows starter set. Keep full authoring resources out of releases."""
from collections import Counter
from pathlib import Path
import shutil
import sys

from kokoro_pack import PACK, STARTER, VOICES, INCLUDED, MODEL, check, sha, verify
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
        dest=STARTER/name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(PACK/name,dest)
    shutil.copytree(PACK/"Previews", STARTER/"Previews")

if __name__=="__main__":
    if sys.argv[1:]==[]:
        stage_kit()
    elif sys.argv[1:]!=["--verify"]:
        raise SystemExit("Expected no arguments or --verify.")
    resources=verify_kit()
    print("Verified 10 installed voices, 28 samples and",len(resources),"files.")
    print("Bytes",sum((STARTER/name).stat().st_size for name in resources))
