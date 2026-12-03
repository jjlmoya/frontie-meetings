'use client';

import { memo, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import lyrics from '@/data/rolloutLyrics.json';
import rig from '@/data/rolloutRig.json';
import walkRigs from '@/data/rolloutWalkers.json';
import styles from './EternalRolloutExperience.module.css';

const duration = 149.96;
const audioSrc = '/assets/rollout/master.m4a';
const art = '/assets/rollout/layers';
const bedroomCut = lyrics[33].words[2] + .3;
const layouts: Partial<Record<string, typeof rig.days>> = rig;
const eras = ['days', 'weeks', 'months', 'years'] as const;
const eraStarts = [0, lyrics[9].start, lyrics[18].start, lyrics[27].start];
const shots = [
  { start: 0, view: 'arrival', action: 'cross' },
  { start: 3.9, view: 'switchroom', action: 'activate' },
  { start: lyrics[0].start, view: 'walk', action: 'stride' },
  { start: lyrics[2].start, view: 'walk', action: 'route' },
  { start: lyrics[4].start, view: 'desk', action: 'pin' },
  { start: lyrics[5].start, view: 'desk', action: 'lastGlance' },
  { start: lyrics[6].start, view: 'walk', action: 'leave' },
  { start: lyrics[8].start, view: 'board', action: 'promise' },
  { start: 38.05, view: 'calendar', action: 'turn-week' },
  { start: lyrics[9].start, view: 'desk', action: 'refresh' },
  { start: lyrics[11].start, view: 'archive', action: 'search' },
  { start: lyrics[12].start, view: 'archive', action: 'html' },
  { start: lyrics[13].start, view: 'archive', action: 'onefront' },
  { start: lyrics[14].start, view: 'portrait', action: 'remember' },
  { start: lyrics[16].start, view: 'portrait', action: 'doubt' },
  { start: lyrics[17].start, view: 'desk', action: 'refresh' },
  { start: 71.75, view: 'calendar', action: 'turn-month' },
  { start: lyrics[18].start, view: 'review', action: 'debug' },
  { start: lyrics[19].start, view: 'portrait', action: 'hover' },
  { start: lyrics[21].start, view: 'desk', action: 'draft' },
  { start: lyrics[22].start, view: 'desk', action: 'withdraw' },
  { start: lyrics[23].start, view: 'review', action: 'incoming' },
  { start: lyrics[24].start, view: 'desk', action: 'reply' },
  { start: lyrics[25].start, view: 'review', action: 'readReply' },
  { start: lyrics[26].start, view: 'review', action: 'ignore' },
  { start: 105.5, view: 'calendar', action: 'turn-year' },
  { start: lyrics[27].start, view: 'split', action: 'persist' },
  { start: lyrics[29].start, view: 'review', action: 'teammate' },
  { start: lyrics[30].start, view: 'desk', action: 'lastReview' },
  { start: lyrics[31].start, view: 'bedroom', action: 'collapse' },
  { start: lyrics[32].start, view: 'bedroom', action: 'blueScreen' },
  { start: bedroomCut, view: 'empty', action: 'blackout' },
  { start: lyrics[34].start, view: 'empty', action: 'lastName' },
  { start: lyrics[35].start, view: 'empty', action: 'coldChair' },
  { start: lyrics[35].end, view: 'departure', action: 'lights' },
] as const;

type Era = typeof eras[number];
type Performer = Era | 'teammate';
const mouthShapes = ['closed', 'neutral', 'open', 'wide', 'round', 'teeth', 'tongue'] as const;
type MouthShape = typeof mouthShapes[number];
const parts = ['rearArm', 'rearLeg', 'frontLeg', 'body', 'frontArm', 'head'] as const;
const passengerIds = [0, 1, 2, 3];
const screenActions: Record<string, string> = {
  pin: 'A/B DASHBOARD · PINNED', refresh: 'A/B · STILL RUNNING', debug: 'CHECKING CHANGES',
  draft: 'DRAFT · UNSENT', withdraw: 'DRAFT · UNSENT',
  reply: 'COMMENT · SENT',
  teammate: 'REVIEW IN PROGRESS', lastReview: 'FRONTIE · REVIEW',
};
const plates = ['terminal', 'desk', 'archive', 'outro', 'bedroom', 'threshold', 'switchroom', 'days-concourse', 'junction', 'days-desk', 'weeks-desk', 'months-service', 'years-concourse'] as const;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const timeText = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
const findAt = (t: number, marks: readonly number[]) => marks.reduce((result, mark, index) => t >= mark ? index : result, 0);
const shotStarts = shots.map(({ start }) => start);
const lyricPreview = 0.24;
const lyricStarts = lyrics.map(({ words }) => words[0] - lyricPreview);

const Puppet = memo(function Puppet({ era, mouth = 0, shape = 'closed' }: { era: Performer; mouth?: number; shape?: MouthShape }) {
  const layout = layouts[era];
  if (!layout) return null;
  const cutout = (part: typeof parts[number], extra?: CSSProperties, jaw = false) => {
    const box = layout.layers[part];
    return (
      // Cropped sprites preserve the measured offsets from the original rig.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={jaw ? 'jaw' : part} alt="" className={styles.cutout} data-part={part} data-jaw={jaw || undefined} draggable={false}
        src={`${art}/${era}-${part}.webp`}
        style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%`, ...extra }} />
    );
  };
  const talking = shape !== 'closed' && era !== 'teammate';
  const head = layout.layers.head;
  const pivotX = (layout.mouth.x - head.x) / head.w * 100;
  const pivotY = (layout.mouth.y - head.y) / head.h * 100;
  const seam = `${pivotX - 16}% ${pivotY - 5}%, ${pivotX - 9}% ${pivotY - 1}%, ${pivotX + 9}% ${pivotY - 1}%, ${pivotX + 16}% ${pivotY - 5}%`;
  const reverseSeam = seam.split(', ').reverse().join(', ');
  return (
    <div className={styles.puppet} data-performer={era} style={{ aspectRatio: layout.ratio }} aria-hidden="true">
      {parts.filter(part => part !== 'head').map(part => cutout(part))}
      <div className={styles.faceRig} data-articulating={talking} style={{ '--mouth-energy': mouth } as CSSProperties}>
        {cutout('head', talking ? { clipPath: `polygon(0 0,100% 0,100% 100%,${pivotX + 16}% 100%, ${reverseSeam}, ${pivotX - 16}% 100%,0 100%)` } : undefined)}
        {talking && cutout('head', { clipPath: `polygon(${seam},${pivotX + 16}% 100%,${pivotX - 16}% 100%)` }, true)}
        {era !== 'teammate' && <span className={styles.mouth} data-open={shape !== 'closed'} data-shape={shape} style={{ left: `${layout.mouth.x * 100}%`, top: `${layout.mouth.y * 100}%`, width: `${layout.mouth.w * 100}%`, '--mouth-energy': mouth } as CSSProperties}><i /></span>}
      </div>
    </div>
  );
});

function BedPuppet({ shape, mouth, visible }: { shape: MouthShape; mouth: number; visible: boolean }) {
  return <div className={styles.bedPuppet} hidden={!visible} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={styles.bedBody} alt="" src={`${art}/bed-body.webp`} draggable={false} decoding="sync" />
    <div className={styles.bedFace}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={`${art}/bed-head.webp`} draggable={false} decoding="sync" />
      <div className={styles.bedMouthRig}>
        <span className={styles.mouth} data-shape={shape} data-open={shape !== 'closed'}
          style={{ '--mouth-energy': mouth } as CSSProperties}><i /></span>
      </div>
    </div>
  </div>;
}

const travelerParts = ['back', 'front', 'body'] as const;

function footCycle(phase: number) {
  const contact = 0.62;
  if (phase <= contact) return { x: 0.5 - phase / contact, lift: 0 };
  const swing = (phase - contact) / (1 - contact);
  return { x: -0.5 * Math.cos(swing * Math.PI), lift: Math.sin(swing * Math.PI) };
}

const Passenger = memo(function Passenger({ index, time, scale, speedX, speedY }: {
  index: number; time: number; scale: number; speedX: number; speedY: number;
}) {
  const pose = walkRigs[index];
  const cadence = 0.91 + index * 0.051;
  const cycles = (time * cadence + index * 0.28) % 1;
  // During contact, counter-travel by the distance the body covers in 62% of a stride.
  const stance = 0.62 / (cadence * scale);
  const feet = { back: footCycle((cycles + 0.5) % 1), front: footCycle(cycles) };
  return <div className={styles.passenger} style={{ '--i': index, aspectRatio: pose.ratio, '--step-bob': Math.sin(cycles * Math.PI * 2) } as CSSProperties} aria-hidden="true">
    {travelerParts.map(part => {
      const box = pose.layers[part];
      const foot = part === 'body' ? null : feet[part];
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={part} alt="" data-traveler-part={part} src={`${art}/traveler-${index + 1}-${part}.webp`} draggable={false}
          style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%`,
            '--foot-x': (foot?.x ?? 0) * speedX * stance, '--foot-y': (foot?.x ?? 0) * speedY * stance,
            '--lift': foot?.lift ?? 0 } as CSSProperties} />
      );
    })}
  </div>;
});

// Foot coordinates were measured against the tile seams in the respective plates.
// A walker's origin is the point on the floor, not the top of the cutout.
const corridorPaths = [
  [[11, 86], [22, 84], [33, 83], [51, 71]],
  [[25, 82], [36, 78], [48, 77], [63, 66]],
  [[39, 78], [47, 74], [60, 72], [76, 62]],
  [[51, 74], [55, 69], [68, 61], [89, 67]],
];
const corridorDuration = lyrics[4].start - lyrics[0].start;
const rainStreaks = Array.from({ length: 32 }, (_, i) => ({
  x: (i * 43.1) % 111 - 5, phase: (i * 0.38197) % 1, speed: 0.82 + (i % 7) * 0.116,
}));
function Rainfall() {
  return <div className={styles.liveRain} aria-hidden="true">
    {rainStreaks.map(({ x, phase, speed }, index) => <i key={index} style={{ '--rain-x': `${x}%`, '--rain-phase': phase, '--rain-speed': speed } as CSSProperties} />)}
    {[18, 38, 63, 81].map((x, index) => <b key={x} style={{ '--ripple-x': `${x}%`, '--ripple-phase': index * 0.27 } as CSSProperties} />)}
  </div>;
}

function ArrivalPicture({ time, opacity, pulse }: { time: number; opacity: number; pulse: number }) {
  const progress = clamp(time / shots[1].start);
  return <div className={`${styles.stage} ${styles.arrivalPicture}`} data-era="days" data-shot="arrival" data-action="cross"
    style={{ opacity, '--time': time, '--shot-progress': progress, '--pulse': pulse } as CSSProperties} aria-hidden="true">
    <div className={styles.world}>
      <div className={styles.plate} data-plate="threshold" style={{ backgroundImage: `url('${art}/threshold.webp')` }} />
      <div className={styles.windowLight} />
      <div className={styles.rain} />
      <Rainfall />
      <div className={styles.floorShadow} />
      <Puppet era="days" />
    </div>
    <div className={styles.chromaticLight} />
    <div className={styles.vignette} />
    <div className={styles.title}><small>FRONT-LINE</small><strong>ETERNAL<br/>ROLLOUT</strong></div>
  </div>;
}

function Calendar({ era, nextEra }: { era: Era; nextEra: Era }) {
  const page = (label: Era) => <>
    <small>TIME ELAPSED</small><strong>{label.toUpperCase()}</strong>
    <span className={styles.calendarGrid}>
      {Array.from({ length: 28 }, (_, index) => <i key={index} data-crossed={index < (label === 'years' ? 23 : label === 'months' ? 17 : label === 'weeks' ? 9 : 4)}>{index + 1}</i>)}
    </span>
  </>;
  return <div className={styles.calendar} aria-hidden="true">
    <div className={styles.calendarNext}>{page(nextEra)}</div>
    <div className={styles.calendarLeaf}>
      <div className={styles.calendarFace}>{page(era)}</div>
      <div className={styles.calendarBack} />
    </div>
  </div>;
}

function KeyboardHands({ typing, right, left }: { typing: boolean; right: number; left: number }) {
  return <div className={styles.keyboardHands} data-typing={typing} aria-hidden="true"
    style={{ '--right-key': right, '--left-key': left } as CSSProperties}>
    <i className={styles.rightKeycap} />
    <span className={styles.rightKeyHand}>
      <i className={styles.sleeveExtension} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.handSprite} alt="" src={`${art}/hand.webp`} draggable={false} />
    </span>
    {typing && <>
      <i className={styles.leftKeycap} />
      <span className={styles.leftKeyHand}>
        <i className={styles.sleeveExtension} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className={styles.handSprite} alt="" src={`${art}/left-hand.webp`} draggable={false} />
      </span>
    </>}
  </div>;
}

function FloorTraffic({ progress: p, time }: { progress: number; time: number }) {
  const q = 1 - p;
  return <div className={styles.floorTraffic} aria-hidden="true">
    {corridorPaths.map(([from, first, second, to], index) => {
      const position = (axis: number) => q ** 3 * from[axis] + 3 * q * q * p * first[axis] + 3 * q * p * p * second[axis] + p ** 3 * to[axis];
      const speed = (axis: number) => 3 * (q * q * (first[axis] - from[axis]) +
        2 * q * p * (second[axis] - first[axis]) + p * p * (to[axis] - second[axis])) / corridorDuration;
      const x = position(0);
      const y = position(1);
      const scale = 0.47 + (y - 43) / 94;
      return <div key={index} data-floor-walker={index} className={styles.floorWalker}
        style={{ left: `${x}%`, top: `${y}%`, '--walker-zoom': scale, zIndex: Math.round(y) } as CSSProperties}>
        <i/><Passenger index={index} time={time} scale={scale} speedX={speed(0)} speedY={speed(1) * 9 / 16} />
      </div>;
    })}
  </div>;
}

function Plane() {
  return <svg className={styles.plane} viewBox="0 0 250 65" fill="none" aria-hidden="true"><path d="m17 39 15-2-12-22h15l23 20h51L75 8h19l59 26 66 2c13 0 21 5 23 10-5 5-15 10-35 10H45C27 56 19 50 17 39Z" fill="#cfc5b2" stroke="#2b263c" strokeWidth="2.5"/><path d="m124 47 45 4-48 12-29-2 26-11M41 43h164" stroke="#837189" strokeWidth="3" strokeDasharray="4 5"/><path d="m32 22 17 14 12 1-15-9Z" fill="#aa6768"/></svg>;
}

export function EternalRolloutExperience() {
  const audio = useRef<HTMLAudioElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(1);
  const [audioError, setAudioError] = useState(false);
  const eraIndex = findAt(time, eraStarts);
  const era = eras[eraIndex];
  const shotIndex = findAt(time, shotStarts);
  const shot = shots[shotIndex];
  const shotProgress = clamp((time - shot.start) / ((shots[shotIndex + 1]?.start ?? duration) - shot.start));
  const cueIndex = findAt(time, lyricStarts);
  const line = lyrics[cueIndex];
  const cue = time >= lyricStarts[cueIndex] && time < line.end + 0.24 ? line : undefined;
  const highlightClock = time + 0.085;
  const activeWord = cue && highlightClock >= cue.words[0] ? findAt(highlightClock, cue.words) : -1;
  const [visemes, setVisemes] = useState<Uint8Array | null>(null);
  const accents = useRef<Uint8Array | null>(null);
  const nextEra = eras[Math.min(eraIndex + 1, eras.length - 1)];
  const isInsert = ['pin', 'refresh', 'draft', 'withdraw', 'reply', 'lastReview'].includes(shot.action);
  const showsStation = isInsert || shot.action === 'teammate';
  const showsFolder = shot.view === 'archive' || shot.action === 'remember';
  const showsPhone = shot.action === 'ignore';
  const isActivation = shot.action === 'activate';
  const typing = shot.action === 'draft' || shot.action === 'withdraw' || shot.action === 'reply';
  const draft = 'I could use a hand.';
  const draftProgress = shot.action === 'draft' ? clamp((time - 85.44) / 1.85) : 1 - clamp((time - 89.84) / 1.05);
  const keyTime = Math.max(0, time - shot.start);
  const keyStroke = (position: number) => clamp(1.31 - Math.abs(position) / .092);
  const rightPress = typing
    ? keyStroke(keyTime % .26 - .13)
    : shot.action === 'pin'
      ? keyStroke(time - lyrics[4].words[5])
      : keyStroke(keyTime % 1.7 - .76);
  const leftPress = typing ? keyStroke((keyTime + .13) % .26 - .13) : 0;
  const corridorProgress = clamp((time - lyrics[0].start) / corridorDuration);
  const coldProgress = clamp((time - lyrics[35].words[7]) / 0.46);
  const touch = time >= 5.18;
  const approach = clamp((time - 4.12) / (5.18 - 4.12));
  const release = clamp((time - 5.43) / 0.65);
  const fingertipOffset = (1 - approach * approach * (3 - 2 * approach)) * 55 + release * release * 52;
  const corridorCut = [lyrics[0].start, lyrics[4].start].find(boundary => Math.abs(time - boundary) < .57);
  const weekTurn = clamp((time - (eraStarts[1] - .65)) / 1.05);
  const wipeIndex = eraStarts.findIndex((boundary, index) => index > 1 && time >= boundary - 0.7 && time <= boundary + 0.55);
  const wipeProgress = wipeIndex > 0 ? (time - eraStarts[wipeIndex] + 0.7) / 1.25 : 0;
  const isEmpty = shot.view === 'empty' || shot.view === 'departure';
  const isArrival = shot.view === 'arrival';
  const isDeparture = shot.view === 'departure';
  const returnStart = duration - 2.45;
  const returnProgress = clamp((time - returnStart) / 2.36);
  const returnOpacity = returnProgress * returnProgress * (3 - 2 * returnProgress);
  const frameIndex = Math.floor(time * 50);
  const pulse = (accents.current?.[frameIndex] ?? 0) / 255;
  const archiveProgress = clamp((time - lyrics[11].start) / (lyrics[14].start - lyrics[11].start));
  const archiveFocus = highlightClock >= lyrics[13].words[1] ? 'of2'
    : highlightClock >= lyrics[12].words[0] ? 'html5' : undefined;
  const blueRise = clamp((time - lyrics[32].words[4]) / 0.96);
  const finalBreath = clamp((bedroomCut - time) / (bedroomCut - lyrics[33].words[1]));
  const bedroomLight = blueRise * finalBreath;
  const serviceLight = 1 - .66 * Math.max(0, 1 - Math.abs(time - lyrics[19].words[7]) / .27);
  const mouthFrame = isEmpty ? 0 : (visemes?.[frameIndex] ?? 0);
  const mouthShape = mouthShapes[mouthFrame >> 5] ?? 'closed';
  const mouth = (mouthFrame & 31) / 31;

  useEffect(() => {
    const previousTitle = document.title;
    const title = 'Eternal Rollout · Front-Line';
    const applyTitle = () => {
      if (document.title !== title) document.title = title;
    };
    // Next can apply the layout's generic title after this client route has mounted.
    const observer = new MutationObserver(applyTitle);
    observer.observe(document.head, { subtree: true, childList: true, characterData: true });
    applyTitle();
    return () => {
      observer.disconnect();
      if (document.title === title) document.title = previousTitle;
    };
  }, []);

  useEffect(() => {
    const upcoming = [
      ...[...eras, 'teammate'].flatMap(name => parts.map(part => `${name}-${part}`)),
      ...passengerIds.flatMap(i => travelerParts.map(part => `traveler-${i + 1}-${part}`)),
      ...plates, 'hand', 'left-hand', 'chair', 'console', 'gate-projector', 'folder', 'phone', 'coat', 'bed-body', 'bed-head',
    ];
    const preloaded = upcoming.map((name) => {
      const image = new window.Image();
      image.src = `${art}/${name}.webp`;
      void image.decode().catch(() => undefined);
      return image;
    });
    return () => {
      preloaded.length = 0;
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    void fetch('/assets/rollout/visemes.bin', { signal: request.signal }).then(async (response) => {
      if (response.ok) setVisemes(new Uint8Array(await response.arrayBuffer()));
    }).catch(() => undefined);
    void fetch('/assets/rollout/accent.bin', { signal: request.signal }).then(async (response) => {
      if (response.ok) accents.current = new Uint8Array(await response.arrayBuffer());
    }).catch(() => undefined);
    return () => request.abort();
  }, []);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;
    const attempt = () => { if (document.visibilityState === 'visible') void player.play().catch(() => undefined); };
    attempt();
    document.addEventListener('visibilitychange', attempt);
    const remove = () => document.removeEventListener('visibilitychange', attempt);
    player.addEventListener('play', remove, { once: true });
    return () => { remove(); player.removeEventListener('play', remove); };
  }, []);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = -1;
    const tick = () => {
      const position = audio.current?.currentTime ?? 0;
      if (Math.floor(position * 50) !== last) {
        last = Math.floor(position * 50);
        setTime(position);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing]);


  const togglePlayback = () => {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    void player.play().catch((error: unknown) => {
      if (!(error instanceof DOMException) || !['AbortError', 'NotAllowedError'].includes(error.name)) {
        setAudioError(true);
      }
    });
  };

  const seekPlayback = (position: number) => {
    const player = audio.current;
    if (!player) return;
    player.currentTime = position;
    setTime(position);
  };

  const changeVolume = (level: number) => {
    const player = audio.current;
    if (!player) return;
    player.volume = level;
    player.muted = false;
    setVolume(level);
  };

  return (
    <main className={styles.page} style={{ '--transport-pulse': playing ? pulse : 0 } as CSSProperties}>
      <section className={styles.deck} aria-label="Eternal Rollout music video">
        <div className={styles.stage} data-era={era} data-shot={shot.view} data-action={shot.action} data-insert={isInsert} data-playing={playing} style={{
          '--time': time,
          '--pulse': pulse,
          '--shot-progress': shotProgress,
          '--bedroom-progress': clamp((time - lyrics[31].start) / (bedroomCut - lyrics[31].start)),
          '--bedroom-blue': bedroomLight,
          '--bedroom-breath': finalBreath,
          '--empty-progress': clamp((time - bedroomCut) / (duration - bedroomCut)),
          '--corridor-progress': corridorProgress,
          '--cold': coldProgress,
          '--week-turn': weekTurn,
          '--archive-progress': archiveProgress,
        } as CSSProperties}>
          {!isArrival && <div className={styles.world} aria-hidden="true">
            {plates.map(plate => <div key={plate} className={styles.plate} data-plate={plate} style={{ backgroundImage: `url('${art}/${plate}.webp')` }} />)}
            <div className={styles.windowLight} />
            <div className={styles.rain} />
            {shot.action === 'hover' &&
              <div className={styles.serviceLight} style={{ opacity: serviceLight }} />}
            {shot.view === 'board' && <Plane />}
            {(shot.action === 'stride' || shot.action === 'route') && <div className={styles.corridorSign}><small>FLIGHTS</small><b>A/B</b></div>}
            {shot.action === 'persist' && <div className={styles.corridorSign}><small>FLIGHTS</small><b>A/B</b><em>IN PROGRESS</em></div>}
            {(shot.action === 'route' || shot.action === 'stride') && <FloorTraffic progress={corridorProgress} time={time} />}
            <div className={styles.floorShadow} />
            <div className={styles.inkTide}><i/><i/><i/></div>
            {isEmpty && <div className={styles.backlight} />}
            <div className={styles.emptyPlace} hidden={!isEmpty}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.seat} alt="" src={`${art}/chair.webp`} draggable={false} decoding="sync" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.coat} alt="" src={`${art}/coat.webp`} draggable={false} decoding="sync" />
              <span className={styles.coatName}>Frontie</span>
            </div>
            <div className={styles.ribbon} />
            {(shot.action === 'teammate' || shot.action === 'incoming') && <Puppet era="teammate" />}
            {shot.action === 'readReply' && <div className={styles.replyLight} />}
            <BedPuppet mouth={mouth} shape={mouthShape} visible={shot.view === 'bedroom'} />
            {shot.view === 'bedroom' && <div className={styles.bedroomScreenLight} />}
            {!isEmpty && !isInsert && !isActivation && shot.view !== 'bedroom' && shot.view !== 'calendar' &&
              <Puppet key={era} era={era} mouth={mouth} shape={mouthShape} />}
            {shot.action === 'lastGlance' && <div className={styles.counterForeground}
              style={{ backgroundImage: `url('${art}/days-desk.webp')` }} />}
          {isActivation && <div className={styles.activation} data-active={touch} aria-hidden="true">
            <div className={styles.activationPlate}><i/><strong>A/B</strong><span/></div>
            <span className={styles.activationHand} style={{ '--fingertip-offset': `${fingertipOffset}%` } as CSSProperties}>
              <i className={styles.sleeveExtension}/>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.handSprite} alt="" src={`${art}/hand.webp`} draggable={false}/>
            </span>
          </div>}
          </div>}

          {shot.action === 'coldChair' && <div className={styles.coldLight} aria-hidden="true" />}
          <div className={styles.chromaticLight} aria-hidden="true"/>
          <div className={styles.stationBoard} aria-hidden="true"><span>FLIGHTS / MFE</span><strong>A/B TEST</strong><em>IN PROGRESS</em></div>
          {shot.view === 'calendar' && <Calendar era={era} nextEra={nextEra} />}
          {(shot.view === 'archive' || showsPhone) && <div className={styles.insertBacking} data-kind={showsPhone ? 'call' : 'file'} aria-hidden="true"><i/></div>}
          {showsFolder && <div className={styles.archive} data-focus={shot.view === 'archive' ? archiveFocus : undefined} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.folder} alt="" src={`${art}/folder.webp`} draggable={false} />
            <b>frontend-html5</b><b>OF2</b>
          </div>}
          {shot.action === 'remember' && <div className={styles.reflection} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={`${art}/days-head.webp`} draggable={false} />
          </div>}
          <div className={styles.dispatchDesk} aria-hidden="true"><i/><span/><span/></div>
          {showsStation && <div className={styles.workstation} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.consoleProp} alt="" src={`${art}/console.webp`} draggable={false} />
            <div className={styles.review}>
              <small>FLIGHTS / MFE</small>
              <div><i/><i/><i/><i/><i/></div>
              <b>{screenActions[shot.action] ?? 'A/B · IN PROGRESS'}</b>
              {(shot.action === 'draft' || shot.action === 'withdraw') && <p className={styles.unsentText}>
                {draft.slice(0, Math.round(draft.length * draftProgress))}<i/>
              </p>}
            </div>
            {isInsert && <KeyboardHands typing={typing} right={rightPress} left={leftPress} />}
          </div>}
          {showsPhone && <div className={styles.phone} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={`${art}/phone.webp`} draggable={false} /><i/>
          </div>}
          <div className={styles.vignette} aria-hidden="true" />
          {corridorCut != null &&
            <div className={styles.corridorPillar} aria-hidden="true"
              style={{ '--cut-progress': clamp((time - corridorCut + .57) / 1.14) } as CSSProperties} />}
          {weekTurn > 0 && weekTurn < 1 && <div className={styles.weekTurn} aria-hidden="true"><i /></div>}
          {wipeIndex > 0 && <div className={styles.eraWipe} data-next={eras[wipeIndex]} aria-hidden="true" style={{ '--wipe': wipeProgress } as CSSProperties}><i/><i/></div>}
          <header className={styles.chapter} aria-hidden="true"><i /> <span>{era.toUpperCase()}</span></header>
          {cue && <div key={cueIndex} className={styles.lyric} data-line={cueIndex} data-preview={activeWord < 0} aria-label={cue.text}>
            {cue.text.split(' ').map((word,i,array) => <span key={i} data-word={word.toLowerCase().replace(/[^a-z]/g, '')} data-state={i === activeWord ? 'current' : i < activeWord ? 'past' : 'future'}>{word}{i < array.length - 1 ? ' ' : ''}</span>)}
          </div>}
          {(isArrival || (isDeparture && returnProgress > 0)) &&
            <ArrivalPicture time={isArrival ? time : time - duration} opacity={isArrival ? 1 : returnOpacity} pulse={pulse} />}
          <div className={styles.gateDevice} role="group" aria-label="Controles de reproducción">
            <button type="button" className={styles.transportKey} aria-label={playing ? 'Pause' : 'Play'} data-active={playing} onClick={togglePlayback}>
              <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
            </button>
            <label className={styles.gateTimeline}>
              <span className={styles.gateReadout} aria-hidden="true">
                <time>{timeText(time)}</time><span> / {timeText(duration)}</span>
                <span className={styles.signalDots}>{Array.from({ length: 8 }, (_, n) => <i key={n} style={{ '--lamp': n } as CSSProperties} />)}</span>
              </span>
              <input className={styles.gateSlider} aria-label="Posición" aria-valuetext={`${timeText(time)} de ${timeText(duration)}`}
                type="range" min={0} max={duration} step={0.01} value={time} onChange={(event) => seekPlayback(event.currentTarget.valueAsNumber)}
                style={{ '--level': `${time / duration * 100}%` } as CSSProperties} />
            </label>
            <label className={styles.gateVolume}>
              <span aria-hidden="true">VOL</span>
              <input className={styles.gateSlider} aria-label="Volumen" aria-valuetext={`${Math.round(volume * 100)} %`}
                type="range" min={0} max={100} step={1} value={volume * 100} onChange={(event) => changeVolume(event.currentTarget.valueAsNumber / 100)}
                style={{ '--level': `${volume * 100}%` } as CSSProperties} />
            </label>
          </div>
        </div>
        {audioError && <p className={styles.error} role="status">The track could not load.</p>}
        <audio ref={audio} src={audioSrc} preload="auto" autoPlay loop onPlay={() => { setPlaying(true); setAudioError(false); }}
          onPause={(event) => { setPlaying(false); setTime(event.currentTarget.currentTime); }}
          onSeeked={(event) => setTime(event.currentTarget.currentTime)}
          onVolumeChange={(event) => setVolume(event.currentTarget.muted ? 0 : event.currentTarget.volume)}
          onError={() => setAudioError(true)} />
      </section>
    </main>
  );
}
