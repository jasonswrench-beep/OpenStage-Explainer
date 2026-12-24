"""Sign the programs of a tagged release before Setup is made. Run through build-windows.ps1 -Package -Sign.

  python scripts/sign-release.py SIGNER       SIGNER is tools/sign_windows.py, the same signer as OpenStage Author, which holds the account rules
  python scripts/sign-release.py --check SIGNER SETUP     check a finished setup

The voice files are signed in a copy, so the reviewed set stays as it was. Files their makers signed keep those signatures.
With OPENSTAGE_SIGN_DRY_RUN=1 every step runs but nothing is signed.
"""
import importlib.util
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
KIT = ROOT/"ready/English96"
SIGNED = ROOT/"ready/Signed"
PROGRAM = ROOT/"src-tauri/target/release/openstage-explainer.exe"
NAME = "OpenStage Explainer"


def git(*args):
    return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True, encoding="utf8").stdout.strip()


def check_tag(version):
    # Each release tag has to name the exact commit the signed build came from.
    if git("status", "--porcelain"):
        raise SystemExit("Not signing. There are uncommitted changes.")
    if git("describe", "--exact-match", "--tags", "HEAD") != "v"+version:
        raise SystemExit("Not signing. This commit is not tagged v"+version+".")


def signer(path):
    spec = importlib.util.spec_from_file_location("sign_windows", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def problems(tool, files):
    publisher = os.environ.get("OPENSTAGE_SIGN_PUBLISHER")
    ours = {str(PROGRAM.resolve())}
    return [(row["path"], why) for row in tool.signatures(files)
            if (why := tool.problem(row, publisher if row["path"] in ours else None))]


def main(argv):
    if argv[:1] == ["--check"]:
        tool = signer(argv[1])
        row = tool.signatures([argv[2]])[0]
        why = None if tool.dry_run() else tool.problem(row, os.environ.get("OPENSTAGE_SIGN_PUBLISHER"))
        if why:
            raise SystemExit("Setup is "+why)
        print("Setup signature:", "not checked in a rehearsal" if tool.dry_run() else row["signer"])
        return
    path = Path(argv[0]).resolve()
    tool = signer(path)
    check_tag(json.loads((ROOT/"package.json").read_text("utf8"))["version"])
    if not tool.dry_run():
        ok, lines = tool.ready()
        print("\n".join(lines))
        if not ok or not os.environ.get("OPENSTAGE_SIGN_PUBLISHER"):
            raise SystemExit("Not signing. The signing account is not ready, or OPENSTAGE_SIGN_PUBLISHER is not set.")
    if SIGNED.exists():
        shutil.rmtree(SIGNED)
    shutil.copytree(KIT, SIGNED)
    files = [PROGRAM, *sorted(p for p in SIGNED.rglob("*") if p.suffix.lower() in tool.PROGRAM_FILES)]
    unsigned = [Path(row["path"]) for row in tool.signatures(files) if row["status"] != "Valid"]
    print(len(files), "programs,", len(unsigned), "to sign. The rest keep their makers' signatures.", flush=True)
    kit, library, account = tool.find_signtool(), tool.find_dlib(), tool.write_metadata()
    for i, item in enumerate(unsigned, 1):
        said = tool.sign_one(item, kit, library, account, NAME, os.environ.get("OPENSTAGE_SIGN_PUBLISHER"))
        print(f"{i}/{len(unsigned)} {item.name}: {said}", flush=True)
    if not tool.dry_run() and (left := problems(tool, files)):
        raise SystemExit("\n".join(f"{item}: {why}" for item, why in left))
    # Tauri signs its plugins, the uninstaller and Setup with the same script.
    config = {"bundle": {"resources": {"../ready/Signed/": "Kokoro/"}, "windows": {"signCommand": {
        "cmd": sys.executable, "args": [str(path), "--description", NAME, "%1"]}}}}
    (ROOT/"review/signing.conf.json").write_text(json.dumps(config, indent=2)+"\n", encoding="utf8")


if __name__ == "__main__":
    main(sys.argv[1:])
