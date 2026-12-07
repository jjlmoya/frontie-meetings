import lyricData from '../../public/assets/accusing-finger/lyrics.json';

export const art = '/assets/accusing-finger/layers/';
export const plates = {
  stage: 'funeral-hall-background.webp',
  vault: 'set-archive-palace.webp',
  tests: 'set-ci-foundry.webp',
  diff: 'set-paper-storm.webp',
  mirror: 'set-mirror-stage.webp',
  eyes: 'shot-look-at-me.webp',
  lens: 'shot-point-at-lens.webp',
  rupture: 'set-archive-rupture.webp',
  void: 'set-archive-void.webp',
} as const;

type Plate = keyof typeof plates;
type Blocking = 'solo' | 'face' | 'reverse' | 'trial' | 'cast' | 'press' | 'chase' | 'glass' | 'direct' | 'plunge';
type Action = 'trace' | 'reveal' | 'summon' | 'shove' | 'rerun' | 'flood' | 'tear' | 'alarm' | 'flag' | 'squash' | 'verdict' | 'escape' | 'trapdoor' | 'fall' | 'sentence';
type Cut = [at: number, plate: Plate, blocking: Blocking, action?: Action];

// Transient peaks measured on the full M4A. The rupture and the drop
// happen on separate accents before the cut into the shaft.
export const collapse = {
  crack: 92.114,
  drop: 92.544,
  shaft: 93.384,
  return: 96.354,
  finalSummon: 99.314,
};

const cutOn = (line: number) => lyricData.lines[line].start;
export const edit: Cut[] = [
  [0, 'stage', 'face'],
  [lyricData.lines[0].words[3].start, 'eyes', 'direct'],
  [lyricData.lines[0].words[7].start, 'lens', 'direct'],
  [cutOn(1), 'vault', 'solo', 'trace'],
  [cutOn(2), 'vault', 'reverse', 'reveal'],
  [cutOn(3), 'stage', 'trial', 'reveal'],
  [cutOn(4), 'vault', 'cast', 'summon'],
  [cutOn(5), 'vault', 'chase', 'shove'],
  [cutOn(6), 'stage', 'trial'],
  [cutOn(7), 'stage', 'face'],
  [cutOn(8), 'tests', 'press', 'rerun'],
  [cutOn(9), 'tests', 'reverse', 'rerun'],
  [cutOn(10), 'vault', 'trial', 'trace'],
  [cutOn(11), 'diff', 'press', 'flood'],
  [cutOn(12), 'diff', 'cast', 'tear'],
  [cutOn(13), 'diff', 'reverse', 'tear'],
  [cutOn(14), 'tests', 'press', 'alarm'],
  [cutOn(15), 'tests', 'chase', 'alarm'],
  [cutOn(16), 'tests', 'cast', 'flag'],
  [cutOn(17), 'tests', 'reverse', 'alarm'],
  [cutOn(18), 'diff', 'press', 'squash'],
  [cutOn(19), 'stage', 'trial'],
  [cutOn(20), 'tests', 'face'],
  [cutOn(21), 'vault', 'reverse', 'reveal'],
  [cutOn(22), 'vault', 'chase', 'summon'],
  [cutOn(23), 'stage', 'trial', 'reveal'],
  [lyricData.lines[23].end + .06, 'diff', 'chase', 'escape'],
  [collapse.crack, 'rupture', 'plunge', 'trapdoor'],
  [collapse.shaft, 'void', 'plunge', 'fall'],
  [collapse.return, 'mirror', 'reverse', 'reveal'],
  [collapse.finalSummon, 'stage', 'cast', 'summon'],
  [cutOn(24), 'stage', 'trial', 'sentence'],
  [cutOn(25), 'mirror', 'reverse', 'reveal'],
  [cutOn(26), 'stage', 'trial'],
  [cutOn(27), 'mirror', 'glass', 'verdict'],
  [lyricData.lines[27].end, 'mirror', 'glass', 'verdict'],
];

export const clamp = (n: number) => Math.min(1, Math.max(0, n));
export const ease = (n: number) => 1 - (1 - clamp(n)) ** 3;
export const ramp = (t: number, start: number, end: number) => clamp((t - start) / (end - start));
