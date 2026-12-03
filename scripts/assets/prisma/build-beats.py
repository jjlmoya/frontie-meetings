"""Extract beat accents and syllable-band energy from the released audio without altering it."""

from array import array
from pathlib import Path
import argparse
import math
import statistics
import subprocess

RATE = 30
SAMPLE_RATE = 12000
ROOT = Path(__file__).resolve().parents[3]
ASSETS = ROOT / "public/assets/prisma"


def read_rms(source, filters):
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(source),
        "-map", "0:a:0", "-af", filters, "-ar", str(SAMPLE_RATE), "-ac", "1",
        "-f", "s16le", "-",
    ])
    samples = array("h", raw)
    frame_size = SAMPLE_RATE // RATE
    return [
        math.sqrt(sum(x * x for x in frame) / len(frame))
        for i in range(0, len(samples), frame_size)
        if (frame := samples[i:i + frame_size])
    ]


def normalize(values):
    scale = statistics.quantiles(values, n=20)[18] or 1
    return [min(255, round(255 * value / scale)) for value in values]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--vocals", type=Path, help="Aligned isolated vocals for animation")
    args = parser.parse_args()
    master = ASSETS / "master.m4a"
    bass = read_rms(master, "lowpass=f=155")
    vocals = read_rms(args.vocals or master, "highpass=f=180,lowpass=f=4250")
    if abs(len(bass) - len(vocals)) > 2:
        parser.error("The vocal track must have the same duration as the master.")
    vocals = (vocals + [0, 0])[:len(bass)]
    transients = [
        max(0, value - min(bass[max(0, i - 3):i + 1])) + value * 0.28
        for i, value in enumerate(bass)
    ]
    (ASSETS / "beat.bin").write_bytes(bytes(
        value for pair in zip(normalize(transients), normalize(vocals), strict=True) for value in pair
    ))


if __name__ == "__main__":
    main()
