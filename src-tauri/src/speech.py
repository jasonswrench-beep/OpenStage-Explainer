"""Offline CPU synthesis. The parent supplies the built-in voice checksums."""
import os, sys, json, struct, io, wave, hashlib, warnings
from pathlib import Path

out = sys.stdout.buffer
sys.stdout = sys.stderr
warnings.filterwarnings("ignore")
base = Path(sys.executable).resolve().parent.parent / "Voice"
os.environ.update(HF_HOME=str(base/"huggingface"), HF_HUB_OFFLINE="1",
                  TRANSFORMERS_OFFLINE="1", HF_HUB_DISABLE_TELEMETRY="1",
                  OMP_NUM_THREADS="2", MKL_NUM_THREADS="2", OPENBLAS_NUM_THREADS="1",
                  TOKENIZERS_PARALLELISM="false", CUDA_VISIBLE_DEVICES="-1")
import tempfile
cache = Path(tempfile.gettempdir())/"OpenStageExplainer"/"Speech"
for key, name in [("TORCHINDUCTOR_CACHE_DIR","Inductor"),("TORCH_HOME","Torch"),("TRITON_CACHE_DIR","Triton")]:
    os.environ[key] = str(cache/name)
import numpy as np
import torch
from kokoro import KPipeline
from kokoro.model import KModel
torch.set_num_threads(2)
torch.set_num_interop_threads(1)
folder = base/"huggingface/hub/models--hexgrad--Kokoro-82M/snapshots/f3ff3571791e39611d31c381e3a41a3af07b4987"
def checked(name, digest):
    path = folder/name
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError("Voice pack mismatch")
    return str(path)

repo = "hexgrad/Kokoro-82M"
model = KModel(repo_id=repo,
    config=checked("config.json","5abb01e2403b072bf03d04fde160443e209d7a0dad49a423be15196b9b43c17f"),
    model=checked("kokoro-v1_0.pth","496dba118d1a58f5f3db2efc88dbdc216e0483fc89fe6e47ee1f2c53f18ad1e4")).eval()
voice_hashes = json.loads(sys.argv[1])
extra = Path(sys.argv[2]) if len(sys.argv) == 3 else None
pipelines = {}

def pipeline(voice):
    # Share the neural model, but let British and American English use their
    # own pronunciation dictionaries. Only load the chosen voice embedding.
    language = voice[0]
    if language not in pipelines:
        pipelines[language] = KPipeline(lang_code=language, repo_id=repo,
                                        device="cpu", model=model)
    pipe = pipelines[language]
    if voice not in pipe.voices:
        path = folder/"voices"/(voice+".pt")
        if not path.is_file() and extra is not None:
            path = extra/(voice+".pt")
        # Hash the exact bytes we will load, including added voices. A file
        # changed after import never reaches the tensor deserializer.
        with path.open("rb") as f:
            data = f.read(540001)
        if len(data)>540000 or hashlib.sha256(data).hexdigest() != voice_hashes[voice]:
            raise ValueError("Voice file mismatch")
        pipe.voices[voice] = torch.load(io.BytesIO(data), map_location="cpu", weights_only=True)
    return pipe

@torch.inference_mode()
def speak(text, voice, pace):
    if voice not in voice_hashes or voice[0] not in ("a","b") or not 0.75 <= pace <= 1.25:
        raise ValueError("Unknown voice or speed")
    pipe = pipeline(voice)
    torch.manual_seed(74)
    audio = [r.audio.detach().cpu().numpy().flatten() for r in
             pipe(text, voice=voice, speed=0.95*pace, split_pattern=None)]
    samples = np.concatenate(audio)
    if not 1000 <= len(samples) <= 120*24000:
        raise ValueError("Bad audio length")
    buf = io.BytesIO()
    with wave.open(buf,"wb") as w:
        w.setparams((1,2,24000,0,"NONE","not compressed"))
        w.writeframes(np.rint(np.clip(samples,-1,1)*32767).astype("<i2").tobytes())
    return buf.getvalue()

for line in sys.stdin.buffer:
    try:
        data = speak(*json.loads(line))
    except Exception:
        data = b""
    out.write(struct.pack("<I", len(data)))
    out.write(data)
    out.flush()
