"""Compare the optimized Windows runtime with the reviewed full CPU pack on this computer."""
import hashlib
import io
import json
import struct
import subprocess
import time
import wave

from kokoro_pack import INCLUDED, MODEL, PACK, ROOT, STARTER, VOICES, check, verify
from kokoro_kit import verify_kit
from kokoro_samples import LINE, measurements, verify_samples, worker, worker_hash


def render(folder, cases):
    # Optional voices use the ordinary additional-voice path and digest checks.
    # Only the reviewed packs and the fixed synthetic lines below are used.
    run = folder / "Speech"
    args = [str(run/"python.exe"), "-I", "-B", "-u", "-c", worker(), json.dumps(VOICES)]
    if folder == STARTER:
        args.append(str(PACK/MODEL/"voices"))
    payload = b"".join((json.dumps(case)+"\n").encode("utf8") for case in cases)
    start = time.monotonic()
    result = subprocess.run(args, cwd=run, input=payload, capture_output=True, timeout=900, check=True)
    elapsed = round(time.monotonic()-start, 3)
    stream = io.BytesIO(result.stdout)
    samples = []
    for text, voice, pace in cases:
        header = stream.read(4)
        check(len(header) == 4, "No output for "+voice)
        size = struct.unpack("<I", header)[0]
        check(44 < size <= 6_000_000, "Invalid speech size for "+voice)
        data = stream.read(size)
        check(len(data) == size, "Incomplete speech for "+voice)
        with wave.open(io.BytesIO(data)) as w:
            check((w.getnchannels(), w.getframerate(), w.getsampwidth()) == (1, 24000, 2), "Incorrect WAV")
            check(w.getnframes() > 2400, "Short WAV")
        if text == LINE:
            measurements(data)
        samples.append(hashlib.sha256(data).hexdigest())
    check(stream.read(1) == b"", "Unexpected additional worker output")
    return samples, elapsed


def main():
    verify()
    verify_kit()
    preview = verify_samples(STARTER/"Previews")
    cases = [(LINE, name, 1.0) for name in VOICES]
    cases.extend([
        ("Cue dee ay.", "af_heart", 1.0),
        ("Let's try a different approach today.", "af_heart", .85),
        ("Take the lift to the third floor. Look for the sign marked Room 312.", "bm_george", 1.15),
        ("At eleven thirty, bring the second chart to the learning centre.", "bf_emma", 1.0),
        ("Start by checking the labels. Next, review each example carefully before recording your answer.", "am_michael", 1.0),
        ("How should the two teams share their work?", "bf_lily", .85),
    ])
    reference, original_time = render(PACK, cases)
    candidate, optimized_time = render(STARTER, cases)
    rows = []
    for (text, name, pace), before, after in zip(cases, reference, candidate, strict=True):
        item = dict(voice=name, included=name in INCLUDED, pace=pace, sha256=after, sameWave=after == before)
        if text == LINE:
            item["samePreview"] = after == preview["voices"][name]["sha256"]
        rows.append(item)
    report = dict(worker=worker_hash(), voices=len(VOICES), originalSeconds=original_time,
                  optimizedSeconds=optimized_time, cases=rows)
    (ROOT/"review").mkdir(exist_ok=True)
    (ROOT/"review/kokoro-comparison.json").write_text(json.dumps(report, indent=2)+"\n", "utf8")
    check(len(VOICES) == 28 and all(row["sameWave"] for row in rows),
          "Speech differs from the full runtime. Review kokoro-comparison.json before using this kit.")
    print(len(cases), "identical WAV comparisons including", len(VOICES), "English voices.")
    print(sum(row.get("samePreview", False) for row in rows), "match the packaged preview bytes on this hardware.")


if __name__ == "__main__":
    main()
