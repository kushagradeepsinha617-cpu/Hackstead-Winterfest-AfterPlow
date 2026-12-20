import json
import re
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

# Silence between cues allows the viewer to see each change before the next line.
out = Path("artifacts")
out.mkdir(exist_ok=True)
model = Kokoro("kokoro-v1.0.onnx", "voices-v1.0.bin")
script = json.loads(Path("demo/script.json").read_text(encoding="utf-8"))
spoken = {"8:10": "eight ten", "8:15": "eight fifteen", "8:25": "eight twenty-five",
          "8:40": "eight forty", "AfterPlow": "After Plow", "Vite": "Veet",
          "OpenAI": "Open A I", "TypeScript": "Type Script"}
audio = []
rate = 24000
for part in script:
    phrase = part["caption"]
    for key, value in spoken.items():
        phrase = phrase.replace(key, value)
    phrase = re.sub(r"schedule A\b", "schedule Ay", phrase, flags=re.I)
    wave, sr = model.create(phrase, voice="af_heart", speed=1.0, lang="en-us")
    assert sr == rate
    audio.append(wave)
    print(part["cue"], round(len(wave) / rate, 2), flush=True)

# Fit the narration and caption breaks to a four-minute walkthrough.
# Preserve the original pitch with FFmpeg's tempo filter.
pauses = len(script) * 1.25
tempo = sum(map(len, audio)) / rate / (235 - pauses)
tempo = max(.93, min(1.12, tempo))
track = []
cursor = 0
for part, wave in zip(script, audio):
    part["start"] = round(cursor / rate / tempo, 3)
    before = np.zeros(round(.55 * rate * tempo))
    after = np.zeros(round(.70 * rate * tempo))
    track.extend([before, wave, after])
    cursor += len(before) + len(wave) + len(after)
    part["end"] = round(cursor / rate / tempo, 3)

assert 180 <= script[-1]["end"] <= 295
print("Duration in seconds", script[-1]["end"], "tempo", tempo)
sf.write(out / "raw.wav", np.concatenate(track), rate)
(out / "timing.json").write_text(json.dumps(script), encoding="utf-8")
(out / "tempo.txt").write_text(str(tempo))
