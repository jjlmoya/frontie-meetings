"""Align canonical lyrics to timestamped ASR and optionally refine starts with the lead envelope."""
import difflib
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).parent
blocks = [s.splitlines() for s in (ROOT / 'lyrics.txt').read_text().strip().split('\n\n')]
display_lines = [line for block in blocks for line in block]
spoken = {'frontend-html5': ['Frontend', 'HTML5'], 'OF2': ['One', 'Front', '2']}
lines = [' '.join(token for word in line.split() for token in spoken.get(word, [word])) for line in display_lines]
recognized = json.loads(Path(sys.argv[1]).read_text())
envelope = Path(sys.argv[3]).read_bytes() if len(sys.argv) > 3 else None

def spell(word):
    value = re.sub(r'[^a-z0-9]', '', word.lower())
    return {'2': 'two', 'ab': 'ab', 'to': 'too'}.get(value, value)

words = [word for line in lines for word in line.split()]
expected = [spell(word) for word in words]
actual = [spell(word['word']) for word in recognized]
clock = [None] * len(words)
for kind, left, right, start, end in difflib.SequenceMatcher(None, expected, actual, autojunk=False).get_opcodes():
    if left == right or start == end:
        continue
    if kind == 'equal':
        for i in range(right - left):
            clock[left + i] = recognized[start + i]['start'], recognized[start + i]['end']
    else:
        a, b = recognized[start]['start'], recognized[end - 1]['end']
        width = (b - a) / (right - left)
        for i in range(right - left):
            clock[left + i] = a + i * width, a + (i + 1) * width
for i, timing in enumerate(clock):
    if timing is not None:
        continue
    left = i - 1
    right = i + 1
    while right < len(clock) and clock[right] is None:
        right += 1
    a = clock[left][1] if left >= 0 else recognized[0]['start']
    b = clock[right][0] if right < len(clock) else recognized[-1]['end']
    width = max(.08, (b - a) / (right - i))
    clock[i] = a, a + width

phrases = []
word_at = 0
for index, line in enumerate(lines):
    count = len(line.split())
    timings = clock[word_at:word_at + count]
    display = display_lines[index]
    starts = []
    cursor = 0
    for word in display.split():
        starts.append(round(timings[cursor][0], 3))
        cursor += len(spoken.get(word, [word]))
    phrases.append({'text': display, 'era': index // 9, 'start': round(timings[0][0], 3), 'end': round(timings[-1][1], 3), 'words': starts})
    word_at += count
for i, phrase in enumerate(phrases):
    if i + 1 < len(phrases):
        phrase['end'] = min(phrase['end'], phrases[i + 1]['start'])
    word_starts = phrase['words']
    if envelope:
        # A breath or a long gap can make Whisper place the first word on the preceding beat.
        start = phrase['start']
        previous_end = phrases[i - 1]['end'] if i else 0
        if start - previous_end >= .64:
            left = round(max(previous_end, start - .36) * 50)
            right = round(min(start + .60, word_starts[1] - .07 if len(word_starts) > 1 and word_starts[1] > start + .1 else start + .26) * 50)
            attack = next((frame for frame in range(left, right + 1)
                           if envelope[frame] >= 35 and max(envelope[frame:frame + 7]) >= 55
                           and sum(level >= 32 for level in envelope[frame:frame + 6]) >= 3
                           and max(envelope[frame - 5:frame]) < 35), None)
            if attack is not None:
                word_starts[0] = max(previous_end, attack / 50 - .04)
    # Give a zero-length ASR token time on screen without moving the associated camera cut.
    for j in range(len(word_starts) - 1):
        if word_starts[j + 1] < word_starts[j] + .075:
            limit = word_starts[j + 2] if j + 2 < len(word_starts) else phrase['end']
            word_starts[j + 1] = round(min(word_starts[j] + .11, (word_starts[j] + limit) / 2), 3)
    phrase['words'] = [round(start, 3) for start in word_starts]
    print(f"{phrase['start']:6.2f} {phrase['end']:6.2f} {phrase['text']}")
Path(sys.argv[2]).write_text(json.dumps(phrases, separators=(',', ':')) + '\n')
