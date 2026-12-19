"""Runs INSIDE the warm Daytona ML sandbox. Scores whether a voice clip is AI-generated.
Usage: python3 deepfake.py <wav>. Prints {"synthetic": 0..1, "label": ..., "model": ...}."""
import json, sys, wave
import numpy as np
from transformers import pipeline

MODEL = "MelodyMachine/Deepfake-audio-detection-V2"
with wave.open(sys.argv[1], "rb") as w:
    sr, ch, width = w.getframerate(), w.getnchannels(), w.getsampwidth()
    raw = w.readframes(w.getnframes())
x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
if ch > 1:
    x = x.reshape(-1, ch).mean(axis=1)
if sr != 16000:  # simple linear resample to 16 kHz
    x = np.interp(np.linspace(0, len(x), int(len(x) * 16000 / sr), endpoint=False), np.arange(len(x)), x)
x = x[: 16000 * 5]
scores = {r["label"].lower(): r["score"] for r in pipeline("audio-classification", model=MODEL)({"raw": x, "sampling_rate": 16000})}
fake = next((v for k, v in scores.items() if "fake" in k or "spoof" in k or "synth" in k), 1 - max(scores.values()))
print(json.dumps({"synthetic": round(float(fake), 3), "label": "synthetic" if fake >= 0.5 else "human", "model": MODEL}))
