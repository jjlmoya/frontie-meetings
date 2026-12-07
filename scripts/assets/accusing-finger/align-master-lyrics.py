#!/usr/bin/env python3
"""Force-align the approved English lyric to stem 0 on the M4A clock.

Requires numpy, onnxruntime, ffmpeg and the Wav2Vec2 base 960h CTC ONNX
model plus its vocab.json. Stem and master were compared by sample cross
correlation at six points. No clock offset is needed.
"""
import argparse
import json
from pathlib import Path
import re
import subprocess
import unicodedata

import numpy as np
import onnxruntime as ort

RATE = 16000
HOP = 320
RECEPTIVE_FIELD = 400
BASE = Path(__file__).resolve().parent
PUBLIC = BASE.parents[2] / "public/assets/accusing-finger"


def normalize(word):
    word = unicodedata.normalize("NFKC", word.replace("’", "'")).upper()
    return re.sub("[^A-Z'|]", "", word.replace("—", "|"))


def audio_samples(path):
    command = ["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1",
               "-ar", str(RATE), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.check_output(command), dtype="<f4")


def emission(samples, model):
    options = ort.SessionOptions()
    options.intra_op_num_threads = 4
    session = ort.InferenceSession(str(model), sess_options=options,
                                   providers=["CPUExecutionProvider"])
    input_name = session.get_inputs()[0].name
    window = 16 * RATE
    context = 2 * RATE
    chunks = []
    for start in range(0, len(samples), window):
        left = max(0, start - context)
        right = min(len(samples), start + window + context)
        signal = samples[left:right]
        signal = (signal - signal.mean()) / max(signal.std(), 1e-6)
        logits = session.run(None, {input_name: signal[None]})[0][0]
        if start > 0:
            logits = logits[context // HOP:]
        chunks.append(logits[:window // HOP])
    logits = np.concatenate(chunks).astype(np.float32)
    logits -= logits.max(axis=1, keepdims=True)
    return logits - np.log(np.exp(logits).sum(axis=1, keepdims=True))


def path(log_probs, chars, vocab):
    labels = np.zeros(2 * len(chars) + 1, dtype=int)
    labels[1::2] = [vocab[char] for char in chars]
    states = len(labels)
    skip_allowed = np.zeros(states, dtype=bool)
    skip_allowed[3::2] = labels[3::2] != labels[1:-2:2]
    back = np.zeros((len(log_probs), states), dtype=np.int8)
    scores = np.full(states, -np.inf)
    scores[0] = 0
    for frame, probs in enumerate(log_probs):
        previous = np.concatenate(([-np.inf], scores[:-1]))
        skip = np.concatenate(([-np.inf, -np.inf], scores[:-2]))
        skip[~skip_allowed] = -np.inf
        moves = np.stack((scores, previous, skip))
        back[frame] = moves.argmax(axis=0)
        scores = moves.max(axis=0) + probs[labels]
    state = states - 1 - int(scores[-2] > scores[-1])
    spans = [[] for _ in chars]
    for frame in range(len(log_probs) - 1, -1, -1):
        if state % 2:
            spans[state // 2].append(frame)
        state -= int(back[frame, state])
    if state or any(not frames for frames in spans):
        raise ValueError("Transcript did not align to vocal stem")
    return [sorted(frames) for frames in spans]


def frames_to_time(frame):
    return round((frame * HOP + RECEPTIVE_FIELD / 2) / RATE, 3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("vocab", type=Path)
    args = parser.parse_args()
    vocab = json.loads(args.vocab.read_text())
    data_file = PUBLIC / "lyrics.json"
    data = json.loads(data_file.read_text())
    stem = audio_samples(BASE / "stems/0 Lead Vocal.wav")
    log_probs = emission(stem, args.model)
    chars = ""
    entries = []
    for line in data["lines"]:
        for word in line["words"]:
            if chars:
                chars += "|"
            start = len(chars)
            chars += normalize(word["text"])
            entries.append((start, len(chars), word))
    spans = path(log_probs, chars, vocab)
    reverse = {value: key for key, value in vocab.items()}
    decoded = log_probs.argmax(axis=1)
    words = []
    for start, stop, word in entries:
        frames = [frame for i in range(start, stop) for frame in spans[i] if chars[i] != "|"]
        score = np.mean([np.max(log_probs[spans[i], vocab[chars[i]]]) for i in range(start, stop)])
        words.append((min(frames), max(frames), score, word))
    for index, (first, last, score, word) in enumerate(words):
        next_first = words[index + 1][0] if index + 1 < len(words) else len(log_probs)
        # CTC spikes mark recognition frames. Use the lead-vocal tail up to
        # the inter-word gap so a held vowel does not extinguish mid-note.
        limit = min(next_first - 1, last + 19)
        tail = last
        for frame in range(last + 1, limit + 1):
            segment = stem[frame * HOP:(frame + 1) * HOP]
            if np.sqrt(np.mean(segment ** 2)) > .013:
                tail = frame
        word["start"] = frames_to_time(first) - .01
        word["end"] = min(frames_to_time(next_first) - .01, frames_to_time(tail) + .01)
        word["start"], word["end"] = round(word["start"], 3), round(word["end"], 3)
        if score < -2.35:
            print(f"Review {word['start']:7.3f} {word['text']:15s} {score:.2f}")
    # The CTC path absorbs the isolated opening vocal pickup into blank.
    # The stem has its first strong onset at 2.22 and drops below the vocal
    # floor again around 2.95. Keep that pickup attached to the first cue.
    data["lines"][0]["words"][0].update(start=2.22, end=2.95)
    for line in data["lines"]:
        line["start"] = line["words"][0]["start"]
        line["end"] = line["words"][-1]["end"]

    previous = -1
    recognition = []
    for value in decoded:
        if value and value != previous:
            recognition.append(reverse[value])
        previous = value
    print("CTC decode:", "".join(recognition).replace("|", " "))
    data["timingsNote"] = "English lyrics forced to stem 0 with Wav2Vec2 CTC and vocal-tail measurement. Stem 0 and selected M4A share the playback clock."
    data_file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()
