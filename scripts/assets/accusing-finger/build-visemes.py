#!/usr/bin/env python3
"""Align English phones on the lead stem and export one mouth cel per frame.

Use the TIMIT IPA inventory from kita0811/eigo-phoneme-lite. Lyrics are soft
word anchors; the recognizer supplies the timing within each word. Visemes
0–5 are closed, teeth/lip, narrow, stretched, round, and open.
"""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import sys

import cmudict
import numpy as np

sys.dont_write_bytecode = True
BASE = Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location("alignment", BASE / "align-master-lyrics.py")
alignment = importlib.util.module_from_spec(spec)
spec.loader.exec_module(alignment)

IPA = {
    "AA": "ɑ", "AE": "æ", "AH": "ə", "AO": "ɑ", "AW": "aʊ", "AY": "aɪ",
    "B": "b", "CH": "ʧ", "D": "d", "DH": "ð", "EH": "ɛ", "ER": "ɝ", "EY": "eɪ",
    "F": "f", "G": "g", "HH": "h", "IH": "ɪ", "IY": "i", "JH": "ʤ", "K": "k",
    "L": "l", "M": "m", "N": "n", "NG": "ŋ", "OW": "oʊ", "OY": "ɔɪ", "P": "p",
    "R": "ɹ", "S": "s", "SH": "ʃ", "T": "t", "TH": "θ", "UH": "ʊ", "UW": "u",
    "V": "v", "W": "w", "Y": "j", "Z": "z", "ZH": "ʃ",
}
OVERRIDES = {
    "frontie": ["F R AH N T IY"],
    "ci": ["S IY AY"],
    "pr": ["P IY AA R"],
    "upstream": ["AH P S T R IY M"],
    "reran": ["R IY R AE N"],
    "reruns": ["R IY R AH N Z"],
    "flag's": ["F L AE G Z"],
    "workaround's": ["W ER K AH R AW N D Z"],
}
vowels = set("ɑ æ ə ɛ ɝ i ɪ u ʊ eɪ aɪ aʊ oʊ ɔɪ".split())


def pronunciation(word, dictionary):
    phones = []
    for part in word.lower().replace("’", "'").split("—"):
        part = re.sub("[^a-z']", "", part)
        if part in OVERRIDES:
            pronunciation = OVERRIDES[part][0].split()
        else:
            pronunciation = dictionary[part][0]
        phones.extend(IPA[re.sub(r"\d", "", p)] for p in pronunciation)
    return phones


def anchored_path(logp, phones, anchors, vocab, first_frame):
    blank = vocab["[PAD]"]
    labels = np.full(2 * len(phones) + 1, blank)
    labels[1::2] = [vocab[phone] for phone in phones]
    bounds = np.array(anchors)
    skip_allowed = np.zeros(len(labels), dtype=bool)
    skip_allowed[3::2] = labels[3::2] != labels[1:-2:2]
    choices = np.zeros((len(logp), len(labels)), dtype=np.int8)
    scores = np.full(len(labels), -np.inf)
    scores[0] = 0
    for i, probs in enumerate(logp):
        time = (first_frame + i) * .02 + .0125
        outside = np.maximum(0, np.maximum(bounds[:, 0] - time, time - bounds[:, 1]))
        bonus = np.zeros(len(labels))
        bonus[1::2] = -70 * outside
        advances = np.concatenate(([-np.inf], scores[:-1]))
        skips = np.concatenate(([-np.inf, -np.inf], scores[:-2]))
        skips[~skip_allowed] = -np.inf
        moves = np.stack((scores, advances, skips))
        choices[i] = moves.argmax(axis=0)
        scores = moves.max(axis=0) + probs[labels] + bonus

    state = len(labels) - 1 - int(scores[-2] > scores[-1])
    spans = [[] for _ in phones]
    for i in range(len(logp) - 1, -1, -1):
        if state % 2:
            spans[state // 2].append(first_frame + i)
        state -= int(choices[i, state])
    if state or any(not span for span in spans):
        raise RuntimeError("Phone alignment could not reach all words")
    return [int(np.median(span)) for span in spans]


def shape(phone):
    if phone in {"b", "m", "p"}:
        return 0
    if phone in {"f", "v", "θ", "ð"}:
        return 1
    if phone in {"i", "ɪ", "eɪ", "j", "s", "z"}:
        return 3
    if phone in {"u", "ʊ", "oʊ", "aʊ", "ɔɪ", "w", "ʃ", "ʧ", "ʤ"}:
        return 4
    if phone in {"ɑ", "æ", "ɛ", "aɪ"}:
        return 5
    return 2


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("model", type=Path)
    parser.add_argument("tokenizer", type=Path)
    args = parser.parse_args()
    vocab = json.loads(args.tokenizer.read_text())["model"]["vocab"]
    data = json.loads((alignment.PUBLIC / "lyrics.json").read_text())
    stem = alignment.audio_samples(BASE / "stems/0 Lead Vocal.wav")
    emissions = alignment.emission(stem, args.model)
    dictionary = cmudict.dict()
    energy = json.loads((alignment.PUBLIC / "vocal-cues.json").read_text())["tracks"]["vocal"]
    track = np.zeros(len(energy), dtype=np.int8)
    for line in data["lines"]:
        phones, anchors = [], []
        for word in line["words"]:
            expected = pronunciation(word["text"], dictionary)
            phones.extend(expected)
            anchors.extend([(word["start"] - .065, word["end"] + .04)] * len(expected))
        first = max(0, int((line["start"] - .13) * 50))
        last = min(len(emissions), int((line["end"] + .12) * 50) + 1)
        centers = anchored_path(emissions[first:last], phones, anchors, vocab, first)
        boundaries = [int(line["start"] * 50)]
        for i, (left, right) in enumerate(zip(centers, centers[1:])):
            mid = (left + right) // 2
            # Give sustained notes to vowels, rather than holding a consonant
            # until the next syllable's recognition spike.
            if phones[i] in vowels and phones[i + 1] not in vowels:
                mid = max(mid, right - 4)
            elif phones[i] not in vowels and phones[i + 1] in vowels:
                mid = min(mid, left + 4)
            boundaries.append(max(boundaries[-1], mid))
        boundaries.append(max(boundaries[-1], round(line["end"] * 50)))
        for i, phone in enumerate(phones):
            cell = shape(phone)
            for frame in range(boundaries[i], min(boundaries[i + 1], len(track))):
                amplitude = energy[frame]
                if amplitude < .036:
                    continue
                track[frame] = cell
                if phone in {"aɪ", "aʊ", "ɔɪ"} and frame >= boundaries[i] + (boundaries[i + 1] - boundaries[i]) * .72:
                    track[frame] = 4 if phone == "aʊ" else 3
    output = {"fps": 50, "frames": "".join(map(str, track))}
    path = alignment.PUBLIC / "visemes.json"
    path.write_text(json.dumps(output, separators=(",", ":")) + "\n")
    print(f"{len(track)} frames, {int(np.count_nonzero(track[1:] != track[:-1]))} mouth changes. Cells:", dict(zip(*np.unique(track, return_counts=True))))


if __name__ == "__main__":
    main()
