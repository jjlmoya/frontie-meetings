'use client';

import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import Image from 'next/image';
import { PRISMA_ASSETS, PRISMA_AUDIO, PRISMA_DURATION, PRISMA_TITLE } from '@/data/prisma';
import { buildPrismaMouth, samplePrismaMouth, samplePrismaVoice } from '@/data/prismaMouth';
import type { MouthShape } from '@/data/prismaMouth';
import { prismaCast } from '@/data/prismaCast';
import lyrics from '@/data/prismaLyrics.json';
import styles from './PrismaExperience.module.css';

const chapters = [
  { start: 0, story: 'Tabs', group: 'Navigation', label: 'Figma / Product PR', scene: 'tabs' },
  { start: 10.77, story: 'Glyph', group: 'Iconography', label: 'Mexico', scene: 'mexico' },
  { start: 24.333, story: 'Snapshot', group: 'Components', label: 'Visual review', scene: 'snapshot' },
  { start: 36.509, story: 'Glyph', group: 'Iconography', label: 'Poland', scene: 'poland' },
  { start: 51.199, story: 'Accordion', group: 'Components', label: 'Shared / Product layout', scene: 'accordion' },
  { start: 66.281, story: 'HighlightedCard', group: 'Components', label: 'Major versions', scene: 'versions' },
  { start: 95.512, story: 'Snapshot', group: 'Components', label: 'Visual review', scene: 'snapshot' },
  { start: 106.833, story: 'Card', group: 'Components', label: 'Product PR', scene: 'finale' },
] as const;
const chapterChanges = [
  null,
  { kind: 'rail', duration: .27 },
  { kind: 'shutter', duration: .21 },
  { kind: 'flag', duration: .25 },
  { kind: 'accordion', duration: .24 },
  { kind: 'stack', duration: .25 },
  { kind: 'iris', duration: .23 },
  { kind: 'dialog', duration: .23 },
] as const;
const navigation = [
  ['Navigation', 'Tabs'],
  ['Iconography', 'Glyph'],
  ['Components', 'Snapshot', 'Accordion', 'HighlightedCard', 'Card'],
];
const initialMouthTrack = buildPrismaMouth(lyrics);
const lyricLead = .095;
type Scene = typeof chapters[number]['scene'];
type Playback = { time: number; beat: number; voice: number };
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
const phase = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const clockText = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;

function Art({ file, className = '', style, width = 900, height = 440 }: { file: string; className?: string; style?: CSSProperties; width?: number; height?: number }) {
  return <Image alt="" width={width} height={height} className={`${styles.art} ${className}`} draggable={false} unoptimized src={`${PRISMA_ASSETS}/${file}`} style={style} />;
}

function Product({ type, name, file, className = '', style, 'data-hidden': hidden, children }: { type: string; name: string; file: string; className?: string; style?: CSSProperties; 'data-hidden'?: boolean; children?: ReactNode }) {
  return (
    <div className={`${styles.product} ${className}`} data-hidden={hidden} style={style}>
      <div className={styles.productBar}><span>{type}</span><b>{name}</b></div>
      <Art file={file} />
      {children}
    </div>
  );
}

const accordionSocket = { x: 51.29, y: 57.1 };

function accordionMotion(t: number) {
  const unload = phase(t, 4.48, 5.31);
  const approach = phase(t, 5.31, 7.61);
  const detach = phase(t, 7.94, 8.29);
  const reset = phase(t, 8.29, 10.49);
  const firstArc = Math.sin(Math.PI * approach);
  const returnArc = Math.sin(Math.PI * reset);
  const catchBounce = Math.sin(Math.PI * phase(t, 7.40, 7.8));
  const returnBounce = Math.sin(Math.PI * phase(t, 10.44, 10.83));
  const held = approach * (1 - detach);
  return {
    x: accordionSocket.x - 21 * approach * (1 - reset) + 10 * detach * (1 - reset),
    y: accordionSocket.y - 7 * unload * (1 - reset) + 8.5 * held - 12 * firstArc - 16 * returnArc + 2.4 * catchBounce - 2 * returnBounce,
    angle: -9 * unload * (1 - reset) + 32 * firstArc + 28 * returnArc + 5 * catchBounce,
    scale: 1 - .34 * held + .08 * returnArc,
    spring: phase(t, 4.47, 5.25) * (1 - phase(t, 10.20, 10.71)),
    stamp: phase(t, 8.12, 8.36) * (1 - phase(t, 9.18, 9.54)),
  };
}

function tabMotion(t: number) {
  const arrive = phase(t, 5.42, 6.03);
  const shove = phase(t, 6.03, 6.58);
  const settle = phase(t, 6.58, 7.19);
  return {
    grip: { x: 68 - 8 * arrive - 10 * shove + 2.6 * settle, y: 37 - 2 * shove + 2 * settle },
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
  };
}

function polishMotion(t: number) {
  const turn = phase(t, 7.31, 8.44);
  const press = Math.sin(Math.PI * turn);
  const latch = phase(t, 7.31, 7.61);
  return {
    turn,
    grip: { x: 47.1 + 4.2 * latch - 4.2 * phase(t, 8.26, 8.53), y: 55 + 3.15 * press },
    press,
  };
}

type Appearance = typeof prismaCast[number];

const releaseArrivals = [
  88.58, 89.04, 89.42, 89.77, 90.08, 90.36, 90.61, 90.84,
  91.05, 91.27, 91.46, 91.66, 91.86, 92.10, 92.42,
];
const releaseBreak = 94.12;

function releaseLoad(time: number) {
  const count = releaseArrivals.reduce((sum, at) => sum + phase(time, at, at + .13), 0);
  const weight = count / releaseArrivals.length;
  const impact = releaseArrivals.reduce((sum, at) =>
    sum + Math.sin(Math.PI * phase(time, at, at + .18)), 0);
  const buckle = phase(time, 92.77, releaseBreak);
  const crash = phase(time, releaseBreak, 95.28);
  const fall = phase(time, 94.48, 95.33);
  return {
    x: -weight * 1.8 + 1.75 * buckle - 10.8 * crash,
    y: weight * 5 + impact * .6 + buckle * 3.2 + 20 * fall,
    tilt: weight * 5 + 9 * buckle - 39 * crash,
    weight,
    impact,
    crash,
  };
}

function DependencyInspection({ time }: { time: number }) {
  if (time < 74.54 || time >= 80.53) return null;
  const open = phase(time, 74.54, 75.36) * (1 - phase(time, 80.03, 80.53));
  const read = phase(time, 75.04, 75.95);
  const reaction = Math.sin(Math.PI * phase(time, 78.17, 79.12));
  return (
    <div className={styles.dependencyInspection} aria-hidden="true" style={{
      '--inspection-open': open,
      '--inspection-read': read,
      '--inspection-hit': reaction,
    } as CSSProperties}>
      <span className={styles.inspectLead} />
      <div className={styles.inspectWindow}>
        <div className={styles.productBar}><span>HighlightedCard</span><b>Dependencies</b></div>
        <div className={styles.inspectCrop}>
          <Art file="highlighted-dependency.png" width={1324} height={326} />
        </div>
      </div>
    </div>
  );
}

function ReleaseAvalanche({ time }: { time: number }) {
  const load = releaseLoad(time);
  const sourceKick = Math.sin(Math.PI * phase(time, 88.32, 89.42));
  const landed = releaseArrivals.filter(at => time >= at).length;
  const badgeAppear = phase(time, 88.36, 88.62);
  const sendToReview = phase(time, 72.62, 73.47);
  const passBack = phase(time, 80.53, 81.05);
  const shelfTravel = sendToReview * (1 - passBack);
  const shelfVisible = (1 - phase(time, 73.31, 73.47)) + phase(time, 80.53, 80.76);
  const badgeExit = phase(time, releaseBreak, releaseBreak + .4);
  return <>
    <Product type="HighlightedCard" name="Dependencies" file="highlighted-dependency.png" className={styles.releaseShelf}
      style={{
        rotate: `${5 + sourceKick * 8 - load.impact * 2 - 7 * shelfTravel}deg`,
        translate: `${sourceKick * 7 - 141 * shelfTravel}% ${123 * shelfTravel}%`,
        scale: 1 - .30 * shelfTravel,
        opacity: shelfVisible,
      }} />
    <DependencyInspection time={time} />
    {landed < 15
      ? <div className={styles.releaseCounter} aria-hidden="true" style={{
          scale: badgeAppear * (1 + load.impact * .07),
          rotate: `${7 - load.impact * 6}deg`,
        }}>Releases <b>{landed}</b></div>
      : <Art file="story-badge.png" className={styles.releaseCounter} style={{
          scale: (1 - badgeExit) * (1 + load.impact * .12),
          rotate: `${7 - load.impact * 6}deg`,
        }} />}
    <strong className={styles.wordprint} aria-hidden="true" style={{
      opacity: .31 * phase(time, 92.42, 92.63) * (1 - phase(time, releaseBreak, 95.3)),
      scale: .80 + .20 * phase(time, 92.42, 92.76) + load.impact * .11,
    }}>+15<span>.</span></strong>
    <div className={styles.releaseFlight} aria-hidden="true">
      {releaseArrivals.map((at, index) => {
        const windup = at - Math.max(.22, .47 - index * .013);
        const progress = clamp((time - windup) / (at - windup));
        const docked = ease(progress);
        const flight = 4 * progress * (1 - progress);
        const scatter = phase(time, releaseBreak + (14 - index) * .015, 95.54);
        const stagger = (index % 4) - 1.5;
        const seatX = 33.4 + load.x + index * .46;
        const seatY = 62.3 + load.y - index * 1.64 + load.weight * index * .20;
        const throwX = 79 - index * .29;
        const throwY = 42 + (index % 3) * .7;
        return (
          <div key={at} className={styles.releaseSlip} data-release={index + 1} style={{
            opacity: phase(progress, 0, .13) * (1 - phase(scatter, .73, 1)),
            left: `${throwX + (seatX - throwX) * docked + scatter * (12 + index * 2.8)}%`,
            top: `${throwY + (seatY - throwY) * docked - 17 * flight + scatter * (26 - index * 1.2) - 13 * Math.sin(Math.PI * scatter)}%`,
            rotate: `${-24 * flight + docked * (load.tilt * .59 + stagger * 2) + scatter * (stagger * 23 + 13)}deg`,
            scale: .58 + .42 * docked,
            zIndex: index + 1,
          }}>
            <span>Release</span><strong>{String(index + 1).padStart(2, '0')}</strong>
          </div>
        );
      })}
    </div>
  </>;
}

function FrontiePerformance({ shot, time, mouth, beat }: { shot: Appearance; time: number; mouth: MouthShape; beat: number }) {
  const [center, edge, width] = shot.placement;
  const [enterDuration, exitDuration] = shot.timing ?? [.2, .22];
  const elapsed = time - shot.start;
  const entry = phase(elapsed, 0, enterDuration);
  const leaving = phase(time, shot.end - exitDuration, shot.end);
  const visible = entry * (1 - leaving);
  const motion = shot.move;
  const settle = Math.sin(Math.PI * phase(elapsed, enterDuration * .68, enterDuration + .32)) * (1 - leaving);
  const breath = Math.sin(elapsed * 2.45) * .55 + mouth.open * .65;
  const recoil = motion === 'recoil';
  const airborne = Math.sin(Math.PI * phase(elapsed, .04, 1.48));
  const [punchTime, punchDuration, punchX, punchY, punchTilt] = shot.punch ?? [0, 1, 0, 0, 0];
  const punch = Math.sin(Math.PI * phase(time, punchTime, punchTime + punchDuration));
  const portal = motion === 'unfold' || motion === 'scan';
  const rail = motion === 'rail';
  const drop = motion === 'rise' ? 100 * (1 - visible)
    : motion === 'brace' ? 24 * (1 - entry) + (shot.surface === 'alert' ? 8 : 24) * leaving
    : 0;
  const restCrop = shot.surface === 'flag' || shot.surface === 'toast' ? 2 : shot.surface ? 9 : 0;
  const frameScale = motion === 'unfold' ? .68 + .32 * visible : 1;
  const launch = recoil ? phase(elapsed, .28, 1.23) : 0;
  const grab = shot.arm ? tabMotion(time) : undefined;
  const gripCenter = grab ? grab.grip.x - width * .40 : center;
  const x = center + (gripCenter - center) * (grab?.held ?? 0);
  const moveTogether = shot.surface === 'flag' || shot.surface === 'toast';
  const carried = shot.file === 'frontie/release-stack.webp' ? releaseLoad(time) : undefined;

  return (
    <div className={styles.performance} data-performance={shot.file} data-motion={motion} data-surface={shot.surface} data-standing={Boolean(shot.tall && !shot.surface && !recoil)} style={{
      '--center': `${x + (carried?.x ?? 0) + (moveTogether ? punch * punchX * width / 100 : 0)}%`,
      '--edge': `${edge + (carried?.y ?? 0) + (moveTogether ? punch * punchY * .25 : 0)}%`,
      '--width': `${width}%`, '--ratio': shot.tall ? '3 / 4' : '1312 / 1199',
      '--shift': `${(rail ? 72 * (1 - visible) : 0) + (moveTogether || rail ? 0 : punch * punchX) - 58 * launch}%`,
      '--drop': `${restCrop + drop - breath - settle + (moveTogether ? 0 : punch * Math.max(punchY, shot.surface ? -5 : -15)) - (recoil ? 20 * airborne : 0) + 29 * launch}%`,
      '--lean': `${(rail ? -12 : 0) + punch * punchTilt + (carried?.tilt ?? 0) - 37 * launch + breath * .7}deg`,
      '--body-scale': frameScale + settle * .024 + (recoil ? airborne * .06 - .65 * launch : 0),
      '--actor-opacity': portal ? phase(visible, 0, .45) : phase(visible, 0, .7),
      '--aperture': `${visible * 78}%`,
      '--scan-cut': `${(1 - visible) * 100}%`,
      '--surface-open': visible,
      '--magic': (1 - visible) * phase(visible, 0, .28),
      '--accent': beat,
      '--punch': punch,
      '--wrist': `${grab ? 12 + grab.shove * 7 : 0}deg`,
    } as CSSProperties}>
      <div className={styles.portraitWindow} data-docked={Boolean(shot.surface)}>
        <div className={styles.prismaPortal} />
        <div className={styles.portrait}>
          <Art file={shot.file} width={shot.tall ? 810 : 1312} height={shot.tall ? 1080 : 1199} />
          {shot.arm && <Art className={styles.performanceArm} file="storybook-frontie-arm.webp" width={810} height={1080} />}
          {shot.mouth && <InkMouth anchor={shot.mouth} shape={mouth} />}
        </div>
      </div>
      {rail && <div className={styles.railHandWindow}>
        <div className={styles.portrait}>
          <Art className={styles.railHand} file={shot.file} width={1312} height={1199} />
        </div>
      </div>}
      {shot.surface && <FrontieSurface shot={shot} time={time} />}
    </div>
  );
}

function FrontieSurface({ shot, time }: { shot: Appearance; time: number }) {
  const { surface, dock, label } = shot;
  const meter = surface === 'meter';
  const measured = phase(time, 11.25, 12.64);
  const overshoot = Math.sin(Math.PI * phase(time, 12.55, 13.18));
  return <div className={styles.performanceDock} aria-hidden="true">
    {dock && (meter
      ? <div className={styles.meterVisual} style={{
          '--meter-track': `${6 + measured * 88 + overshoot * 2}%`,
          '--meter-live': phase(time, 11, 11.33),
          '--meter-alert': phase(time, 12.50, 12.76),
        } as CSSProperties}>
          <Art file={dock} width={680} height={272} />
          <span className={styles.meterProgress} /><i className={styles.meterThumb} />
        </div>
      : <Art file={dock} />)}
    {surface === 'budget' && <><Art file="glyph-warning.webp" /><span>Icon size</span><strong>500 KB</strong></>}
    {surface === 'flag' && <><span>Glyph</span><strong>flags/pl</strong></>}
    {label && <span>{label}</span>}
  </div>;
}

function InkMouth({ anchor, shape }: { anchor: NonNullable<Appearance['mouth']>; shape: MouthShape }) {
  const [x, y, width, tilt] = anchor;
  const { open, wide, teeth } = shape;
  return <span aria-hidden="true" className={styles.inkMouth} style={{
    '--ink-x': `${x}%`, '--ink-y': `${y}%`,
    '--ink-width': `${width * (.70 + wide * .37 - open * .14)}%`,
    '--ink-height': `${.34 + open * 2.7}%`,
    '--ink-tilt': `${tilt}deg`,
    '--tongue': phase(open, .33, .78) * .7,
    '--teeth': teeth * .48,
  } as CSSProperties} />;
}

function StorybookStage({ chapter, time, beat }: { chapter: number; time: number; beat: number }) {
  const local = time - chapters[chapter].start;
  const swap = 1 - phase(local, .012, .39);
  const flash = Math.sin(Math.PI * phase(local, .02, .44)) * (chapter === 0 ? 0 : 1);
  return (
    <div className={styles.stageDepth} aria-hidden="true" style={{
      '--swap': swap,
      '--change': flash,
      '--stage-beat': beat,
      '--drift': `${3.5 * Math.sin(local * .78)}%`,
    } as CSSProperties}>
      <i /><i />
    </div>
  );
}

function StoryChange({ chapterIndex, localTime, beat }: { chapterIndex: number; localTime: number; beat: number }) {
  const change = chapterChanges[chapterIndex];
  const previous = chapters[chapterIndex - 1];
  if (!change || !previous || localTime >= change.duration) return null;

  const boundary = chapters[chapterIndex].start - .001;
  const previousShot = prismaCast.find(({ start, end }) => start <= boundary && boundary < end);
  const travel = phase(localTime, 0, change.duration);
  return (
    <div className={styles.previousStory} data-shot={previous.scene} data-prior-encore={chapterIndex === 7}
      data-story-change={change.kind} aria-hidden="true" style={{
        '--chapter-travel': travel,
        '--chapter-wipe': `${travel * 100}%`,
      } as CSSProperties}>
      <div className={styles.previousBackdrop}>
        <StorybookStage chapter={chapterIndex - 1} time={boundary} beat={beat} />
      </div>
      <div className={styles.previousProps}>
        <CanvasAction scene={previous.scene} t={boundary - previous.start} encore={chapterIndex === 7} shot={previousShot} />
      </div>
    </div>
  );
}

function CanvasAction({ scene, t, encore, shot }: { scene: Scene; t: number; encore: boolean; shot?: Appearance }) {
  switch (scene) {
    case 'tabs': {
      const tab = tabMotion(t);
      const touch = phase(t, 6.05, 6.3) - phase(t, 6.58, 7);
      const open = phase(t, 3.36, 3.94);
      const tap = Math.sin(Math.PI * phase(t, 3.54, 4.12));
      return <>
        <strong className={styles.wordprint} style={{ opacity: .25 * phase(t, .14, .92) }}>DIFF<span>.</span></strong>
        <Product type="Tabs" name="Figma" file="tabs.png" className={styles.design} style={{ rotate: `${-12 + 4 * open + 3 * tab.shove}deg`, translate: `${-118 * (1 - open)}% 0`, scale: .98 + .08 * tap, opacity: open }} />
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
        <Art file="story-diff-chip.png" className={styles.diffChip} style={{ scale: phase(t, 6.7, 7.3) }} />
      </>;
    }
    case 'mexico': {
      const mexico = mexicoMotion(t);
      const impact = mexico.fall;
      const wobble = Math.sin(24 * (t - 7.83)) * (1 - phase(t, 7.83, 8.53)) * phase(t, 7.78, 7.93);
      const retort = Math.sin(Math.PI * phase(t, 4.0, 4.65));
      const lift = phase(t, 1, 3.1);
      const offended = Math.sin(Math.PI * phase(t, 10.35, 10.9));
      const crestExit = phase(t, 10.395, 10.64);
      return <>
        <strong className={styles.wordprint} style={{
          opacity: .31 * phase(t, 1.53, 2.03) * (1 - .75 * crestExit),
          scale: .86 + .14 * phase(t, 1.53, 2.09) + impact * .07 + wobble * .03,
        }}>500<span> KB</span></strong>
        <div className={`${styles.flagDoc} ${styles.flagLoad}`} style={{
          left: `${mexico.grip.x}%`,
          top: `${mexico.grip.y - 20.25}%`,
          rotate: `${-12 + 21 * impact + 11 * wobble - 9 * retort}deg`,
          scale: .58 + lift * .35 + impact * .16 - .1 * retort,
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
        <Art file="glyph-warning.webp" className={styles.warningGlyph} style={{ scale: impact * (1 + .21 * offended) * (1 - phase(t, 10.45, 11.05)), rotate: `${-11 + 12 * offended}deg` }} />
      </>;
    }
    case 'snapshot': {
      const bring = phase(t, 2.15, 3.32);
      const handoff = phase(t, encore ? 5.46 : 5.49, 6.17);
      const scan = phase(t, 5.91, 7.22);
      const answer = Math.sin(Math.PI * phase(t, 8.19, 9.85));
      const mark = phase(t, 6.55, 7.30) * (1 - phase(t, 10.77, 11.25));
      const compareMotion = Math.sin(Math.PI * phase(t, 2.06, 3.10));
      const name = encore ? 'HighlightedCard' : 'Tabs';
      return <>
        <strong className={styles.wordprint} style={{ opacity: .16 + .14 * answer }}>{encore ? 'REVIEW' : 'SNAP'}<span>.</span></strong>
        {shot?.dock !== 'story-button.png' && <Art file="story-button.png" className={styles.compare} style={{
          scale: 1 + .21 * compareMotion - .05 * answer,
          rotate: `${8 - 19 * compareMotion}deg`,
          translate: `${-22 * compareMotion}% ${8 * compareMotion}%`,
        }} />}
        <div className={styles.snapshotFrame} style={{
          left: `${9 + 35 * handoff}%`, right: `${12 - 5 * handoff}%`,
          top: `${15 - 5 * compareMotion}%`, bottom: `${25 - 6 * answer}%`,
          scale: 1 + .055 * answer,
        }}><i /><i /><i /><i /></div>
        <Product type={name} name="Figma" file={encore ? 'highlighted-positive.png' : 'tabs.png'} className={styles.snapshotOne} style={{
          left: `${9 + 6 * bring + 36 * handoff}%`,
          top: `${27 - 8 * handoff - 3 * answer}%`,
          rotate: `${-8 + 8 * bring - 2 * answer}deg`,
        }} />
        <Product type={name} name="Product PR" file={encore ? 'highlighted-warning.png' : 'tabs-pr.png'} className={styles.snapshotTwo}
          data-hidden={shot?.surface === 'review'} style={{
            right: `${10 - 1.2 * bring + 4.2 * handoff - 3 * answer}%`,
            top: `${42 + 7 * handoff + 2.8 * answer}%`,
            rotate: `${8 - 8 * bring + 6 * answer}deg`,
          }}>
          <span className={styles.snapshotTrace} aria-hidden="true" style={{
            '--scan-position': `${8 + 84 * scan}%`,
            '--trace-open': Math.sin(Math.PI * scan),
            '--diff-open': mark,
            '--target-left': encore ? '5%' : '34.5%',
            '--target-width': encore ? '90%' : '31%',
          } as CSSProperties}><i /></span>
        </Product>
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
      const flash = phase(t, 10.43, 10.62) - phase(t, 10.82, 11.54);
      return <>
        <strong className={styles.wordprint}>sx<span>.</span></strong>
        <div className={styles.accordion} style={{ '--seated': flash } as CSSProperties}>
          <div className={styles.productBar}><span>Accordion</span><b>Layout</b></div>
          <div className={styles.rowSocket} />
        </div>
        <Art file="accordion.png" className={styles.topRow} style={{ left: `${50 + 4.4 * row.spring}%`, top: `${35 - 4.2 * row.spring}%`, rotate: `${8 * row.spring}deg` }} />
        <Art file="accordion.png" className={styles.bottomRow} style={{
          left: `${row.x - 1.29}%`, top: `${row.y - 22.1}%`, rotate: `${row.angle}deg`, scale: row.scale,
        }} />
        <code className={styles.patch} style={{
          left: `${row.x + 15}%`, top: `${row.y - 5}%`, scale: row.stamp,
          rotate: `${row.angle - 12}deg`, opacity: row.stamp,
        }}>sx</code>
      </>;
    }
    case 'versions':
      return <ReleaseAvalanche time={66.281 + t} />;
    case 'finale': {
      const requested = t >= 6.52;
      const line = t < 3.247 ? 'Próximo sprint' : requested ? 'Changes requested' : '¿De qué año?';
      const tab = phase(t, 2.98, 3.54);
      const flip = Math.sin(Math.PI * tab);
      const finalePop = Math.sin(Math.PI * phase(t, 6.37, 7.15));
      const dismissed = phase(t, 7.72, 8.71);
      return <div className={styles.finalNotice} data-requested={requested} style={{
        left: `${11 + tab * 38}%`, rotate: `${-7 + 12 * tab - finalePop * 11}deg`,
        scale: (1 - .30 * flip + .12 * finalePop) * (1 - .27 * dismissed),
        translate: `${56 * dismissed}% ${-80 * dismissed}%`, opacity: 1 - dismissed,
      }}><span>Product PR</span><strong>{line}</strong>
        <Art file={requested ? 'glyph-warning.webp' : 'glyph-calendar.webp'} className={styles.calendarGlyph} style={{
          rotate: `${requested ? -11 - finalePop * 14 : -16 * phase(t, 3.45, 4.4)}deg`,
        }} />
      </div>;
    }
  }
}

export function PrismaExperience() {
  const audio = useRef<HTMLAudioElement>(null);
  const mouthTrack = useRef(initialMouthTrack);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(.72);
  const [failure, setFailure] = useState(false);
  const [clock, setClock] = useState<Playback>({ time: 0, beat: 0, voice: 0 });

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const controller = new AbortController();
    let envelope: Uint8Array | undefined;
    let vocal: Uint8Array | undefined;
    let previous = -1;
    let frame = 0;
    const portraits = prismaCast.flatMap(shot => shot.dock ? [shot.file, shot.dock] : [shot.file]);
    const scenery = [
      'storybook-frontie-arm.webp', 'storybook-frontie-eagle.webp', 'storybook-frontie-eagle-left.webp',
      'storybook-frontie-eagle-right.webp', 'tabs.png', 'tabs-pr.png', 'mx-field.webp', 'mx-crest.webp',
      'pl.webp', 'accordion.png', 'story-switch.png', 'story-button.png', 'story-diff-chip.png',
      'highlighted-warning.png', 'highlighted-positive.png', 'highlighted-dependency.png',
      'story-badge.png', 'glyph-warning.webp',
      'glyph-calendar.webp', 'glyph-check.webp',
    ];
    for (const file of new Set([...portraits, ...scenery])) {
      const image = new window.Image();
      image.src = `${PRISMA_ASSETS}/${file}`;
    }
    const loadTrack = (file: string) => fetch(`${PRISMA_ASSETS}/${file}`, { signal: controller.signal })
      .then(response => response.ok ? response.arrayBuffer() : undefined)
      .then(buffer => buffer ? new Uint8Array(buffer) : undefined)
      .catch(() => undefined);

    void loadTrack('beat.bin').then(samples => { envelope = samples; previous = -1; });
    void loadTrack('voice.bin').then(samples => {
      if (!samples || controller.signal.aborted) return;
      vocal = samples;
      mouthTrack.current = buildPrismaMouth(lyrics, samples);
      previous = -1;
    });

    const update = () => {
      const time = player.currentTime;
      if (time !== previous) {
        const sample = Math.floor(time * 30) * 2;
        const band = (offset: number) => ((envelope?.[sample + offset - 2] ?? 0) + (envelope?.[sample + offset] ?? 0) * 2 + (envelope?.[sample + offset + 2] ?? 0)) / 1020;
        previous = time;
        setClock({ time, beat: band(0), voice: vocal ? samplePrismaVoice(vocal, time) : band(1) });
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
  const change = chapterChanges[chapterIndex];
  const enteringStory = change && localTime < change.duration
    ? phase(localTime, change.duration * .12, change.duration * .88)
    : null;
  const cueIndex = lyrics.findLastIndex(({ words }) => clock.time >= words[0] - lyricLead);
  const cue = lyrics[cueIndex];
  const nextLyric = lyrics[cueIndex + 1]?.words[0] ?? PRISMA_DURATION;
  const captionOut = cue
    ? Math.min(cue.end, cue.spokenEnd + (cueIndex === lyrics.length - 1 ? .82 : .48), nextLyric - lyricLead)
    : 0;
  const wordIndex = cue && clock.time < cue.spokenEnd ? cue.words.findLastIndex(at => at <= clock.time) : -1;
  const captionIn = cue ? phase(clock.time, cue.words[0] - lyricLead, cue.words[0] + .025) : 0;
  const captionFade = cue ? Math.max(captionOut - .14, Math.min(cue.spokenEnd - .025, captionOut - .042)) : 0;
  const captionOpen = captionIn * (1 - phase(clock.time, captionFade, captionOut));
  const shot = prismaCast.find(({ start, end }) => clock.time >= start && clock.time < end);
  const eagleTakesOver = chapter.scene === 'mexico' && clock.time >= 21.18;
  const eagleFlight = phase(clock.time, 21.21, 22.16);
  const eagleExit = phase(clock.time, 23.88, 24.333);
  const eagleBeat = Math.sin((clock.time - 21.18) * 12) * phase(clock.time, 21.38, 21.8) * (1 - eagleExit);
  const mouth = samplePrismaMouth(mouthTrack.current, clock.time, clock.voice);
  const reprise = phase(clock.time, 115.65, PRISMA_DURATION - .04);
  const titleOut = phase(clock.time, 1.36, 1.755);
  const titleOpacity = reprise || 1 - titleOut;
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
          <aside className={styles.sidebar} data-frontie-rail={shot?.move === 'rail'} aria-label="Storybook">
            <div className={styles.sidebarTitle}>Storybook</div>
            {navigation.map(([group, ...stories]) => (
              <div key={group} className={styles.storyGroup}>
                <span>{group}</span>
                {stories.map(story => <button key={story} type="button" aria-current={chapter.story === story ? 'location' : undefined}
                  data-current={chapter.story === story} onClick={() => seek(chapters.find(item => item.story === story)?.start ?? 0)}><i />{story}</button>)}
              </div>
            ))}
            {shot?.move === 'rail' && <FrontiePerformance shot={shot} time={clock.time} mouth={mouth} beat={clock.beat} />}
          </aside>
          <div className={styles.editor}>
            <div className={styles.breadcrumb}><span>{chapter.group} / {chapter.story}</span><b>{chapter.label}</b></div>
            <div className={styles.canvas} data-shot={chapter.scene} data-encore={chapterIndex === 6} style={{ '--beat': clock.beat } as CSSProperties}
              onClick={() => { const player = audio.current; if (player && !playing && clock.time === 0) void player.play().catch(() => undefined); }}>
              <StorybookStage chapter={chapterIndex} time={clock.time} beat={clock.beat} />
              <div className={styles.scene}>
                <StoryChange chapterIndex={chapterIndex} localTime={localTime} beat={clock.beat} />
                <div className={styles.liveStory} data-entering={enteringStory !== null}
                  style={enteringStory === null ? undefined : { '--props-open': enteringStory } as CSSProperties}>
                  <CanvasAction scene={chapter.scene} t={localTime} encore={chapterIndex === 6} shot={shot} />
                </div>
                {shot && shot.move !== 'rail' && <FrontiePerformance key={shot.file} shot={shot} time={clock.time} mouth={mouth} beat={clock.beat} />}
                {eagleTakesOver && <div className={styles.eagle} data-pose="eagle" style={{
                  left: `${59.7 - 29.7 * eagleFlight - 36 * eagleExit}%`,
                  top: `${58.5 - 25 * eagleFlight - 2.4 * eagleBeat - 24 * eagleExit}%`,
                  scale: .13 + .89 * eagleFlight - .17 * eagleExit,
                  rotate: `${-23 + 14 * eagleFlight + 5 * eagleBeat - 10 * eagleExit}deg`,
                  opacity: phase(clock.time, 21.18, 21.42) * (1 - eagleExit),
                  '--wing-roll': `${10 * eagleBeat}deg`,
                } as CSSProperties}>
                  <Art file="storybook-frontie-eagle-left.webp" className={styles.wingLeft} width={850} height={638} />
                  <Art file="storybook-frontie-eagle-right.webp" className={styles.wingRight} width={850} height={638} />
                  <Art file="storybook-frontie-eagle.webp" className={styles.eagleBody} width={850} height={638} />
                  <span className={styles.beak} aria-hidden="true" style={{ '--beak-open': mouth.open } as CSSProperties} />
                </div>}
              </div>
              {reprise > 0 && <div className={styles.loopBackdrop} aria-hidden="true" style={{ opacity: reprise }} />}
              {titleOpacity > 0 && <h1 className={styles.title} lang="es" style={{
                '--title-open': titleOpacity,
                '--title-turn': `${-6 - 7 * titleOut * (1 - reprise)}deg`,
              } as CSSProperties}>{PRISMA_TITLE}</h1>}
              {cue && captionOpen > 0 && <div className={styles.captions} key={cue.start} data-variant={lyricVariant} style={{
                '--captionEnter': captionOpen,
                '--lyric-size': `${Math.max(4.5, Math.min(7.85, 9.35 - cue.es.length * .112))}cqw`,
              } as CSSProperties}>
                <div className={styles.lyricBar} aria-hidden="true">
                  <i/><span>ES</span>
                </div>
                <p lang="es">{cue.es.split(' ').map((word, i) => {
                  const wordEnd = cue.words[i + 1] ?? cue.spokenEnd;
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
        <div className={styles.transport} style={{ '--transport-peak': playing ? clock.beat : 0 } as CSSProperties}>
          <span className={styles.panelTitle}>Playback <span className={styles.signal} aria-hidden="true"><i /><i /><i /></span></span>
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
