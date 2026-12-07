import lyricData from '../../public/assets/accusing-finger/lyrics.json';
import { clamp, ease } from './accusingFingerCut';

const pr = lyricData.lines[10];
const cleanup = lyricData.lines[18];

const barrages: Record<number, readonly number[]> = {
  10: [pr.words[2].start, pr.words[3].start, pr.words[5].start, pr.words[7].start],
  18: [cleanup.words[1].start + .12, cleanup.words[3].start, cleanup.words[7].start],
};

export function barrageAt(line: number, time: number, motion: boolean) {
  const cues = barrages[line];
  if (!cues) return null;
  const sinceHit = time - lastHit(cues, time);
  const contact = Number.isFinite(sinceHit) && sinceHit >= 0;
  const jolt = motion && contact ? ease(sinceHit / .09) * (1 - ease((sinceHit - .09) / .37)) : 0;
  let windup = 0;
  const sheets = cues.flatMap((hit, index) => {
    const delta = time - hit;
    const flight = index === 0 && line === 18 ? .31 : .45 + index * .026;
    windup = Math.max(windup, delta < 0 && delta > -flight ? Math.sin(Math.PI * (1 + delta / flight)) : 0);
    if (!motion || delta < -flight || delta >= .68) return [];
    const direction = index % 2 ? 1 : -1;
    const progress = clamp(1 + delta / flight);
    const rebound = ease(delta / .36);
    return [{
      key: index,
      progress,
      dx: rebound * (-4 + index * 2.5),
      dy: -Math.sin(progress * Math.PI) * (8 + index * 2) + rebound * direction * (10 + index * 1.65),
      angle: -70 + index * 39 + progress * 130 + rebound * direction * 165,
      squash: 1 - .5 * Math.max(0, 1 - Math.abs(delta) / .064),
      opacity: 1 - clamp((delta - .43) / .25),
    }];
  });
  return { jolt, windup: motion ? windup : 0, contact, sheets };
}

function lastHit(cues: readonly number[], time: number) {
  let latest = -Infinity;
  for (const hit of cues) if (hit <= time) latest = hit;
  return latest;
}
