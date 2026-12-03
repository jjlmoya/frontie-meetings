"""Write the normalized, time-aligned vocal envelope used by Frontie's mouth."""

import argparse
from array import array
import math
from pathlib import Path
import statistics
import subprocess

RATE = 100
SAMPLE_RATE = 16000
SAMPLES_PER_FRAME = SAMPLE_RATE // RATE
ASSETS = Path(__file__).resolve().parents[3] / "public/assets/prisma"


def vocal_frames(source):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(source), "-map", "0:a:0",
        "-af", "highpass=f=145,lowpass=f=5500", "-ac", "1",
        "-ar", str(SAMPLE_RATE), "-f", "s16le", "-",
    ])
    samples = array("h", raw)
    return [
        math.sqrt(sum(sample * sample for sample in chunk) / len(chunk))
        for start in range(0, len(samples), SAMPLES_PER_FRAME)
        if (chunk := samples[start:start + SAMPLES_PER_FRAME])
    ]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("vocals", type=Path, help="Aligned isolated vocal WAV")
    args = parser.parse_args()
    levels = vocal_frames(args.vocals)
    beat_frames = (ASSETS / "beat.bin").stat().st_size // 2
    if abs(len(levels) / RATE - beat_frames / 30) > .08:
        parser.error("The vocal WAV must align with the full master.")

    # Use a window centered on the sample time. Keep real consonant closures
    # and remove short spikes from bleed in the separated vocal track.
    reference = statistics.quantiles(levels, n=20)[18] or 1
    shaped = []
    for i, level in enumerate(levels):
        before = levels[max(0, i - 1)]
        after = levels[min(len(levels) - 1, i + 1)]
        rms = (.64 * level + .18 * before + .18 * after) / reference
        shaped.append(min(255, round(255 * rms)))
    (ASSETS / "voice.bin").write_bytes(bytes(shaped))


if __name__ == "__main__":
    main()
