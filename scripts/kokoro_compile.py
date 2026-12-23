"""Build reproducible, source-checked caches with the pinned embedded Python.

Only called at packaging time. All source files are included. Use relative
filenames so none of the developer's machine paths are shipped in tracebacks.
"""
from pathlib import Path
import py_compile
import sys

PACKAGES = set("""
    kokoro torch numpy thinc spacy pydantic misaki srsly filelock rich
    urllib3 weasel typer httpx httpx2 requests loguru jinja2 yaml num2words
    huggingface_hub packaging tqdm confection attr wasabi click
""".split())
SKIP = {"test", "tests", "testing", "examples", "benchmarks", "include"}


def selected(rel):
    if rel.parts[0] not in PACKAGES or SKIP.intersection(rel.parts):
        return False
    if rel.parts[0] == "torch" and len(rel.parts) > 1:
        if rel.parts[1] in {"_inductor", "_dynamo", "onnx", "_vendor", "_numpy"}:
            return False
        if rel.parts[1] == "distributed" and len(rel.parts) > 3:
            return False
    return True


if __name__ == "__main__":
    root = Path(sys.executable).resolve().parent.parent
    if sys.version_info[:2] != (3, 12) or not sys.flags.isolated:
        raise SystemExit("Use the embedded Windows Python with -I.")
    site = root / "Voice/site-packages"
    for source in sorted(site.rglob("*.py")):
        rel = source.relative_to(site)
        if selected(rel):
            py_compile.compile(str(source), dfile=rel.as_posix(), doraise=True,
                               invalidation_mode=py_compile.PycInvalidationMode.CHECKED_HASH)
