import tempfile
import os
"""Generate narration audio for every lesson, in course order.
One .m4a per lesson (chapters joined with short gaps) + manifest with chapter start/duration.
Resume-safe: lessons already in the manifest are skipped."""
import json, os, subprocess, sys, time
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio")
VOICE = "af_heart"
GAP = 0.35  # seconds of silence after each chapter
k = Kokoro(os.environ.get("KOKORO_MODEL", "kokoro-v1.0.int8.onnx"), os.environ.get("KOKORO_VOICES", "voices-v1.0.bin"))
scripts = json.load(open(f"{D}/scripts.json"))
mpath = f"{D}/manifest.json"
man = json.load(open(mpath)) if os.path.exists(mpath) else {}
only = sys.argv[1].split(",") if len(sys.argv) > 1 else None

for L in scripts:
    lid = L["id"]
    if only and lid not in only:
        continue
    # already recorded: skip unless asked by name or the mp3 went missing
    if lid in man and os.path.exists(f"{D}/{lid}.mp3") and not only:
        continue
    t0 = time.time(); parts = []; ch = []; pos = 0.0; sr = 24000
    for text in L["ch"]:
        text = (text or "").strip() or "."
        s, sr = k.create(text, voice=VOICE, speed=1.0, lang="en-us")
        s = np.concatenate([s, np.zeros(int(GAP * sr), dtype=s.dtype)])
        ch.append([round(pos, 3), round(len(s) / sr, 3)]); pos += len(s) / sr; parts.append(s)
    fd, wav = tempfile.mkstemp(suffix=".wav"); os.close(fd); sf.write(wav, np.concatenate(parts), sr)
    out = f"{D}/{lid}.mp3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-ac", "1", "-c:a", "libmp3lame", "-b:a", "48k", out], check=True)
    os.remove(wav)
    man[lid] = {"v": VOICE, "ch": ch, "total": round(pos, 3)}
    json.dump(man, open(mpath + ".tmp", "w")); os.replace(mpath + ".tmp", mpath)
    print(f"{len(man)}/{len(scripts)} {lid} {round(pos)}s audio in {round(time.time()-t0)}s", flush=True)
print("DONE", len(man))
