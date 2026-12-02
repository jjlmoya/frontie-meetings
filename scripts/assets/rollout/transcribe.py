import json
from pathlib import Path
import sys

from faster_whisper import WhisperModel

model_path = next((Path.home() / '.cache/huggingface/hub/models--Systran--faster-whisper-base.en/snapshots').iterdir())
model = WhisperModel(str(model_path), device='cpu', compute_type='int8')
segments, _ = model.transcribe(sys.argv[1], language='en', word_timestamps=True, beam_size=5, condition_on_previous_text=False, initial_prompt='Day one, I watched the test go live. The same flight funnel ran on the microfrontend. Frontend HTML5 and One Front Two. The full rollout is still ahead.')
words = []
for segment in segments:
    print(f'{segment.start:6.2f} {segment.end:6.2f} {segment.text}', flush=True)
    words.extend({'start': w.start, 'end': w.end, 'word': w.word.strip()} for w in segment.words)
Path(sys.argv[2]).write_text(json.dumps(words, indent=2) + '\n')
