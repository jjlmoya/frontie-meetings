'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import Image from 'next/image';
import { PRISMA_ASSETS, PRISMA_AUDIO, PRISMA_DURATION, PRISMA_TITLE } from '@/data/prisma';
import { buildPrismaMouth, samplePrismaMouth } from '@/data/prismaMouth';
import lyrics from '@/data/prismaLyrics.json';
import styles from './PrismaExperience.module.css';

const chapters = [
  { start: 0, story: 'Tabs', group: 'Navigation', label: 'Figma / Product PR', scene: 'tabs' },
  { start: 10.785, story: 'Glyph', group: 'Iconography', label: 'Mexico', scene: 'mexico' },
  { start: 24.333, story: 'Snapshot', group: 'Components', label: 'Visual review', scene: 'snapshot' },
  { start: 36.509, story: 'Glyph', group: 'Iconography', label: 'Poland', scene: 'poland' },
  { start: 51.199, story: 'Accordion', group: 'Components', label: 'Shared / Product layout', scene: 'accordion' },
  { start: 66.281, story: 'HighlightedCard', group: 'Components', label: 'Major versions', scene: 'versions' },
  { start: 95.512, story: 'Snapshot', group: 'Components', label: 'Visual review', scene: 'snapshot' },
  { start: 106.833, story: 'Card', group: 'Components', label: 'Product PR', scene: 'finale' },
] as const;
const navigation = [
  ['Navigation', 'Tabs'],
  ['Iconography', 'Glyph'],
  ['Components', 'Snapshot', 'Accordion', 'HighlightedCard', 'Card'],
];
const mouthTrack = buildPrismaMouth(lyrics);
type Scene = typeof chapters[number]['scene'];
type Entrance = 'rail' | 'peek' | 'popover' | 'lens' | 'stunt';
type Playback = { time: number; beat: number; voice: number };
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const phase = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const clockText = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;

function Art({ file, className = '', style }: { file: string; className?: string; style?: CSSProperties }) {
  return <Image alt="" width={900} height={440} className={`${styles.art} ${className}`} draggable={false} unoptimized src={`${PRISMA_ASSETS}/${file}`} style={style} />;
}

function Product({ type, name, file, className = '', style }: { type: string; name: string; file: string; className?: string; style?: CSSProperties }) {
  return (
    <div className={`${styles.product} ${className}`} style={style}>
      <div className={styles.productBar}><span>{type}</span><b>{name}</b></div>
      <Art file={file} />
    </div>
  );
}

const accordionSocket = { x: 51.29, y: 57.1 };
const accordionThrow = 5.61;
const accordionCatch = 7.84;

function accordionMotion(t: number) {
  const unload = phase(t, 4.24, accordionThrow);
  const docked = phase(t, 8.56, 11.55);
  const carry = unload * (1 - docked);
  const flight = clamp((t - accordionThrow) / (accordionCatch - accordionThrow));
  const arc = 4 * flight * (1 - flight);
  const grip = {
    x: accordionSocket.x - 6.8 * carry + 17.4 * flight * (1 - docked),
    y: accordionSocket.y - 5.7 * carry - 22.5 * arc,
  };
  return {
    grip,
    angle: -8 * carry + 44 * Math.sin(Math.PI * 2 * flight) * arc,
    spring: phase(t, 4.26, 4.94) * (1 - phase(t, 8.4, 10.1)),
    held: phase(t, 3.4, 4.23) * (1 - phase(t, accordionThrow, accordionThrow + .17))
      + phase(t, accordionCatch - .25, accordionCatch) * (1 - phase(t, 11.62, 12.22)),
    docked,
  };
}

function tabMotion(t: number) {
  const arrive = phase(t, 5.42, 6.03);
  const shove = phase(t, 6.03, 6.58);
  const settle = phase(t, 6.58, 7.19);
  return {
    grip: { x: 68 - 8 * arrive - 10 * shove + 2.6 * settle, y: 48 - 2 * shove + 2 * settle },
    angle: 10 - 15 * shove + 7 * settle,
    held: phase(t, 5.45, 6.03) * (1 - phase(t, 6.69, 7.44)),
    arrive,
    shove,
  };
}

function mexicoMotion(t: number) {
  const fall = phase(t, 7.83, 8.29);
  return {
    grip: { x: 52.3 - 10.1 * fall, y: 48.6 + 8.2 * fall },
    fall,
    held: phase(t, 7.79, 7.92) * (1 - phase(t, 8.02, 8.14)),
  };
}

function polishMotion(t: number) {
  const turn = phase(t, 7.31, 8.44);
  const press = Math.sin(Math.PI * turn);
  const latch = phase(t, 7.31, 7.61);
  return {
    turn,
    grip: { x: 47.1 + 4.2 * latch - 4.2 * phase(t, 8.26, 8.53), y: 55 + 3.15 * press },
    held: phase(t, 7.31, 7.61) * (1 - phase(t, 8.43, 9.16)),
    press,
  };
}

function frontieAtGrip(grip: { x: number; y: number }, angle: number, scale: number) {
  // Stage-space distance from the local rotation origin to the paw in the source PNG.
  const sceneHeight = 100 * 9 / 16;
  const puppetHeight = 31 * 4 / 3;
  const radians = angle * Math.PI / 180;
  const pawX = (0.907 - .5) * 31 * scale;
  const pawY = (.384 - .92) * puppetHeight * scale;
  const offsetX = pawX * Math.cos(radians) - pawY * Math.sin(radians);
  const offsetY = pawX * Math.sin(radians) + pawY * Math.cos(radians);
  return {
    x: grip.x - offsetX,
    floor: 100 - (grip.y * sceneHeight / 100 + .08 * puppetHeight - offsetY) / sceneHeight * 100,
  };
}

const entrances: readonly Entrance[] = [
  'rail', 'rail', 'peek', 'stunt', 'popover', // Title and PR review
  'peek', 'peek', 'stunt', 'popover',        // Mexico
  'popover', 'peek', 'lens', 'lens',         // First snapshot
  'rail', 'peek', 'stunt', 'popover',        // Poland
  'peek', 'stunt', 'stunt', 'stunt',         // Accordion
  'rail', 'lens', 'lens', 'popover', 'popover', 'stunt', 'popover', 'lens', // Versions
  'popover', 'peek', 'lens', 'peek',         // Snapshot reprise
  'peek', 'rail', 'popover',                 // Sprint
];

function castAt(time: number) {
  const cueIndex = lyrics.findLastIndex(cue => time >= cue.words[0]);
  const castIndex = cueIndex + 1;
  const kind = entrances[castIndex];
  let beginning = castIndex;
  while (beginning > 0 && entrances[beginning - 1] === kind) beginning -= 1;
  let ending = castIndex + 1;
  while (ending < entrances.length && entrances[ending] === kind) ending += 1;
  const start = lyrics[beginning - 1]?.words[0] ?? 0;
  const end = lyrics[ending - 1]?.words[0] ?? PRISMA_DURATION;
  return { kind, start, end };
}

function FrontieFace({ kind, t, time, voice, exit }: { kind: Exclude<Entrance, 'stunt'>; t: number; time: number; voice: number; exit: number }) {
  const mouth = samplePrismaMouth(mouthTrack, time, voice);
  const spring = phase(t, 0, .34);
  const pose = kind === 'peek' ? 'grin' : kind === 'popover' ? 'warning' : 'close';
  const face = {
    grin: ['52%', '85%'],
    warning: ['57%', '61%'],
    close: ['60.8%', '58.5%'],
  }[pose];
  return (
    <div className={styles.faceEntrance} data-entrance={kind} style={{
      '--spring': spring,
      '--exit': exit,
      '--peek': `${2.5 * Math.sin(t * 2.8)}%`,
      '--mouthX': face[0],
      '--mouthY': face[1],
      '--mouthHeight': `${.25 + 2.9 * mouth.open}%`,
      '--mouthWidth': `${2.7 + 4.2 * mouth.wide}%`,
      '--mouthOpacity': clamp(mouth.open * 5),
    } as CSSProperties}>
      <div className={styles.faceAperture}>
        <div className={styles.faceArt}>
          <Art file={`storybook-frontie-${pose}.webp?v=2`} />
          {pose === 'grin' ? <span className={styles.grinLip} /> : <span className={styles.mouth} />}
        </div>
      </div>
      {kind === 'popover' && <Art className={styles.faceSwitch} file="story-switch.png" />}
      {kind === 'lens' && <Art className={styles.lensGlyph} file="glyph-search.webp" />}
    </div>
  );
}

function CanvasAction({ scene, t, encore }: { scene: Scene; t: number; encore: boolean }) {
  switch (scene) {
    case 'tabs': {
      const tab = tabMotion(t);
      const touch = phase(t, 6.05, 6.3) - phase(t, 6.58, 7);
      return <>
        <strong className={styles.wordprint}>DIFF<span>.</span></strong>
        <Product type="Tabs" name="Figma" file="tabs.png" className={styles.design} style={{ rotate: `${-9 + 3 * tab.shove}deg` }} />
        <Product type="Tabs" name="Product PR" file="tabs-pr.png" className={styles.pull} style={{
          left: `${tab.grip.x}%`,
          top: `${tab.grip.y - 8}%`,
          rotate: `${tab.angle}deg`,
          opacity: tab.arrive,
        }} />
        <span className={styles.canvasGrip} aria-hidden="true" style={{
          left: `${tab.grip.x}%`, top: `${tab.grip.y}%`, opacity: tab.arrive, '--touch': touch,
        } as CSSProperties} />
        <div className={styles.measure} style={{ opacity: phase(t, 6.72, 7.4) }}>Active tab changed</div>
        <Art file="field-label-inner.png" className={styles.figmaLabel} style={{ translate: `0 ${-94 * (1 - phase(t, 3.5, 4.05))}%`, opacity: phase(t, 3.5, 4.05) }} />
        <Art file="field-label-outer.png" className={styles.prLabel} style={{ translate: `${109 * (1 - tab.arrive)}% 0` }} />
        <Art file="story-diff-chip.png" className={styles.diffChip} style={{ scale: phase(t, 6.7, 7.3) }} />
      </>;
    }
    case 'mexico': {
      const mexico = mexicoMotion(t);
      const impact = mexico.fall;
      const lift = phase(t, 1, 3.1);
      const offended = Math.sin(Math.PI * phase(t, 10.35, 10.9));
      const crestExit = phase(t, 10.59, 10.89);
      return <>
        <strong className={styles.wordprint}>500<span> KB</span></strong>
        <div className={`${styles.flagDoc} ${styles.flagLoad}`} style={{
          left: `${mexico.grip.x}%`,
          top: `${mexico.grip.y - 20.25}%`,
          rotate: `${-12 + 21 * impact}deg`,
          scale: .58 + lift * .35 + impact * .16,
        }}>
          <div className={styles.productBar}><span>Glyph</span><b>flags/mx</b></div>
          <div className={styles.flag}><Art file="mx-field.webp" /><Art file="mx-crest.webp" className={styles.crest} style={{
            opacity: 1 - crestExit,
            scale: 1 + .45 * offended - .6 * crestExit,
            rotate: `${-16 * offended - 13 * crestExit}deg`,
            translate: `${-12 * crestExit}% ${-26 * crestExit}%`,
          }} /></div>
          <strong className={styles.weight} style={{ opacity: phase(t, 7.78, 8.16) }}>¡MEDIO MEGA!</strong>
        </div>
        <Art file="histogram.png" className={styles.histogram} />
        <Art file="story-alert.png" className={styles.storyAlert} style={{ translate: `${-130 * (1 - impact)}% 0`, opacity: 1 - phase(t, 10.28, 11.03) }} />
        <Art file="glyph-warning.webp" className={styles.warningGlyph} style={{ scale: impact * (1 + .21 * offended) * (1 - phase(t, 10.45, 11.05)), rotate: `${-11 + 12 * offended}deg` }} />
      </>;
    }
    case 'snapshot': {
      const clampOn = phase(t, 2.05, 2.76);
      const nudge = Math.sin(Math.PI * phase(t, 2.05, 5.2));
      return <>
        <strong className={styles.wordprint}>{encore ? 'REVIEW' : 'SNAP'}<span>.</span></strong>
        <Art file="story-button.png" className={styles.compare} style={{ scale: 1 + .26 * nudge }} />
        <div className={styles.snapshotFrame} style={{ scale: 1.18 - .22 * clampOn }}><i /><i /><i /><i /></div>
        <Product type={encore ? 'HighlightedCard' : 'Tabs'} name="Figma" file={encore ? 'highlighted-positive.png' : 'tabs.png'} className={styles.snapshotOne} style={{ rotate: `${-8 + nudge * 4}deg`, translate: `${14 * clampOn}% 0` }} />
        <Product type="HighlightedCard" name="Product PR" file={encore ? 'highlighted-positive.png' : 'highlighted-warning.png'} className={styles.snapshotTwo} style={{ rotate: `${8 - nudge * 4}deg`, translate: `${-10 * clampOn}% 0` }} />
      </>;
    }
    case 'poland': {
      const polish = polishMotion(t);
      const corrected = polish.turn > .98;
      return <>
        <strong className={styles.wordprint}>180<span>°</span></strong>
        <div className={styles.flagDoc} style={{ top: '29.4%', rotate: `${3.5 * polish.press}deg` }}>
          <div className={styles.productBar}><span>Glyph</span><b>flags/pl</b></div>
          <Art file="pl.webp" style={{ transform: `perspective(70cqw) rotateX(${180 * (1 - polish.turn)}deg)` }} />
          <span className={styles.flagState} data-fixed={corrected}><Art file={corrected ? 'glyph-check.webp' : 'glyph-warning.webp'} />{corrected ? 'Corrected' : 'Diff detected'}</span>
        </div>
        <div className={styles.flagHandle} style={{ left: `${polish.grip.x}%`, top: `${polish.grip.y}%`, rotate: `${-18 * polish.press}deg` }}>
          <Art file="story-switch.png" />
        </div>
      </>;
    }
    case 'accordion': {
      const row = accordionMotion(t);
      const flash = phase(t, 11.37, 11.55) - phase(t, 11.68, 12.25);
      return <>
        <strong className={styles.wordprint}>sx<span>.</span></strong>
        <div className={styles.accordion} style={{ '--seated': flash } as CSSProperties}>
          <div className={styles.productBar}><span>Accordion</span><b>Layout</b></div>
          <div className={styles.rowSocket} />
          <code className={styles.patch} style={{ scale: phase(t, 6.35, 7.02), translate: `0 ${-27 * row.docked}%` }}>sx</code>
        </div>
        <Art file="accordion.png" className={styles.topRow} style={{ left: `${50 + 4.4 * row.spring}%`, top: `${35 - 4.2 * row.spring}%`, rotate: `${8 * row.spring}deg` }} />
        <Art file="accordion.png" className={styles.bottomRow} style={{
          left: `${row.grip.x - 1.29}%`, top: `${row.grip.y - 22.1}%`, rotate: `${row.angle}deg`,
        }} />
      </>;
    }
    case 'versions':
      return <>
        <strong className={styles.wordprint}>+15<span>.</span></strong>
        <div className={styles.stack}>
          {Array.from({ length: 15 }, (_, i) => {
            const appear = i === 0 ? 8.6 : 12.1 + (i - 1) * .74;
            const entered = phase(t, appear, appear + .42);
            return <div key={i} className={styles.release} aria-hidden={entered === 0} style={{ opacity: entered,
              bottom: `${20 + 4.1 * i}%`,
              zIndex: i + 4,
              transform: `translate(${(1 - entered) * 104 + (i - 5) * 2.2}%, ${(1 - entered) * -138}%) rotate(${(i % 3 - 1) * 4}deg)` }}>
              <span>Release</span><strong>{String(i + 1).padStart(2, '0')}</strong>
            </div>;
          })}
          <Product type="HighlightedCard" name="Dependencies" file="highlighted-dependency.png" className={styles.releaseBase} />
          <Art file="story-badge.png" className={styles.releaseBadge} style={{ scale: phase(t, 21.8, 22.42) }} />
        </div>
      </>;
    case 'finale': {
      const line = t < 3.52 ? 'Próximo sprint' : t < 6.51 ? '¿De qué año?' : '¡Quieto ahí!';
      return <div className={styles.finalNotice}><span>Product PR</span><strong>{line}</strong>
        <Art file="glyph-calendar.webp" className={styles.calendarGlyph} style={{ rotate: `${-16 * phase(t, 3.45, 4.4)}deg` }} />
      </div>;
    }
  }
}

type Beat = readonly [at: number, x: number, floor: number, tilt: number, scale: number];
const animation: Record<Scene, readonly Beat[]> = {
  tabs: [[0, 13, 14, -12, .73], [1.3, 29, 21, 7, .82], [2.4, 33, 37, 10, .82],
    [3.4, 35, 18, -6, .9], [4.57, 55, 22, 9, .92], [5.45, 54, 15, 2, 1],
    [6.8, 47, 17, -9, 1.025], [8.14, 43, 29, -15, .95], [9.28, 62, 21, 11, .83], [10.87, 67, 14, -4, .73]],
  mexico: [[0, 74, 15, 6, .71], [1.6, 73, 28, -10, .74], [2.8, 69, 43, 4, .71],
    [3.58, 65, 15, 10, .84], [4.64, 34, 20, -14, .92], [5.76, 35, 15, 2, 1],
    [6.88, 41, 16, 9, 1], [7.6, 24, 23, -29, .89], [8.45, 19, 13, -2, .82], [10.13, 82, 31, 13, .7], [13.5, 76, 14, -3, .7]],
  snapshot: [[0, 49, 41, -11, .64], [1, 49, 22, 8, .83], [1.95, 48, 16, 0, .87],
    [2.43, 42, 23, -26, .93], [3.24, 29, 29, -7, .88], [4.15, 29, 19, 3, .9], [6.68, 61, 43, 17, .7],
    [8.6, 65, 17, 7, .88], [10.15, 76, 21, -11, .76], [12.5, 70, 13, -3, .7]],
  poland: [[0, 79, 16, 1, .7], [1.58, 76, 38, 6, .72], [3.64, 54, 33, -10, .74], [4.88, 36, 16, 2, .97],
    [6.42, 41, 16, 10, 1], [7.5, 40, 18, 19, 1], [8.42, 47, 16, -12, .94], [9.67, 70, 25, 16, .78], [13.8, 78, 13, 5, .76]],
  accordion: [[0, 67, 14, 1, .69], [1.3, 68, 39, 11, .76], [2.6, 51, 35, -7, .79], [3.5, 38, 16, 0, .92],
    [4.7, 42, 16, 11, 1], [5.4, 42, 23, 16, .96], [6.81, 64, 46, 34, .77], [8.26, 79, 15, 17, .71],
    [9.6, 72, 17, -7, .83], [11.1, 41, 24, -12, .81], [12, 39, 17, 2, .9], [15.1, 28, 14, -7, .79]],
  versions: [[0, 71, 15, 4, .72], [1.6, 70, 35, 8, .75], [3.1, 55, 32, -8, .82], [4.92, 40, 16, 0, .93],
    [7.88, 41, 17, 8, .98], [9.82, 44, 16, 7, 1], [13.92, 42, 15, -4, .91], [17.12, 39, 16, -5, .89],
    [19.25, 30, 25, -19, .81], [20.4, 23, 15, -2, .86], [22.9, 18, 27, -16, .71], [24.26, 13, 12, 7, .66],
    [26, 69, 34, 15, .65], [28.8, 78, 18, -5, .68]],
  finale: [[0, 73, 25, 12, .8], [1.4, 72, 15, -8, .91], [3.43, 29, 30, -12, .8], [4.45, 31, 15, 1, .96],
    [6.65, 42, 20, 9, 1.12], [7.88, 42, 16, -5, 1.08], [9.6, 31, 13, -10, .88]],
};

function Frontie({ scene, t, time, voice }: { scene: Scene; t: number; time: number; voice: number }) {
  const frames = animation[scene];
  const index = frames.findLastIndex(([at]) => at <= t);
  const [start, x, floor, tilt, scale] = frames[index];
  const [end, nextX, nextFloor, nextTilt, nextScale] = frames[index + 1] ?? frames[index];
  const mix = (a: number, b: number) => a + (b - a) * phase(t, start, end === start ? end + .01 : end);
  const hidden = (scene === 'tabs' && t < 3.5) || (scene === 'mexico' && (t < 3.72 || t >= 10.03))
    || (scene === 'accordion' && t < 3.4) || (scene === 'versions' && (t < 4.5 || t > 24.9))
    || (scene === 'poland' && (t < 3.45 || t > 10)) || (scene === 'finale' && t < 2.9);
  const tumble = (scene === 'accordion' && t >= accordionThrow + .17 && t < accordionCatch - .25)
    || (scene === 'mexico' && t >= 8.11 && t < 8.74)
    || (scene === 'snapshot' && t >= 2.26 && t < 3.28)
    || (scene === 'versions' && t >= 18.21 && t < 20.25);
  const pose = tumble ? 'fall' : hidden ? 'peek' : 'reach';
  const face = {
    fall: ['50.5%', '36.5%'],
    peek: ['29%', '42%'],
    reach: ['59.4%', '33.3%'],
  }[pose];
  const flip = pose === 'peek' && (scene === 'tabs' || scene === 'versions');
  const file = pose === 'reach' ? 'storybook-frontie.webp?v=2' : `storybook-frontie-${pose}.webp?v=2`;
  const mouth = samplePrismaMouth(mouthTrack, time, voice);
  const prop = scene === 'accordion' ? accordionMotion(t)
    : scene === 'tabs' ? tabMotion(t)
    : scene === 'mexico' ? mexicoMotion(t)
    : scene === 'poland' ? polishMotion(t)
    : undefined;
  const poseScale = mix(scale, nextScale);
  const lean = mix(tilt, nextTilt);
  const aligned = prop ? frontieAtGrip(prop.grip, lean, poseScale) : undefined;
  const hold = pose === 'reach' ? prop?.held ?? 0 : 0;
  const stageX = mix(x, nextX);
  const stageFloor = mix(floor, nextFloor);
  return (
    <div className={styles.frontie} data-pose={pose} style={{
      zIndex: hidden ? 2 : 5,
      '--frontieX': `${stageX + ((aligned?.x ?? stageX) - stageX) * hold}%`,
      '--floor': `${stageFloor + ((aligned?.floor ?? stageFloor) - stageFloor) * hold}%`,
      '--lean': `${lean}deg`,
      '--size': poseScale,
      '--direction': flip ? -1 : 1,
      '--mouthX': face[0],
      '--mouthY': face[1],
      '--wrist': `${(Math.sin(t * 3.7) * 2.3 + 2.2 * (1 - poseScale)) * (1 - hold)}deg`,
      '--mouthHeight': `${.25 + 2.2 * mouth.open}%`,
      '--mouthWidth': `${2.6 + 3.4 * mouth.wide}%`,
      '--mouthOpacity': clamp(mouth.open * 5),
    } as CSSProperties}>
      <div className={styles.puppet}>
        <Art file={file} />
        {pose === 'reach' && <Art file="storybook-frontie-arm.webp?v=2" className={styles.frontieArm} />}
        {pose !== 'fall' && <span className={styles.mouth} />}
      </div>
    </div>
  );
}

export function PrismaExperience() {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(.72);
  const [failure, setFailure] = useState(false);
  const [clock, setClock] = useState<Playback>({ time: 0, beat: 0, voice: 0 });

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const controller = new AbortController();
    let envelope: Uint8Array | undefined;
    let previous = -1;
    let frame = 0;
    for (const file of ['storybook-frontie.webp?v=2', 'storybook-frontie-close.webp?v=2', 'storybook-frontie-arm.webp?v=2', 'storybook-frontie-peek.webp?v=2', 'storybook-frontie-fall.webp?v=2', 'storybook-frontie-grin.webp?v=2', 'storybook-frontie-warning.webp?v=2', 'tabs.png', 'tabs-pr.png', 'mx-field.webp', 'mx-crest.webp', 'pl.webp', 'histogram.png', 'accordion.png', 'story-switch.png', 'story-button.png', 'story-alert.png', 'story-diff-chip.png', 'highlighted-warning.png', 'highlighted-positive.png', 'highlighted-dependency.png', 'field-label-inner.png', 'field-label-outer.png', 'story-badge.png', 'glyph-warning.webp', 'glyph-calendar.webp', 'glyph-search.webp', 'glyph-check.webp', 'storybook-frontie-eagle.webp', 'storybook-frontie-eagle-left.webp', 'storybook-frontie-eagle-right.webp']) {
      const image = new window.Image();
      image.src = `${PRISMA_ASSETS}/${file}`;
    }
    fetch(`${PRISMA_ASSETS}/beat.bin`, { signal: controller.signal })
      .then(response => response.ok ? response.arrayBuffer() : undefined)
      .then(buffer => { if (buffer) envelope = new Uint8Array(buffer); })
      .catch(() => undefined);
    const update = () => {
      const time = player.currentTime;
      if (time !== previous) {
        const sample = Math.floor(time * 30) * 2;
        const band = (offset: number) => ((envelope?.[sample + offset - 2] ?? 0) + (envelope?.[sample + offset] ?? 0) * 2 + (envelope?.[sample + offset + 2] ?? 0)) / 1020;
        previous = time;
        setClock({ time, beat: band(0), voice: band(1) });
      }
      frame = requestAnimationFrame(update);
    };
    update();
    const previousTitle = document.title;
    document.title = PRISMA_TITLE;
    player.volume = .72;
    void player.play().catch(() => undefined);
    return () => { controller.abort(); cancelAnimationFrame(frame); document.title = previousTitle; };
  }, []);

  const chapterIndex = Math.max(0, chapters.findLastIndex(({ start }) => start <= clock.time));
  const chapter = chapters[chapterIndex];
  const localTime = clock.time - chapter.start;
  const cue = lyrics.findLast(({ words, end }) => clock.time >= words[0] && clock.time < end);
  const cast = castAt(clock.time);
  const entrance = cast.kind;
  const exit = phase(clock.time, cast.end - .17, cast.end);
  const entranceTime = clock.time - cast.start;
  const eagleTakesOver = chapter.scene === 'mexico' && localTime >= 10.58;
  const eagleFlight = phase(localTime, 10.58, 11.52);
  const eagleBeat = Math.sin((localTime - 10.58) * 11) * phase(localTime, 10.81, 11.3);
  const wordIndex = cue?.words.findLastIndex(at => at <= clock.time) ?? -1;
  const lyricVariant = cue?.es.includes('¡Quieto ahí') ? 'button'
    : chapter.scene === 'accordion' ? 'accordion'
    : chapter.scene === 'versions' ? 'card'
    : chapter.scene === 'tabs' || chapter.scene === 'snapshot' ? 'tabs'
    : 'notice';

  function seek(time: number) {
    if (!audio.current) return;
    audio.current.currentTime = time;
    setClock(previous => ({ ...previous, time }));
  }

  function toggle() {
    const player = audio.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => setFailure(true));
    else player.pause();
  }

  return (
    <main className={styles.page}>
      <audio ref={audio} src={PRISMA_AUDIO} preload="auto" loop onPlay={() => { setPlaying(true); setFailure(false); }} onPause={() => setPlaying(false)} onError={() => setFailure(true)} />
      <section className={styles.shell} aria-label={PRISMA_TITLE}>
        <header className={styles.topbar}>
          <span className={styles.logo} aria-hidden="true">P</span>
          <strong>Prisma <span>Design System</span></strong>
          <div className={styles.tabsBar}><span>Canvas</span><span>Docs</span></div>
          <span className={styles.topTitle}>{PRISMA_TITLE}</span>
        </header>
        <div className={styles.workspace}>
          <aside className={styles.sidebar} aria-label="Storybook">
            <div className={styles.sidebarTitle}>Storybook</div>
            {navigation.map(([group, ...stories]) => (
              <div key={group} className={styles.storyGroup}>
                <span>{group}</span>
                {stories.map(story => <button key={story} type="button" aria-current={chapter.story === story ? 'location' : undefined}
                  data-current={chapter.story === story} onClick={() => seek(chapters.find(item => item.story === story)?.start ?? 0)}><i />{story}</button>)}
              </div>
            ))}
            {entrance === 'rail' && <FrontieFace key={cast.start} kind="rail" t={entranceTime} time={clock.time} voice={clock.voice} exit={exit} />}
          </aside>
          <div className={styles.editor}>
            <div className={styles.breadcrumb}><span>{chapter.group} / {chapter.story}</span><b>{chapter.label}</b></div>
            <div className={styles.canvas} data-shot={chapter.scene} data-encore={chapterIndex === 6} style={{ '--beat': clock.beat } as CSSProperties}
              onClick={() => { const player = audio.current; if (player && !playing && clock.time === 0) void player.play().catch(() => undefined); }}>
              <div className={styles.scene}>
                <CanvasAction scene={chapter.scene} t={localTime} encore={chapterIndex === 6} />
                {entrance === 'stunt' && <Frontie scene={chapter.scene} t={localTime} time={clock.time} voice={clock.voice} />}
                {eagleTakesOver && <div className={styles.eagle} data-pose="eagle" style={{
                  left: `${65 - 32 * eagleFlight}%`,
                  top: `${46 - 18.5 * eagleFlight - 2.4 * eagleBeat}%`,
                  scale: .13 + .97 * eagleFlight + .07 * eagleBeat,
                  rotate: `${-29 + 20 * eagleFlight + 5.2 * eagleBeat}deg`,
                  opacity: phase(localTime, 10.72, 10.97),
                  '--wing-roll': `${10 * eagleBeat}deg`,
                } as CSSProperties}>
                  <Art file="storybook-frontie-eagle-left.webp" className={styles.wingLeft} />
                  <Art file="storybook-frontie-eagle-right.webp" className={styles.wingRight} />
                  <Art file="storybook-frontie-eagle.webp" className={styles.eagleBody} />
                </div>}
                {!eagleTakesOver && entrance !== 'stunt' && entrance !== 'rail' && <FrontieFace key={cast.start} kind={entrance} t={entranceTime} time={clock.time} voice={clock.voice} exit={exit} />}
              </div>
              {clock.time < 1.75 && <h1 className={styles.title} lang="es">{PRISMA_TITLE}</h1>}
              {cue && <div className={styles.captions} key={cue.start} data-variant={lyricVariant} style={{
                '--captionEnter': phase(clock.time, cue.words[0], cue.words[0] + .16),
                '--lyric-size': `${Math.max(4.5, Math.min(7.85, 9.35 - cue.es.length * .112))}cqw`,
              } as CSSProperties}>
                <div className={styles.lyricBar} aria-hidden="true">
                  <i/><span>ES</span>
                </div>
                <p lang="es">{cue.es.split(' ').map((word, i) => {
                  const wordEnd = cue.words[i + 1] ?? cue.end;
                  const progress = clamp((clock.time - cue.words[i]) / Math.max(.02, wordEnd - cue.words[i]));
                  const hit = Math.sin(Math.PI * progress) * (i === wordIndex ? 1 : 0);
                  return <span key={i} data-active={i === wordIndex} style={{
                    '--wordInk': `${progress * 100}%`,
                    '--wordHit': hit,
                  } as CSSProperties}>{i > 0 && ' '}{word}</span>;
                })}</p>
                <p lang="en"><span aria-hidden="true">EN</span>{cue.en}</p>
              </div>}
            </div>
          </div>
        </div>
        <div className={styles.transport}>
          <span className={styles.panelTitle}>Playback</span>
          <button type="button" className={styles.play} onClick={toggle} aria-label={playing ? 'Pause' : 'Play'}>
            <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
          </button>
          <input type="range" min="0" max={PRISMA_DURATION} step=".01" aria-label="Playback position" aria-valuetext={clockText(clock.time)} value={clock.time}
            style={{ '--level': `${clock.time / PRISMA_DURATION * 100}%` } as CSSProperties}
            onChange={event => seek(event.currentTarget.valueAsNumber)} />
          <span className={styles.clock} aria-hidden="true">{clockText(clock.time)} / {clockText(Math.round(PRISMA_DURATION))}</span>
          <label className={styles.volume}><span aria-hidden="true">VOL</span><input aria-label="Volume" type="range" min="0" max="1" step=".01" value={volume}
            style={{ '--level': `${volume * 100}%` } as CSSProperties}
            onChange={event => {
              const next = event.currentTarget.valueAsNumber;
              setVolume(next);
              if (audio.current) audio.current.volume = next;
            }} /></label>
        </div>
        {failure && <p className={styles.error} role="status">No se ha podido reproducir el audio.</p>}
      </section>
    </main>
  );
}
