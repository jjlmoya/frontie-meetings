# The Accusing Finger — visual direction

## Identity

Dark punk cabaret staged as a mock funeral and comic trial. The image language combines hand-cut punk zine shapes, rough charcoal/screen-print grain, distressed cream paper, ink-black silhouettes, vermilion and bruise-purple light. Frontie's black feline silhouette, large gold eyes, pointed ears, long tail and rainbow crest remain the identity anchors; **Frontie is the only cat**. Every coworker, choir member, Master of the Shell and accused character is human. Keep the comedy ceremonial and deadpan rather than horror-coded.

Reference comparison: the beach frame anchors Frontie's original anatomy and crest; the anime family supplies readable movement silhouettes; Prisma supplies the clean facial and paw acting; Eternal Rollout supplies a useful range from tired deadpan to alert accusation. The new zine-print treatment is distinct from those families.

## Three key shots

1. **Cold-open trial.** Full band and Frontie's voice hit together at 0:00. Frontie points from the first sung word; the paper trail stays blank and the choir remains offstage. The light swings across the human witnesses as Frontie points the light at the accused.
2. **The paper trail.** At 32.96 s, the anonymous human enters under the commit's red thread. The paper trail cards react line by line: a lucky green test, an overstuffed “tiny” PR, a conflict with one side missing, red CI, a flag as curtain, then a cleanup label. Keep every detail as a comic prop, never a screenshot of a real incident.
3. **Spotlight and final refrain.** At 75.08 s the bridge tightens the spotlight onto Frontie and the accused. On the instrumental break (89.36–102.30 s), the accused recoils from the red thread. The human choir enters at 102.30 s with the final refrain; the mirror reveals the anonymous culprit as the song's last line lands.

The selected full M4A master is 120.597 s. Word cues are aligned to the extracted Lead Vocal stem with DTW timestamps and then matched to the approved lyric. Preserve the full M4A tail and its original ending.

## Concept source

- `references/triptych-concept.png` — corrected generated triptych: Frontie is the single cat; all coworkers are humans. It establishes look and shot staging but is not production-ready layered art.
- `references/home-cover-concept.png` — corrected wide home-card concept with a human choir and human accused.
- `references/frontie-accuser-cutout.png`, `references/anonymous-human-cutout.png`, `references/human-choir.png`, `references/funeral-hall-background.png` — source art for the first production layers.
- Source character references: Frontie beach original, Anime first-light, Prisma storybook Frontie, and Eternal Rollout years-head; see `.agents/skills/canciones-con-video/references/frontie/index.md` for the library and provenance.

## Fictional props

The user explicitly chose fantasy for this song. The prop set includes a flaky test, a rushed PR, an unresolved conflict dressed up as resolved, red CI, a workaround and a cleanup label. These are comic inventions for the song, not claims about a specific real Front-Line incident. No visible SHA, author identity or repository file is shown.

## Current cut

The live cut is in `src/components/accusingFingerCut.ts`. It includes the
direct-to-camera opening, airborne commit receipts and the archive collapse.
Visual action follows the M4A clock. The older shot descriptions above record
the original concept.

The current lyric cues use constrained Wav2Vec2 alignment on
`stems/0 Lead Vocal.wav`. Keep stems local. The checked-in playback file,
word cues and vocal envelope are sufficient to run the scene. The original
Whisper reports are retained as production references.
