"""Fit English pronunciation shapes between aligned word boundaries and gate with the isolated singer."""

import argparse
import bisect
import json
from pathlib import Path
import re

import cmudict

RATE = 50
# Byte format: upper three bits identify the mouth, lower five carry measured amplitude.
CLOSED, NEUTRAL, OPEN, WIDE, ROUND, TEETH, TONGUE = range(7)
SHAPES = {
    CLOSED: frozenset('M B P'.split()),
    ROUND: frozenset('AO AW OW OY UH UW W'.split()),
    WIDE: frozenset('EH EY IH IY Y'.split()),
    OPEN: frozenset('AA AE AH AY ER'.split()),
    TEETH: frozenset('F V S Z SH ZH CH JH'.split()),
    TONGUE: frozenset('TH DH L T D N'.split()),
}
BY_PHONE = {phone: shape for shape, phones in SHAPES.items() for phone in phones}
# The ending shape of a diphthong belongs to the last part of the same voiced note.
GLIDES = {
    'AY': (OPEN, WIDE), 'AW': (OPEN, ROUND), 'OW': (NEUTRAL, ROUND),
    'EY': (OPEN, WIDE), 'OY': (ROUND, WIDE),
}
TECH_WORDS = {
    'ab': ['EY1', 'B', 'IY1'],
    'frontendhtml5': ['F', 'R', 'AH1', 'N', 'T', 'EH0', 'N', 'D', 'EY1', 'CH', 'T', 'IY1', 'EH1', 'M', 'EH1', 'L', 'F', 'AY1', 'V'],
    'of2': ['W', 'AH1', 'N', 'F', 'R', 'AH1', 'N', 'T', 'T', 'UW1'],
    'microfrontend': ['M', 'AY1', 'K', 'R', 'OW0', 'F', 'R', 'AH1', 'N', 'T', 'EH0', 'N', 'D'],
}


def phones_for(word, pronunciation):
    key = re.sub(r"[^a-z0-9']", '', word.lower())
    for variant in (key, key.replace("'", '')):
        if variant in TECH_WORDS:
            return TECH_WORDS[variant]
        if variant in pronunciation:
            return pronunciation[variant][0]
    return ['AH0']


def schedule(phones, start, end):
    # Consonants are short; a sung vowel takes most of the word's available time.
    weights = [3.4 if phone[-1:].isdigit() else 0.95 if BY_PHONE.get(phone) == CLOSED else 0.8 for phone in phones]
    total = sum(weights)
    lengths = [(end - start) * weight / total for weight in weights]
    # Keep a visible seal even inside quickly sung words, borrowing time from vowels.
    # Cap it for very short words so an entire vowel cannot disappear.
    minimum_seal = min(0.055, (end - start) * 0.2)
    borrow = sum(max(0, minimum_seal - length) for phone, length in zip(phones, lengths) if BY_PHONE.get(phone) == CLOSED)
    vowels = sum(length for phone, length in zip(phones, lengths) if phone[-1:].isdigit())
    cursor = start
    starts = []
    for phone, length in zip(phones, lengths):
        starts.append(cursor)
        if vowels > borrow:
            if BY_PHONE.get(phone) == CLOSED:
                length = max(length, minimum_seal)
            elif phone[-1:].isdigit():
                length *= 1 - borrow / vowels
        cursor += length
    return starts


def fit_labials(phones, starts, end, envelope):
    # Shift an internal lip closure only if the isolated lead has a clear nearby dip.
    boundaries = [*starts, end]
    for index, phone in enumerate(phones[1:-1], start=1):
        if BY_PHONE.get(phone) != CLOSED:
            continue
        first, last = boundaries[index:index + 2]
        frames = range(round(first * RATE), max(round(first * RATE) + 1, round(last * RATE)))
        baseline = sum(envelope[frame] for frame in frames) / len(frames)
        candidates = [
            (sum(envelope[frame + shift] for frame in frames) / len(frames) + 8 * abs(shift), shift)
            for shift in (-3, -2, -1, 0, 1, 2, 3)
            if first + shift / RATE >= boundaries[index - 1] + .025
            and last + shift / RATE <= boundaries[index + 2] - .025
            and 0 <= frames.start + shift and frames.stop + shift <= len(envelope)
        ]
        if candidates:
            score, shift = min(candidates, key=lambda item: (item[0], abs(item[1])))
            if baseline - score > 10:
                boundaries[index] += shift / RATE
                boundaries[index + 1] += shift / RATE
    return boundaries


def build(phrases, envelope):
    output = bytearray(len(envelope))
    pronunciation = cmudict.dict()
    for phrase in phrases:
        words = phrase['text'].split()
        for word, start, end in zip(words, phrase['words'], phrase['words'][1:] + [phrase['end']], strict=True):
            phones = phones_for(word, pronunciation)
            if end <= start:
                continue
            phone_starts = fit_labials(phones, schedule(phones, start, end), end, envelope)
            for i in range(round(start * RATE), min(len(output), round(end * RATE))):
                frame = i / RATE
                level = envelope[i]
                if level < 25:
                    continue
                phone_index = max(0, min(len(phones) - 1, bisect.bisect_right(phone_starts, frame) - 1))
                phone = phones[phone_index].rstrip('012')
                shape = BY_PHONE.get(phone, NEUTRAL)
                if phone in GLIDES and phone_starts[phone_index + 1] - phone_starts[phone_index] >= .14:
                    glide_start = phone_starts[phone_index] + .73 * (phone_starts[phone_index + 1] - phone_starts[phone_index])
                    shape = GLIDES[phone][int(frame >= glide_start)]
                if shape == CLOSED:
                    continue
                # De-emphasize single-frame peaks while preserving the gate and consonant timing.
                softened = (2 * level + envelope[max(0, i - 1)] + envelope[min(len(envelope) - 1, i + 1)]) / 4
                amount = max(3, min(31, round(softened * 31 / 255)))
                output[i] = (shape << 5) | amount
    return output


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('lyrics', type=Path)
    parser.add_argument('envelope', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    cues = build(json.loads(args.lyrics.read_text()), args.envelope.read_bytes())
    args.output.write_bytes(cues)
    print(f'{len(cues)} mouth frames at {RATE} Hz, {len(set(frame >> 5 for frame in cues))} shapes')


if __name__ == '__main__':
    main()
