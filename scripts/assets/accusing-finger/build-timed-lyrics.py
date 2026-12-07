#!/usr/bin/env python3
"""Build word-level lyric cues from the selected Suno Lead Vocal stem alignment."""

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
ASR = ROOT / "scripts/assets/accusing-finger/aligned-lead-vocal.json"
SOURCE = ROOT / "scripts/assets/accusing-finger/lyrics-draft.json"
DEST = ROOT / "public/assets/accusing-finger/lyrics.json"

# Whisper.cpp's DTW word sequence follows the selected take. These line ranges
# use the ASR token word indices; the three corrections below reconcile
# contractions and the written initialism CI with the approved lyric.
RANGES = [
    (0, 8), (8, 15), (15, 21), (21, 27),
    (27, 33), (33, 40), (40, 47), (47, 55),
    (55, 64), (64, 71), (71, 79), (79, 87),
    (87, 95), (95, 103), (103, 111), (111, 120),
    (120, 129), (129, 136), (136, 145), (145, 152),
    (152, 159), (159, 167), (167, 173), (173, 182),
    (182, 188), (188, 196), (196, 203), (203, 212),
]


def asr_words(document):
    words = []
    for segment in document["transcription"]:
        for token in segment.get("tokens", []):
            raw = token["text"]
            if raw.startswith("[_"):
                continue
            text = raw.strip()
            if not text:
                continue
            start = token["offsets"]["from"] / 1000
            end = token["offsets"]["to"] / 1000
            if re.fullmatch(r"[^\w]+", text):
                if words:
                    words[-1]["asr"] += text
                continue
            if raw.startswith(" ") or not words:
                words.append({"asr": text, "start": start, "end": end})
            else:
                words[-1]["asr"] += text
                words[-1]["end"] = max(words[-1]["end"], end)
    return words


def cue(text, start, end):
    return {"text": text, "start": round(start, 3), "end": round(end, 3)}


def main():
    source = json.loads(SOURCE.read_text())
    aligned = asr_words(json.loads(ASR.read_text()))
    if len(source["lines"]) != len(RANGES):
        raise ValueError("Cue ranges no longer match the approved lyric line count")
    if RANGES[-1][1] > len(aligned):
        raise ValueError("The alignment output has fewer words than the cue map")

    lines = []
    for index, (line, bounds) in enumerate(zip(source["lines"], RANGES)):
        group = aligned[bounds[0]:bounds[1]]

        if index == 7:
            # The recognizer reduced “Frontie” to “he”; the acoustic span ends
            # at the following “calls” onset.
            group[0] = {"asr": "Frontie", "start": group[0]["start"], "end": group[1]["start"]}
        elif index == 15:
            # Preserve the approved punctuation in “gate—you” as one display token.
            group = group[:4] + [
                {"asr": "gate—you", "start": group[4]["start"], "end": group[5]["end"]}
            ] + group[6:]
        elif index == 14:
            # “CI” is sung as two letters but appears as one written word.
            group = [{"asr": "CI", "start": group[0]["start"], "end": group[1]["end"]}] + group[2:]
        elif index == 16:
            # Whisper heard “flag's a curtain” as “flags occurred”; split the
            # spoken article from the following word using the stem gap.
            group = group[:3] + [
                {"asr": "a", "start": group[2]["end"], "end": group[3]["start"]},
                {"asr": "curtain", "start": group[3]["start"], "end": group[4]["end"]},
            ] + group[5:]
        elif index == 18:
            # The aligner split the sung contraction “cleanup” into two words.
            group = group[:7] + [
                {"asr": "cleanup", "start": group[7]["start"], "end": group[8]["end"]}
            ]

        lyric_words = line["text"].split()
        if len(lyric_words) != len(group):
            raise ValueError(f"Line {index + 1} has {len(lyric_words)} lyric words but {len(group)} aligned cues")

        word_cues = [cue(word, item["start"], item["end"]) for word, item in zip(lyric_words, group)]
        entry = {
            **{key: value for key, value in line.items() if key != "speaker"},
            "speaker": "frontie",
            "start": word_cues[0]["start"],
            "end": word_cues[-1]["end"],
            "words": word_cues,
        }
        lines.append(entry)

    output = {
        "duration": 120.597,
        "stemDuration": 119.8,
        "timingsNote": "Word cues are derived from Whisper.cpp DTW alignment on the selected Suno Lead Vocal stem, then matched to the approved lyric. Playback uses the complete M4A master.",
        "lines": lines,
    }
    DEST.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n")
    print(f"Wrote {len(lines)} lyric lines with {sum(len(line['words']) for line in lines)} word cues to {DEST}")


if __name__ == "__main__":
    main()
