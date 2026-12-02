# Eternal Rollout

The page plays the untouched 149.960-second [Suno master](https://suno.com/s/RAlWAYGAVRNyhQiZ). `lyrics.txt` records the lyric associated with that exact take. Align word starts against the separated lead with `transcribe.py` and `align.py`. `build-cues.py` reads aligned `lead.wav` and `backing.wav` from `stems/`. The isolated tracks stay local and the page plays only `public/assets/rollout/master.m4a`.

```sh
python3 scripts/assets/rollout/build-cues.py scripts/assets/rollout/stems public/assets/rollout
uv run --python 3.11 --with faster-whisper python scripts/assets/rollout/transcribe.py scripts/assets/rollout/stems/lead.wav /tmp/eternal-rollout-voice-words.json
python3 scripts/assets/rollout/align.py /tmp/eternal-rollout-voice-words.json src/data/rolloutLyrics.json public/assets/rollout/vocal.bin
uv run --python 3.11 --with cmudict python scripts/assets/rollout/build-visemes.py src/data/rolloutLyrics.json public/assets/rollout/vocal.bin public/assets/rollout/visemes.bin
node scripts/assets/rollout/build-layers.mjs scripts/assets/rollout/ink-source
```

The local ink art files are ImageGen production plates and puppet sources. The runtime has separately cropped heads, torsos, sleeves, legs, travelers, room plates and foreground props. Scene edits, action keys and transitions live in `EternalRolloutExperience.tsx`. Their clock is the source audio time, including on seeks.
