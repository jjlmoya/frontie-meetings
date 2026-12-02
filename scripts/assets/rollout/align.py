"""Align canonical lyric words against the timestamped ASR of the Suno master."""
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
    print(f"{phrase['start']:6.2f} {phrase['end']:6.2f} {phrase['text']}")
Path(sys.argv[2]).write_text(json.dumps(phrases, separators=(',', ':')) + '\n')
