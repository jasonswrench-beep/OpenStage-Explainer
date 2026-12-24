"""Build OpenStage Explainer for Apple silicon Macs. Runs on a Mac (.github/workflows/mac.yml, docs/Mac.md).

  python3 scripts/mac_app.py kit              make the voice kit in ready/Mac and ask it to speak
  python3 scripts/mac_app.py bundle           an unsigned app, to check that it can be put together
  python3 scripts/mac_app.py bundle --sign    sign every program, then make the notarized app and its .dmg

Everything downloaded is one fixed file with a known SHA-256.
"""
from concurrent.futures import ThreadPoolExecutor
from email.parser import Parser
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import struct
import subprocess
import sys
import tarfile
import time
import urllib.parse
import urllib.request

from kokoro_pack import INCLUDED, REVISION, VOICES, check, sha
from kokoro_samples import LINE, measurements, verify_samples, worker

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT / "ready/Mac"
CACHE = ROOT / "ready/mac-downloads"
SPEECH = KIT / "Speech"
SITE = SPEECH / "Voice/site-packages"
MODEL = SPEECH / "Voice/huggingface/hub/models--hexgrad--Kokoro-82M/snapshots" / REVISION
TAURI = ROOT / "src-tauri"
BUNDLE = TAURI / "target/release/bundle"
NAME = "OpenStage Explainer"
# CPython made to travel inside a program, the same file OpenStage Author uses.
PYTHON = "3.12.16"
PYTHON_URL = ("https://github.com/astral-sh/python-build-standalone/releases/download/20261201/"
              "cpython-3.12.16%2B20261201-aarch64-apple-darwin-install_only.tar.gz")
PYTHON_SHA = "0e261d16dc690890b864c7e4895dd353b2b90d53177822ad3c16c5949e1417c2"
MODEL_FILES = {"config.json": "5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f",
               "kokoro-v1_0.pth": "496dba118d1a58f5f3db2efc88dbdc216e0483fc89fe6e47ee1f2c53f18ad1e4"}
# Kokoro 0.9.4 as published, before the offline changes.
PIPELINE = "09da32aab781f7a163cbf9f6e379d53db40957cbbab50bc26a21c8440c0eabd6"
MACHO = {b"\xcf\xfa\xed\xfe", b"\xce\xfa\xed\xfe", b"\xca\xfe\xba\xbe", b"\xbe\xba\xfe\xca"}


def run(*args, **more):
    print("+", " ".join(str(a) for a in args)[:240], flush=True)
    return subprocess.run([str(a) for a in args], check=True, **more)


def fetch(url, digest, name):
    path = CACHE / name
    if not path.is_file() or sha(path) != digest:
        CACHE.mkdir(parents=True, exist_ok=True)
        for attempt in range(3):
            try:
                with urllib.request.urlopen(url, timeout=120) as page, path.open("wb") as out:
                    shutil.copyfileobj(page, out)
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(5 * (attempt + 1))
        check(sha(path) == digest, "Unexpected download: " + name)
    return path


def voice_file(name):
    digest = MODEL_FILES.get(name) or VOICES[Path(name).stem]
    return fetch(f"https://huggingface.co/hexgrad/Kokoro-82M/resolve/{REVISION}/" + urllib.parse.quote(name),
                 digest, Path(name).name)


def clean_env():
    env = {k: v for k, v in os.environ.items() if not k.startswith(("PYTHON", "PIP_", "APPLE_"))}
    return env | {"PYTHONNOUSERSITE": "1", "PIP_DISABLE_PIP_VERSION_CHECK": "1", "PIP_NO_CACHE_DIR": "1"}


def remove(path):
    if path.is_dir() and not path.is_symlink():
        shutil.rmtree(path)
    elif path.is_symlink() or path.exists():
        path.unlink()


def stage_python():
    archive = fetch(PYTHON_URL, PYTHON_SHA, "python.tar.gz")
    with tarfile.open(archive) as t:
        t.extractall(KIT, filter="tar")
    (KIT / "python").rename(SPEECH)
    program = SPEECH / "bin/python3.12"
    run(program, "-I", "-m", "pip", "install", "--quiet", "--only-binary=:all:", "--require-hashes", "--no-deps", "--no-compile",
        "--target", SITE, "-r", ROOT / "scripts/voice-requirements-mac.txt", env=clean_env())
    # Leave out what narration never uses: pip, tests, the window toolkit and files for building extensions.
    lib = SPEECH / "lib"
    std = lib / "python3.12"
    for name in ("test", "idlelib", "tkinter", "turtledemo", "ensurepip", "lib2to3"):
        remove(std / name)
    for path in [*std.glob("config-*"), *std.glob("lib-dynload/_tkinter*"), *(std / "site-packages").iterdir(),
                 *(p for n in ("tcl", "tk", "itcl", "thread", "libtcl", "libtk", "pkgconfig") for p in lib.glob(n + "*")),
                 SPEECH / "include", SPEECH / "share", SITE / "bin", SITE / "torch/include",
                 *(p for p in (SPEECH / "bin").iterdir() if p != program)]:
        remove(path)
    (std / "site-packages/voice.pth").write_text("../../../Voice/site-packages\n")
    for path in sorted(KIT.rglob("*"), reverse=True):
        if path.is_symlink():
            target = path.resolve()
            path.unlink()
            if target.is_file():
                shutil.copy2(target, path)
    for path in list(KIT.rglob("__pycache__")):
        remove(path)
    return program


def adapt():
    # The same offline changes as the reviewed Windows kit: spell unknown words, and one small ALBERT module.
    folder = SITE / "kokoro"
    check(sha(folder / "pipeline.py") == PIPELINE, "Review the new Kokoro pipeline.")
    shutil.copyfile(ROOT / "voices/kokoro_pipeline.py", folder / "pipeline.py")
    for name in ("modules.py", "model.py"):
        data = (folder / name).read_bytes()
        check(data.count(b"from transformers import Albert") == 1, "Review the Kokoro import in " + name)
        (folder / name).write_bytes(data.replace(b"from transformers import Albert", b"from .offline_albert import Albert"))
    (folder / "offline_albert.py").write_bytes((ROOT / "scripts/kokoro_albert.py").read_bytes().replace(b"\r\n", b"\n"))
    espeak = SITE / "misaki/espeak.py"  # It only drives eSpeak, which is not included.
    if espeak.exists():
        espeak.unlink()


def notices():
    apache = next((SITE / "kokoro-0.9.4.dist-info").rglob("LICENSE*")).read_text("utf8")
    parts = [NAME + " • Offline English narration\n",
             "Kokoro-82M v1.0 by hexgrad. https://huggingface.co/hexgrad/Kokoro-82M",
             "OpenStage modified the English pipeline to use offline dictionary spelling, and Kokoro model.py and modules.py for a",
             "single-sequence PyTorch ALBERT inference path. The app includes the corresponding source.",
             "The model and its original voice files are unchanged. No network service is required."]

    def add(title, text):
        parts.extend(["\n" + "-" * 72, title, text.strip()])

    add("Kokoro-82M " + REVISION[:12], apache)
    add("Python " + PYTHON, (SPEECH / "lib/python3.12/LICENSE.txt").read_text("utf8"))
    for folder in sorted(SITE.glob("*.dist-info")):
        info = Parser().parsestr((folder / "METADATA").read_text("utf8"))
        said = info.get("License-Expression") or info.get("License") or ""
        check(not re.search(r"(?<!L)(?<!Lesser )\bA?GPL|GNU General Public", said), "GPL package: " + info["Name"])
        texts = [f.read_text("utf8", "replace") for f in sorted(folder.rglob("*"))
                 if f.is_file() and re.search("licen|copying|notice|authors", f.name, re.I)]
        if not texts:
            check(info["Name"] == "tokenizers", "No license text for " + info["Name"])
            texts = [apache]
        add(info["Name"] + " " + info["Version"], "\n\n".join(texts))
    (KIT / "Read me.txt").write_text("\n".join(parts) + "\n", "utf8")


def speak(kit, voices):
    """Ask a kit's own worker to read the audition line. Returns the time it took."""
    folder = kit / "Speech"
    before = {p for p in kit.rglob("*")}
    started = time.monotonic()
    with subprocess.Popen([folder / "bin/python3.12", "-I", "-B", "-u", "-c", worker(), json.dumps(VOICES)], cwd=folder,
                          stdin=subprocess.PIPE, stdout=subprocess.PIPE, env=clean_env()) as process:
        for voice in voices:
            process.stdin.write((json.dumps([LINE, voice, 1]) + "\n").encode("utf8"))
            process.stdin.flush()
            head = process.stdout.read(4)
            check(len(head) == 4, "The voice engine did not start.")
            size = struct.unpack("<I", head)[0]
            check(44 < size < 540000, "The voice engine could not read with " + voice)
            print(voice, measurements(process.stdout.read(size)), flush=True)
        process.stdin.close()
    check(process.returncode == 0, "The voice engine stopped with a problem.")
    check({p for p in kit.rglob("*")} == before, "Speaking changed the files in the kit.")
    print("Spoke in", round(time.monotonic() - started, 1), "seconds.")


def programs(folder):
    def macho(path):
        with path.open("rb") as f:
            return f.read(4) in MACHO
    return sorted(p for p in Path(folder).rglob("*") if p.is_file() and not p.is_symlink() and macho(p))


def kit():
    check(not KIT.exists(), "ready/Mac is already there. Remove it to make it again.")
    KIT.mkdir(parents=True)
    program = stage_python()
    adapt()
    for name in [*MODEL_FILES, *(f"voices/{v}.pt" for v in INCLUDED)]:
        (MODEL / name).parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(voice_file(name), MODEL / name)
    shutil.copytree(ROOT / "voices/previews", KIT / "Previews")
    verify_samples(KIT / "Previews")
    notices()
    run(program, "-I", "-B", "-W", "ignore::SyntaxWarning", ROOT / "scripts/kokoro_compile.py", env=clean_env())
    found = programs(KIT)
    for path in found:
        kinds = subprocess.run(["lipo", "-archs", path], capture_output=True, text=True).stdout.split()
        check("arm64" in kinds, f"Not for Apple silicon: {path}")
    speak(KIT, ["af_heart", "bm_george"])
    files = [p for p in KIT.rglob("*") if p.is_file()]
    print(len(files), "files,", sum(p.stat().st_size for p in files) // 1_000_000, "MB,", len(found), "programs and libraries.")


def sign_kit(identity):
    found = sorted(programs(KIT), key=lambda p: -len(p.parts))
    python = SPEECH / "bin/python3.12"

    def sign(path):
        args = ["codesign", "--force", "--options", "runtime", "--timestamp", "--sign", identity]
        if path == python:
            args += ["--entitlements", str(TAURI / "mac/Voice.entitlements.plist")]
        for attempt in range(4):
            done = subprocess.run([*args, str(path)], capture_output=True, text=True)
            if done.returncode == 0:
                return
            time.sleep(3 * (attempt + 1))
        raise SystemExit(f"Could not sign {path}: {done.stderr}")

    with ThreadPoolExecutor(4) as pool:
        list(pool.map(sign, found))
    print("Signed", len(found), "programs in the voice kit.", flush=True)


def check_app(app, signed):
    contents = app / "Contents"
    resources = contents / "Resources"
    for name in ("Kokoro/Read me.txt", "Kokoro/Speech/bin/python3.12", "Check a video.html", "Quick start.txt", "Local data.txt",
                 "Examples/Lesson.txt", "Examples/Olive/First-draft.osexplain", "Licenses/OpenStage.txt", "Licenses/Mediabunny.txt"):
        check((resources / name).is_file(), "Missing from the app: " + name)
    check(not (resources / "Laptop test.txt").exists(), "A Windows guide is in the app.")
    info = json.loads(run("plutil", "-convert", "json", "-o", "-", contents / "Info.plist", capture_output=True, text=True).stdout)
    version = json.loads((ROOT / "package.json").read_text("utf8"))["version"]
    check(info["CFBundleShortVersionString"] == version and info["CFBundleIdentifier"] == "com.openstageauthor.explainer"
          and info["LSMinimumSystemVersion"] == "13.3" and "NSMicrophoneUsageDescription" in info, f"Unexpected Info.plist: {info}")
    source = {p.relative_to(KIT): sha(p) for p in KIT.rglob("*") if p.is_file()}
    copied = {p.relative_to(resources / "Kokoro"): sha(p) for p in (resources / "Kokoro").rglob("*") if p.is_file()}
    check(source == copied, "The voice kit in the app is not the one that was checked.")
    if signed:
        run("codesign", "--verify", "--deep", "--strict", app)
        for path in programs(contents):
            said = subprocess.run(["codesign", "-dv", "--verbose=2", path], capture_output=True, text=True).stderr
            check("Authority=Developer ID Application" in said and "Timestamp=" in said and "runtime" in said, f"Not signed fully: {path}")
        run("xcrun", "stapler", "validate", app)
        run("spctl", "--assess", "--type", "execute", "--verbose=2", app)
    speak(resources / "Kokoro", ["am_michael"])
    # Open the finished app the way a person does, and see that it stays open and makes its library.
    library = Path.home() / "Library/Application Support/OpenStage/Explainer/Library/projects/listen-01/listen.osexplain"
    check(not library.exists(), "This Mac already has an Explainer library. Not touching it.")
    run("open", "-n", app)
    program = str(contents / "MacOS/openstage-explainer")
    time.sleep(20)
    alive = subprocess.run(["pgrep", "-f", program], capture_output=True, text=True).stdout.split()
    check(alive and library.is_file(), "The app did not stay open.")
    subprocess.run(["osascript", "-e", f'tell application "{app}" to quit'], timeout=60)
    time.sleep(8)
    print("Open after Quit:", subprocess.run(["pgrep", "-fl", str(app)], capture_output=True, text=True).stdout or "nothing")
    subprocess.run(["pkill", "-f", program])
    if signed:
        run("codesign", "--verify", "--deep", "--strict", app)


def bundle(signed):
    identity = os.environ.get("APPLE_SIGNING_IDENTITY", "")
    check(identity or not signed, "APPLE_SIGNING_IDENTITY is not set.")
    if signed:
        sign_kit(identity)
    config = ROOT / "review/mac.conf.json"
    config.parent.mkdir(exist_ok=True)
    config.write_text(json.dumps({"bundle": {"resources": {"../ready/Mac/": "Kokoro/"}}}))
    run(ROOT / "node_modules/.bin/tauri", "bundle", "--ci", "--config", config,
        "--bundles", *(["app,dmg"] if signed else ["app", "--no-sign"]), cwd=ROOT)
    check_app(BUNDLE / "macos" / (NAME + ".app"), signed)


if __name__ == "__main__":
    if sys.platform != "darwin":
        raise SystemExit("Run this on a Mac. GitHub's Mac does it in .github/workflows/mac.yml.")
    if sys.argv[1:] == ["kit"]:
        kit()
    elif sys.argv[1:] in (["bundle"], ["bundle", "--sign"]):
        bundle("--sign" in sys.argv)
    else:
        raise SystemExit(__doc__)
