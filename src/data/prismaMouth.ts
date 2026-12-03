const shapes = {
  rest: { open: 0, wide: .44, teeth: 0 },
  open: { open: 1, wide: .65, teeth: .12 },
  spread: { open: .58, wide: 1, teeth: .67 },
  round: { open: .76, wide: .28, teeth: 0 },
  narrowed: { open: .24, wide: .69, teeth: .57 },
  lip: { open: .17, wide: .79, teeth: .85 },
} as const;

type Shape = typeof shapes[keyof typeof shapes];
type Cue = { es: string; words: number[]; end: number };

const pronunciations: Record<string, string> = {
  'front-line': 'front lain',
  pr: 'pe erre',
  snapshot: 'esnapchot',
  layout: 'leiaut',
  sx: 'ese equis',
  diff: 'dif',
  major: 'meiyor',
  sprint: 'esprint',
};

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

function articulation(word: string) {
  const plain = word.toLowerCase().replace(/[^a-záéíóúüñ-]/g, '');
  const spoken = (pronunciations[plain] ?? plain)
    .replace(/qu(?=[eiéí])/g, 'k')
    .replace(/gu(?=[eiéí])/g, 'g')
    .replace(/ch/g, 'ç')
    .replace(/h/g, '')
    .replace(/y$/, 'i');

  return [...spoken].filter(letter => letter !== ' ' && letter !== '-').map(letter => {
    if ('aá'.includes(letter)) return { shape: shapes.open, weight: 3.6 };
    if ('eéií'.includes(letter)) return { shape: shapes.spread, weight: 3.3 };
    if ('oóuúü'.includes(letter)) return { shape: shapes.round, weight: 3.4 };
    if ('bmp'.includes(letter)) return { shape: shapes.rest, weight: .92 };
    if ('fv'.includes(letter)) return { shape: shapes.lip, weight: .8 };
    return { shape: shapes.narrowed, weight: .65 };
  });
}

export function buildPrismaMouth(cues: Cue[]) {
  return cues.map(cue => {
    const words = cue.es.split(' ');
    const frames: { at: number; shape: Shape }[] = [];
    words.forEach((word, i) => {
      const start = cue.words[i];
      const end = cue.words[i + 1] ?? cue.end;
      const phones = articulation(word);
      const total = phones.reduce((sum, phone) => sum + phone.weight, 0);
      let cursor = start;
      for (const { shape, weight } of phones) {
        const duration = (end - start) * weight / total;
        frames.push({ at: cursor + duration / 2, shape });
        cursor += duration;
      }
    });
    return { start: cue.words[0], end: cue.end, frames };
  });
}

export function samplePrismaMouth(track: ReturnType<typeof buildPrismaMouth>, time: number, level: number) {
  const cue = track.findLast(({ start }) => time >= start);
  if (!cue || time >= cue.end || !cue.frames.length) return shapes.rest;

  const index = cue.frames.findLastIndex(({ at }) => time >= at);
  const a = cue.frames[index] ?? { at: cue.start, shape: shapes.rest };
  const b = cue.frames[index + 1] ?? { at: cue.end, shape: shapes.rest };
  const transition = Math.min(.058, (b.at - a.at) * .82);
  const blend = smooth((time - (a.at + b.at - transition) / 2) / Math.max(transition, .001));
  const energy = smooth((level - .045) / .32);
  return {
    open: (a.shape.open + (b.shape.open - a.shape.open) * blend) * energy,
    wide: a.shape.wide + (b.shape.wide - a.shape.wide) * blend,
    teeth: (a.shape.teeth + (b.shape.teeth - a.shape.teeth) * blend) * energy,
  };
}
