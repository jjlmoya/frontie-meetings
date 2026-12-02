"""Build 50 Hz unsigned byte cue streams from the aligned, separated Suno tracks."""
from array import array
from math import sqrt
from pathlib import Path
import subprocess
import sys

RATE = 8000
FRAME = RATE // 50

def envelope(path):
    pcm = array('h', subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-',
    ]))
    return [sqrt(sum(x * x for x in pcm[i:i + FRAME]) / FRAME) for i in range(0, len(pcm), FRAME)]

def threshold(values, q):
    ordered = sorted(values)
    return max(1, ordered[min(len(ordered) - 1, int(q * len(ordered)))])

folder = Path(sys.argv[1])
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
lead = envelope(folder / 'lead.wav')
scale = threshold(lead, .93)
voice = bytearray()
active = False
hold = 0
for sample in lead:
    level = sample / scale
    if level >= .10:
        active, hold = True, 2
    elif level < .042:
        hold = max(0, hold - 1)
        active = active and hold > 0
    voice.append(min(255, max(32, round(level * 205))) if active else 0)

backing = envelope(folder / 'backing.wav')
attacks = [max(0, backing[i] - sum(backing[max(0, i - 4):i]) / min(4, i)) if i else 0 for i in range(len(backing))]
peak = threshold(attacks, .965)
pulse = 0.
beats = bytearray()
for attack in attacks:
    pulse = max(pulse * .63, min(1., attack / peak))
    beats.append(round(255 * pulse))
(output / 'vocal.bin').write_bytes(voice)
(output / 'accent.bin').write_bytes(beats)
print(f'lead: {len(voice)/50:.2f}s, backing: {len(beats)/50:.2f}s, first active voice at {next(i for i,v in enumerate(voice) if v) / 50:.2f}s')
