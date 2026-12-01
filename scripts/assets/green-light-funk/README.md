# Front-Line: Green Light Funk

The full 92.36-second master is the second [Suno cut](https://suno.com/song/c3f35993-e291-4308-bde1-3a73562f9bb8). The vocal envelope was derived from a Demucs vocal separation. `phrases.json` holds word timing aligned against the master and the separated voice.

Render again on macOS with FFmpeg and uv installed.

```sh
uv run --with pillow --with numpy python scripts/render-green-light-funk.py
```

`layers/` contains transparent rig exports, mouth overlays and placement data. The renderer derives the same layers from the source cels and rig outlines so the art can be re-cut.

The cut list assigns each shot a cast, set and lyric tag. Animated sets and props live in the green_light_funk_sets.py module. Speaker cones, camera movement and some dance accents use the bass envelope measured from the master. Lip shapes and lyrics follow the vocal track.

## Optical effects

The effects module adds reactive rings, coloured cast echoes, VHS tracking errors, and comic bursts from the timestamped lyric calls. Instrumental breaks punctuate the music with graphic shapes. Optical impact strength follows the measured rise in the master’s bass band. The shared title sequence still crosses the loop boundary on the same animation clock. The sustained-vowel cues in the renderer select specific performances of move, groove, roll and control and keep the vowel moving across the frame until its note ends. The current word bounces on its attack, with additional emphasis for hook words. The blend uses both the bass transient and the isolated vocal envelope. The breakdown uses three cues from the accompaniment: the bass drop at 61.08 and the two clap hits at 62.93 and 63.39. The dancers keep separate rigs and share these percussion cues. The final two vocal call groups trigger the green lights independently, with silent gaps left between the recorded words.

## ImageGen prompts

### Selector banner

Create a premium art-directed landscape hero banner of FRONTIE for the 1990s funk-house music video Green Light Funk. Use the attached lead cel strictly as character identity reference: stern black long-eared cat with piercing yellow half-lidded eyes and rainbow mohawk, purple and teal nylon jacket with fine gold piping and chain. Cinematic hot magenta paper collage with icy turquoise cast shadows, acid green halftone signal rings, a cream 1990 CRT monitor showing an iconic three-dot green traffic signal, embossed retro speaker cones, black and yellow registration marks, sticker-like chrome stars. Make it feel like a wonderfully exuberant and meticulously hand-designed 1990 late-night dance television ident combined with painted animation cels. COMPOSITION IS CRITICAL: the final image will be center cropped into a 3:1 panoramic strip; keep the cat's head, eyes, ears and entire rainbow crest entirely between 27% and 74% canvas height, in rightmost quarter (right-center around 78% width), chest can be cropped. Left half low-detail and dark saturated purple magenta with room for HTML titling, all interesting details placed in that middle strip. Big dynamic diagonals, not a row of objects. Absolutely no visible words, text or typography, no watermark. Wide 3:2 image.

The built-in ImageGen output was cropped to match the selector card.

The built-in ImageGen tool generated the three individual cels.

### Lead

Character identity reference only: the beach image shows Frontie, slender black cat with huge golden yellow eyes, giant pointed ears and a single swept rainbow mohawk. Draw entirely new art: FRONTIE as a charismatic but absolutely DEADPAN serious early-1990s dance club vocalist, facing directly at camera, symmetric head, upper body visible down to waist, elbows near sides, both shoulders visible. Black fur texture and rich indigo highlights, big somewhat narrowed yellow eyes with black pupils looking at camera, small red-orange nose, very small closed neutral mouth visibly separated from nose by some space for mouth animation, sleek long whiskers, tall gorgeous rainbow mohawk, tall ears. Electric purple and teal nylon track jacket with yellow piping, black shirt and inexpensive gold chain, angular club rim lighting, original hand painted airbrushed animation cel with inked contours and subtle analog print texture. Clean complete silhouette, generous margins above ears and around elbows. No beach, no seating, no laptop, no instruments, no text, no microphone, no glasses, no smile. The cat is the only object. Transparent background, crisp alpha matte. Portrait layout for a waist-up animation puppet.

### Lime dancer

Create one single full body Frontie for a 1990s funk music video, character identity and exact painted cel style from this reference: black fur, narrow golden eyes, stern deadpan front gaze, huge ears, rainbow crest, same elongated silhouette. New costume: lime green and black track jacket with neon pink piping, arms slightly out from the body and bent at elbows, legs wide; vintage oversized pants, white chunky trainers, gold chain. Front facing. Separate readable arm silhouettes, hands clearly visible, space between arms and torso to rig and animate. One figure only, isolated and true transparent background, full head and feet, no text, no props, no floor, no shadow. Portrait 2:3. Color accents follow the costume, fine hand-painted details. No smile.

### Pink dancer

Create one single full body Frontie for a 1990s funk music video, character identity and exact painted cel style from this reference: black fur, narrow golden eyes, stern deadpan front gaze, huge ears, rainbow crest, same elongated silhouette. New costume: hot pink and royal blue colorblock track jacket with white piping, both arms slightly out from the body with bent elbows at waist level, feet offset; vintage oversized pants, white chunky trainers, gold chain. Front facing. Separate readable arm silhouettes, hands clearly visible, space between arms and torso to rig and animate. One figure only, isolated and true transparent background, full head and feet, no text, no props, no floor, no shadow. Portrait 2:3. Color accents follow the costume, fine hand-painted details. No smile.
