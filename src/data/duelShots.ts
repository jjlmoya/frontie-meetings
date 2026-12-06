const plates = [
  ['opening', 'court', 'clock', 'belfry'],
  ['court', 'opening', 'belfry', 'junction'],
  ['clock', 'junction', 'belfry', 'clock'],
  ['junction', 'clock', 'court', 'junction'],
  ['foundry', 'scale', 'foundry', 'court'],
  ['scale', 'foundry', 'scale', 'vault'],
  ['bridge', 'belfry', 'junction', 'bridge'],
  ['vault', 'bridge', 'vault', 'bridge'],
] as const;

export const duelShots = plates.flatMap((act, scene) => act.map((plate, phrase) => {
  const light = scene % 2 === 1;
  const direction = light ? 1 : -1;
  const side = [50, 29, 68, 46][phrase];
  return {
    plate,
    light,
    x: light ? 100 - side : side,
    y: [65, 53, 78, 42][phrase] + (scene % 3) * 2,
    zoom: [102, 119, 111, 130][phrase] + scene * .45,
    lean: direction * [1.4, 3.2, 1.8, 3.8][phrase],
    sweep: [.45, .34, .4, .49][phrase],
    slant: [5, -12, 14, -8][phrase],
  };
}));

export type DuelShot = (typeof duelShots)[number];
export const duelCoda = [
  { start: 113.76, shot: { ...duelShots[30], plate: 'vault', light: false, zoom: 109, x: 56, y: 66 }, light: 1, dark: 2 },
  { start: 117.72, shot: { ...duelShots[10], plate: 'junction', light: true, zoom: 106, x: 51, y: 73 }, light: 5, dark: 5 },
  { start: 122.56, shot: { ...duelShots[28], plate: 'vault', light: false, zoom: 114, x: 46, y: 57 }, light: 5, dark: 5 },
  { start: 127.88, shot: { ...duelShots[0], light: true, zoom: 102, lean: 0 }, light: 1, dark: 0 },
] satisfies { start: number; shot: DuelShot; light: number; dark: number }[];
export const duelPlates = [...new Set([...duelShots, ...duelCoda.map(frame => frame.shot)].map(shot => shot.plate))];

export function duelShotWipe(progress: number, light: boolean, slant: number) {
  const edge = light ? -15 + 130 * progress : 115 - 130 * progress;
  const top = edge + slant;
  const waist = edge - slant * .35;
  const hip = edge + slant * .65;
  const foot = edge - slant;
  const seam = `${top}% 0,${waist}% 34%,${hip}% 61%,${foot}% 100%`;
  const clip = light
    ? `polygon(0 0,${seam},0 100%)`
    : `polygon(${seam},100% 100%,100% 0)`;
  const rim = `polygon(${seam},${foot + 3}% 100%,${hip + 3}% 61%,${waist + 3}% 34%,${top + 3}% 0)`;
  return { clip, rim };
}
