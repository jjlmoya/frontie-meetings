export type MouthShape = { open: number; wide: number; teeth: number };

const shapes = {
  rest: { open: 0, wide: .44, teeth: 0 },
  open: { open: 1, wide: .58, teeth: .1 },
  spread: { open: .59, wide: 1, teeth: .57 },
  round: { open: .78, wide: .24, teeth: 0 },
  narrowed: { open: .22, wide: .68, teeth: .44 },
  lip: { open: .15, wide: .78, teeth: .74 },
} satisfies Record<string, MouthShape>;

type Cue = { es: string; words: number[]; spokenEnd: number };
type Phone = { shape: MouthShape; weight: number; seal?: true };
type Frame = { at: number; shape: MouthShape };

const pronunciations: Record<string, string> = {
  'front-line': 'front láin',
  pr: 'pe érre',
  snapshot: 'esnápchot',
  layout: 'léiaut',
  sx: 'ése ékis',
  diff: 'dif',
  major: 'méiyor',
  sprint: 'esprint',
};

export const PRISMA_VOICE_RATE = 100;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const lerp = (a: number, b: number, mix: number) => a + (b - a) * mix;
const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

export function samplePrismaVoice(samples: Uint8Array, time: number) {
  // RMS values represent the middle of their 10 ms source window.
  const cursor = time * PRISMA_VOICE_RATE - .5;
  const index = Math.floor(cursor);
  const read = (offset: number) => samples[index + offset] ?? 0;
  return lerp(read(0), read(1), cursor - index) / 255;
}

function articulation(word: string): Phone[] {
  const literal = word.toLowerCase().replace(/[^a-záéíóúüñ-]/g, '');
  const spoken = (pronunciations[literal] ?? literal)
    .replace(/qu(?=[eiéí])/g, 'k')
    .replace(/gu(?=[eiéí])/g, 'g')
    .replace(/rr/g, 'r')
    .replace(/ll/g, 'y')
    .replace(/ch/g, 'ç')
    .replace(/h/g, '')
    .replace(/y$/, 'i')
    .replace(/[ -]/g, '');

  return [...spoken].map((letter, index) => {
    const accented = 'áéíóú'.includes(letter);
    const prev = spoken[index - 1] ?? '';
    const next = spoken[index + 1] ?? '';
    const joinsVowel = /[aeiouáéíóúü]/.test(prev + next) && 'iuüy'.includes(letter);
    const weight = accented ? 4.7 : joinsVowel ? 2 : 3.45;
    if ('aá'.includes(letter)) return { shape: shapes.open, weight };
    if ('eéiíy'.includes(letter)) return { shape: shapes.spread, weight };
    if ('oóuúü'.includes(letter)) return { shape: shapes.round, weight };
    if ('mbpv'.includes(letter)) return { shape: shapes.rest, weight: 1.04, seal: true };
    if (letter === 'f') return { shape: shapes.lip, weight: .9 };
    return { shape: shapes.narrowed, weight: .78 };
  });
}

function timing(phones: Phone[], start: number, end: number, voice?: Uint8Array): Frame[] {
  if (!phones.length || end <= start) return [];
  const total = phones.reduce((sum, phone) => sum + phone.weight, 0);
  const length = end - start;
  const sealFloor = Math.min(.044, length * .15);
  const durations = phones.map(phone => Math.max(phone.seal ? sealFloor : 0, length * phone.weight / total));
  const scale = length / durations.reduce((sum, duration) => sum + duration, 0);
  let cursor = start;
  const spans = durations.map(duration => {
    const first = cursor;
    cursor += duration * scale;
    return { first, last: cursor };
  });
  return phones.flatMap((phone, index) => {
    const { first, last } = spans[index];
    let center = (first + last) / 2;
    if (phone.seal) {
      // Preserve a readable lip contact. For an internal consonant the
      // stem can place that contact slightly earlier or later in the span.
      if (voice && index > 0 && index < spans.length - 1) {
        const sample = (at: number) => samplePrismaVoice(voice, at);
        let score = sample(center);
        const estimate = center;
        for (const shift of [-.025, -.015, .015, .025]) {
          const at = estimate + shift;
          if (at < first || at > last) continue;
          const candidate = sample(at) + Math.abs(shift) * 2.5;
          if (candidate < score) { center = at; score = candidate; }
        }
      }
      const hold = Math.min(.017, (last - first) * .28, center - first, last - center);
      return [{ at: center - hold, shape: phone.shape }, { at: center + hold, shape: phone.shape }];
    }
    // A long note has one maintained vowel shape while the jaw follows the stem.
    const hold = Math.min(.09, Math.max(0, (last - first - .085) * .32));
    return hold ? [{ at: center - hold, shape: phone.shape }, { at: center + hold, shape: phone.shape }]
      : [{ at: center, shape: phone.shape }];
  });
}

export function buildPrismaMouth(cues: Cue[], voice?: Uint8Array) {
  return cues.map(cue => {
    const start = cue.words[0];
    const end = cue.spokenEnd;
    const frames: Frame[] = [{ at: start, shape: shapes.rest }];
    cue.es.split(/\s+/).forEach((word, index) => {
      frames.push(...timing(articulation(word), cue.words[index], cue.words[index + 1] ?? end, voice));
    });
    frames.push({ at: end, shape: shapes.rest });
    return { start, end, frames };
  });
}

export function samplePrismaMouth(track: ReturnType<typeof buildPrismaMouth>, time: number, level: number): MouthShape {
  const cue = track.findLast(({ start }) => time >= start);
  if (!cue || time >= cue.end) return shapes.rest;

  const index = cue.frames.findLastIndex(({ at }) => time >= at);
  const a = cue.frames[index];
  const b = cue.frames[index + 1];
  if (!a || !b) return shapes.rest;
  const travel = b.at - a.at;
  const transition = Math.min(.046, travel);
  const center = (a.at + b.at) / 2;
  const mix = smooth((time - center + transition / 2) / Math.max(transition, .001));
  const energy = smooth((level - .065) / .64);
  return {
    open: lerp(a.shape.open, b.shape.open, mix) * energy,
    wide: lerp(.44, lerp(a.shape.wide, b.shape.wide, mix), energy),
    teeth: lerp(a.shape.teeth, b.shape.teeth, mix) * energy,
  };
}
