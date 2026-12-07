import lyricData from '../../public/assets/accusing-finger/lyrics.json';
import { clamp, ease } from './accusingFingerCut';

const pr = lyricData.lines[10];
const cleanup = lyricData.lines[18];

// Quick triplets punctuate the accusations, with a final wider sheet
// slamming into the start of “cleanup”.
const cleanupHits = [
  cleanup.words[0].start + .19, cleanup.words[1].start + .085, cleanup.words[1].start + .215,
  cleanup.words[1].start + .355, cleanup.words[1].start + .475,
  cleanup.words[2].start + .05, cleanup.words[3].start + .02, cleanup.words[3].start + .15,
  cleanup.words[3].start + .275, cleanup.words[3].start + .41, cleanup.words[3].start + .55,
  cleanup.words[3].start + .69, cleanup.words[4].start + .055,
  cleanup.words[5].start + .04, cleanup.words[5].start + .17, cleanup.words[5].start + .30,
  cleanup.words[5].start + .43, cleanup.words[6].start + .035, cleanup.words[7].start + .16,
];

const barrages: Record<number, readonly number[]> = {
  10: [pr.words[2].start, pr.words[3].start, pr.words[5].start, pr.words[7].start],
  18: cleanupHits,
};

export function barrageAt(line: number, time: number, motion: boolean) {
  const cues = barrages[line];
  if (!cues) return null;
  const rapid = line === 18;
  const hitCount = cues.filter((hit) => hit <= time).length;
  const last = cues[hitCount - 1];
  const contact = last !== undefined;
  const sinceHit = contact ? time - last : Infinity;
  const finalHit = rapid && hitCount === cues.length;
  const force = finalHit ? 1.65 : rapid ? 1.12 : 1;
  const jolt = motion && contact
    ? force * (rapid
      ? ease(sinceHit / .036) * (1 - ease((sinceHit - .036) / (finalHit ? .32 : .125)))
      : ease(sinceHit / .09) * (1 - ease((sinceHit - .09) / .37)))
    : 0;
  const drive = motion && rapid ? ease(hitCount / cues.length) * 11 : 0;

  let windup = 0;
  const sheets = cues.flatMap((hit, index) => {
    const delta = time - hit;
    const finisher = rapid && index === cues.length - 1;
    const flight = rapid ? finisher ? .225 : .152 + (index % 3) * .02 : .45 + index * .026;
    windup = Math.max(windup, delta < 0 && delta > -flight ? Math.sin(Math.PI * (1 + delta / flight)) : 0);
    const lifetime = rapid && !finisher ? .31 : .68;
    if (!motion || delta < -flight || delta >= lifetime) return [];
    const direction = index % 2 ? 1 : -1;
    const progress = clamp(1 + delta / flight);
    const rebound = ease(delta / (rapid ? .22 : .36));
    const scatter = rapid ? index % 4 : index;
    return [{
      key: index,
      progress: rapid ? progress ** 1.25 : progress,
      dx: rebound * (-4 + scatter * 2.5),
      dy: rapid
        ? -Math.sin(progress * Math.PI) * (direction * 3 + scatter * 1.1) +
          progress * (scatter - 1.5) * 1.15 + rebound * direction * (8 + scatter * 1.5)
        : -Math.sin(progress * Math.PI) * (8 + index * 2) + rebound * direction * (10 + index * 1.65),
      angle: -70 + index * 39 + progress * 130 + rebound * direction * 165,
      squash: 1 - .5 * Math.max(0, 1 - Math.abs(delta) / (rapid ? .043 : .064)),
      size: finisher ? 1.6 : rapid ? .62 + (index % 4) * .13 : 1,
      opacity: 1 - clamp((delta - lifetime * .48) / (lifetime * .52)),
    }];
  });
  return { jolt, windup: motion ? windup : 0, contact, sheets, drive, rapid };
}
