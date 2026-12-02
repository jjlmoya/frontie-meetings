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
const layouts: Partial<Record<string, typeof rig.days>> = rig;
const eras = ['days', 'weeks', 'months', 'years'] as const;
const eraStarts = [0, lyrics[9].start, lyrics[18].start, lyrics[27].start];
const shots = [
  { start: 0, view: 'arrival', action: 'cross' },
  { start: 3.9, view: 'switchroom', action: 'activate' },
  { start: lyrics[0].start, view: 'walk', action: 'stride' },
  { start: lyrics[2].start, view: 'walk', action: 'route' },
  { start: lyrics[4].start, view: 'desk', action: 'pin' },
  { start: lyrics[5].start, view: 'coat', action: 'takeCoat' },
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
  { start: lyrics[33].start, view: 'empty', action: 'blackout' },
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
  pin: 'ROLLOUT · PINNED', refresh: 'A/B · STILL RUNNING', debug: 'CHECKING CHANGES',
  draft: 'DRAFT · UNSENT', withdraw: 'DRAFT · UNSENT', incoming: 'INCOMING REVIEW',
  reply: 'COMMENT · SENT', readReply: 'REPLY RECEIVED', ignore: 'A/B · STILL RUNNING',
  teammate: 'REVIEW IN PROGRESS', lastReview: 'FRONTIE · REVIEW', lastName: 'FRONTIE · LAST REVIEW',
};
const plates = ['terminal', 'desk', 'archive', 'outro', 'bedroom', 'threshold', 'switchroom', 'days-concourse', 'junction', 'days-desk'] as const;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const timeText = (t: number) => `${Math.floor(t / 60)}:${Math.floor(t % 60).toString().padStart(2, '0')}`;
const findAt = (t: number, marks: readonly number[]) => marks.reduce((result, mark, index) => t >= mark ? index : result, 0);
const shotStarts = shots.map(({ start }) => start);
const lyricStarts = lyrics.map(({ start }) => start);

const Puppet = memo(function Puppet({ era, mouth = 0, shape = 'closed' }: { era: Performer; mouth?: number; shape?: MouthShape }) {
  const layout = layouts[era];
  if (!layout) return null;
  const cutout = (part: typeof parts[number]) => {
    const box = layout.layers[part];
    return (
      // Cropped sprites preserve the measured offsets from the original rig.
      // eslint-disable-next-line @next/next/no-img-element
      <img key={part} alt="" className={styles.cutout} data-part={part} draggable={false}
        src={`${art}/${era}-${part}.webp`}
        style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%` }} />
    );
  };
  return (
    <div className={styles.puppet} data-performer={era} style={{ aspectRatio: layout.ratio }} aria-hidden="true">
      {parts.filter(part => part !== 'head').map(cutout)}
      <div className={styles.faceRig}>
        {cutout('head')}
        {era !== 'teammate' && <span className={styles.mouth} data-open={shape !== 'closed'} data-shape={shape} style={{ left: `${layout.mouth.x * 100}%`, top: `${layout.mouth.y * 100}%`, width: `${layout.mouth.w * 100}%`, '--mouth-energy': mouth } as CSSProperties}><i /></span>}
      </div>
    </div>
  );
});

function BedPuppet({ shape, mouth }: { shape: MouthShape; mouth: number }) {
  return <div className={styles.bedPuppet} aria-hidden="true">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img className={styles.bedBody} alt="" src={`${art}/bed-body.webp`} draggable={false} />
    <div className={styles.bedFace}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img alt="" src={`${art}/bed-head.webp`} draggable={false} />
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

const Passenger = memo(function Passenger({ index, time, speed = 1 }: { index: number; time: number; speed?: number }) {
  const pose = walkRigs[index];
  const cycles = (time * (1.14 + index * 0.066) * speed + index * 0.28) % 1;
  const feet = { back: footCycle((cycles + 0.5) % 1), front: footCycle(cycles) };
  return <div className={styles.passenger} style={{ '--i': index, aspectRatio: pose.ratio, '--step-bob': Math.sin(cycles * Math.PI * 2) } as CSSProperties} aria-hidden="true">
    {travelerParts.map(part => {
      const box = pose.layers[part];
      const foot = part === 'body' ? null : feet[part];
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={part} alt="" data-traveler-part={part} src={`${art}/traveler-${index + 1}-${part}.webp`} draggable={false}
          style={{ left: `${box.x * 100}%`, top: `${box.y * 100}%`, width: `${box.w * 100}%`, height: `${box.h * 100}%`,
            '--foot-x': foot?.x ?? 0, '--lift': foot?.lift ?? 0 } as CSSProperties} />
      );
    })}
  </div>;
});

// Foot coordinates were measured against the tile seams in the respective plates.
// A walker's origin is the point on the floor, not the top of the cutout.
const corridorPaths = [
  [[11, 86], [19, 84], [29, 82]], [[25, 82], [33, 79], [43, 76]],
  [[39, 78], [46, 74], [54, 72]], [[51, 74], [57, 70], [63, 66]],
];
const junctionPaths = [
  [[29, 82], [39, 80], [50, 72]], [[43, 76], [51, 74], [63, 66]],
  [[54, 72], [62, 70], [76, 62]], [[63, 66], [70, 64], [87, 67]],
];
const rainStreaks = Array.from({ length: 32 }, (_, i) => ({
  x: (i * 43.1) % 111 - 5, phase: (i * 0.38197) % 1, speed: 0.82 + (i % 7) * 0.116,
}));
function Rainfall() {
  return <div className={styles.liveRain} aria-hidden="true">
    {rainStreaks.map(({ x, phase, speed }, index) => <i key={index} style={{ '--rain-x': `${x}%`, '--rain-phase': phase, '--rain-speed': speed } as CSSProperties} />)}
    {[18, 38, 63, 81].map((x, index) => <b key={x} style={{ '--ripple-x': `${x}%`, '--ripple-phase': index * 0.27 } as CSSProperties} />)}
  </div>;
}

function FloorTraffic({ progress, split, time }: { progress: number; split: boolean; time: number }) {
  const paths = split ? junctionPaths : corridorPaths;
  return <div className={styles.floorTraffic} aria-hidden="true">
    {paths.map((path, index) => {
      const [from, control, to] = path;
      const p = progress;
      const q = 1 - p;
      const x = q * q * from[0] + 2 * q * p * control[0] + p * p * to[0];
      const y = q * q * from[1] + 2 * q * p * control[1] + p * p * to[1];
      const scale = 0.47 + (y - 43) / 94;
      return <div key={index} data-floor-walker={index} className={styles.floorWalker}
        style={{ left: `${x}%`, top: `${y}%`, '--walker-zoom': scale, '--walker-facing': 1 } as CSSProperties}>
        <i/><Passenger index={index} time={time} speed={0.92} />
      </div>;
    })}
  </div>;
}

function Plane() {
  return <svg className={styles.plane} viewBox="0 0 250 65" fill="none" aria-hidden="true"><path d="m17 39 15-2-12-22h15l23 20h51L75 8h19l59 26 66 2c13 0 21 5 23 10-5 5-15 10-35 10H45C27 56 19 50 17 39Z" fill="#cfc5b2" stroke="#2b263c" strokeWidth="2.5"/><path d="m124 47 45 4-48 12-29-2 26-11M41 43h164" stroke="#837189" strokeWidth="3" strokeDasharray="4 5"/><path d="m32 22 17 14 12 1-15-9Z" fill="#aa6768"/></svg>;
}

export function EternalRolloutExperience() {
  const audio = useRef<HTMLAudioElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const eraIndex = findAt(time, eraStarts);
  const era = eras[eraIndex];
  const shotIndex = findAt(time, shotStarts);
  const shot = shots[shotIndex];
  const cueIndex = findAt(time, lyricStarts);
  const line = lyrics[cueIndex];
  const cue = time >= line.start && time < line.end + 0.18 ? line : undefined;
  const activeWord = cue ? findAt(time, cue.words) : -1;
  const [visemes, setVisemes] = useState<Uint8Array | null>(null);
  const accents = useRef<Uint8Array | null>(null);
  const nextEra = eras[Math.min(eraIndex + 1, eras.length - 1)];
  const isInsert = ['pin', 'refresh', 'draft', 'withdraw', 'reply', 'lastReview'].includes(shot.action);
  const showsFolder = shot.view === 'archive' || shot.action === 'remember';
  const showsPhone = shot.action === 'ignore';
  const isActivation = shot.action === 'activate';
  const typing = shot.action === 'draft' || shot.action === 'withdraw' || shot.action === 'reply';
  const draft = 'I could use a hand.';
  const draftProgress = shot.action === 'draft' ? clamp((time - 85.44) / 1.85) : 1 - clamp((time - 89.84) / 1.05);
  const reachKey = shot.action === 'pin'
    ? clamp((time - 22.09) / 0.55) * (1 - clamp((time - 23.1) / 0.36))
    : shot.action === 'refresh' ? Math.pow(Math.max(0, Math.sin(time * 4.2)), 5)
    : clamp((time - shot.start) / 0.36);
  const corridorProgress = clamp((time - lyrics[0].start) / (lyrics[4].start - lyrics[0].start));
  const coatReach = clamp((time - 25.1) / 1.16);
  const coatGrip = clamp((time - 26.28) / 0.41);
  const coldProgress = clamp((time - lyrics[35].words[7]) / 0.46);
  const touch = time >= 5.18;
  const approach = clamp((time - 4.12) / (5.18 - 4.12));
  const release = clamp((time - 5.43) / 0.65);
  const fingertipOffset = (1 - approach * approach * (3 - 2 * approach)) * 55 + release * release * 52;
  const wipeIndex = eraStarts.findIndex((boundary, index) => index > 0 && time >= boundary - 0.7 && time <= boundary + 0.55);
  const wipeProgress = wipeIndex > 0 ? (time - eraStarts[wipeIndex] + 0.7) / 1.25 : 0;
  const isEmpty = shot.view === 'empty' || shot.view === 'departure';
  const mouthFrame = cue && !isEmpty && time < cue.end ? (visemes?.[Math.floor(time * 50)] ?? 0) : 0;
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
      const pulse = (accents.current?.[Math.floor(position * 50)] ?? 0) / 255;
      stage.current?.style.setProperty('--pulse', pulse.toFixed(3));
      const index = findAt(position, shotStarts);
      const progress = clamp((position - shots[index].start) / ((shots[index + 1]?.start ?? duration) - shots[index].start));
      stage.current?.style.setProperty('--shot-progress', progress.toFixed(4));
      stage.current?.style.setProperty('--time', position.toFixed(3));
      stage.current?.style.setProperty('--bedroom-progress', clamp((position - lyrics[31].start) / (lyrics[33].start - lyrics[31].start)).toFixed(4));
      if (Math.floor(position * 30) !== last) {
        last = Math.floor(position * 30);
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

  return (
    <main className={styles.page} style={{ '--transport-pulse': playing ? (accents.current?.[Math.floor(time * 50)] ?? 0) / 255 : 0 } as CSSProperties}>
      <section className={styles.deck} aria-label="Eternal Rollout music video">
        <div ref={stage} className={styles.stage} data-era={era} data-shot={shot.view} data-action={shot.action} data-insert={isInsert} data-playing={playing} style={{
          '--corridor-progress': corridorProgress,
          '--coat-reach': coatReach * coatReach * (3 - 2 * coatReach),
          '--coat-grip': coatGrip * coatGrip * (3 - 2 * coatGrip),
          '--cold': coldProgress,
          '--reach-key': reachKey,
        } as CSSProperties}>
          <div className={styles.world} aria-hidden="true">
            {plates.map(plate => <div key={plate} className={styles.plate} data-plate={plate} style={{ backgroundImage: `url('${art}/${plate}.webp')` }} />)}
            <div className={styles.windowLight} />
            <div className={styles.rain} />
            {shot.action === 'cross' && <Rainfall />}
            <Plane />
            {(shot.action === 'stride' || shot.action === 'route') && <div className={styles.corridorSign}><small>FLIGHTS</small><b>A/B</b></div>}
            {shot.action === 'route' || shot.action === 'stride' ? (
              <FloorTraffic progress={clamp((time - shot.start) / ((shots[shotIndex + 1]?.start ?? duration) - shot.start))} split={shot.action === 'route'} time={time} />
            ) : null}
            <div className={styles.floorShadow} />
            <div className={styles.inkTide}><i/><i/><i/></div>
            {isEmpty && <div className={styles.emptyPlace}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.seat} alt="" src={`${art}/chair.webp`} draggable={false} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.coat} alt="" src={`${art}/coat.webp`} draggable={false} />
            </div>}
            <div className={styles.ribbon} />
            {shot.action === 'takeCoat' && <div className={styles.coatRack}>
              <i/><span className={styles.coatRackBase}/>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img alt="" src={`${art}/coat.webp`} draggable={false}/>
            </div>}
            {shot.action === 'teammate' && <Puppet era="teammate" />}
            {shot.view === 'bedroom' && <BedPuppet mouth={mouth} shape={mouthShape} />}
            {!isEmpty && !isInsert && !isActivation && shot.view !== 'bedroom' && <Puppet key={era} era={era} mouth={mouth} shape={mouthShape} />}
          {isActivation && <div className={styles.activation} data-active={touch} aria-hidden="true">
            <div className={styles.activationPlate}><i/><strong>A/B</strong><span/></div>
            <span className={styles.activationHand} style={{ '--fingertip-offset': `${fingertipOffset}%` } as CSSProperties}>
              <i className={styles.sleeveExtension}/>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.handSprite} alt="" src={`${art}/hand.webp`} draggable={false}/>
            </span>
          </div>}
          </div>

          {shot.action === 'coldChair' && <div className={styles.coldLight} aria-hidden="true" />}
          <div className={styles.chromaticLight} aria-hidden="true"/>
          <div className={styles.stationBoard} aria-hidden="true"><span>FLIGHTS / MFE</span><strong>ROLLOUT</strong><em>A/B &nbsp; IN PROGRESS</em></div>
          <div className={styles.calendar} aria-hidden="true">
            <div className={styles.calendarNext}><small>TIME ELAPSED</small><strong>{nextEra.toUpperCase()}</strong></div>
            <div className={styles.calendarLeaf}><small>TIME ELAPSED</small><strong>{era.toUpperCase()}</strong><i/><i/><i/><i/></div>
          </div>
          {(shot.view === 'archive' || showsPhone) && <div className={styles.insertBacking} data-kind={showsPhone ? 'call' : 'file'} aria-hidden="true"><i/></div>}
          {showsFolder && <div className={styles.archive} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.folder} alt="" src={`${art}/folder.webp`} draggable={false} />
            <b>frontend-html5</b><b>OF2</b>
          </div>}
          {shot.action === 'remember' && <div className={styles.reflection} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={`${art}/days-head.webp`} draggable={false} />
          </div>}
          <div className={styles.dispatchDesk} aria-hidden="true"><i/><span/><span/></div>
          <div className={styles.workstation} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.consoleProp} alt="" src={`${art}/console.webp`} draggable={false} />
            <div className={styles.review}>
              <small>FLIGHTS / MFE</small>
              <div><i/><i/><i/><i/><i/></div>
              <b>{screenActions[shot.action] ?? 'ROLLOUT PENDING'}</b>
              {(shot.action === 'draft' || shot.action === 'withdraw') && <p className={styles.unsentText}>
                {draft.slice(0, Math.round(draft.length * draftProgress))}<i/>
              </p>}
            </div>
          </div>
          {showsPhone && <div className={styles.phone} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" src={`${art}/phone.webp`} draggable={false} /><i/>
          </div>}
          {isInsert && (
            <div className={styles.insertGesture} data-typing={typing} aria-hidden="true">
              <span className={styles.hand}>
                <i className={styles.sleeveExtension}/>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.handSprite} alt="" src={`${art}/hand.webp`} draggable={false} />
              </span>
              {(shot.action === 'draft' || shot.action === 'withdraw' || shot.action === 'reply') && <span className={styles.leftHand}>
                <i className={styles.sleeveExtension}/>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={styles.handSprite} alt="" src={`${art}/left-hand.webp`} draggable={false} />
              </span>}
            </div>
          )}
          <div className={styles.flashbackCut} key={`cut-${shotIndex}`} aria-hidden="true" />
          <div className={styles.vignette} aria-hidden="true" />
          {wipeIndex > 0 && <div className={styles.eraWipe} data-next={eras[wipeIndex]} aria-hidden="true" style={{ '--wipe': wipeProgress } as CSSProperties}><i/><i/></div>}
          <header className={styles.chapter} aria-hidden="true"><i /> <span>{era.toUpperCase()}</span></header>
          {cue && <div key={cueIndex} className={styles.lyric} data-line={cueIndex} aria-label={cue.text}>
            {cue.text.split(' ').map((word,i,array) => <span key={i} data-word={word.toLowerCase().replace(/[^a-z]/g, '')} data-state={i === activeWord ? 'current' : i < activeWord ? 'past' : 'future'}>{word}{i < array.length - 1 ? ' ' : ''}</span>)}
          </div>}
          {shot.view === 'arrival' && <div className={styles.title} aria-hidden="true"><small>FRONT-LINE</small><strong>ETERNAL<br/>ROLLOUT</strong></div>}
          {shot.view === 'departure' && <div className={styles.closing} aria-hidden="true"><span>ROLLOUT PENDING</span></div>}
          <div className={styles.gateDevice}>
            <div className={styles.telemetry} data-live={playing} aria-hidden="true">
              <i className={styles.telemetryLed}/>
              <time>{timeText(time)}</time>
              <div className={styles.telemetryTrack} style={{ '--progress': `${time / duration * 100}%` } as CSSProperties}/>
              <div className={styles.signalDots}>{Array.from({ length: 10 }, (_, n) => <i key={n} style={{ '--lamp': n } as CSSProperties}/>)}</div>
            </div>
            <button type="button" className={styles.transportKey} aria-label={playing ? 'Pause' : 'Play'} data-active={playing} onClick={togglePlayback}>
              <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
            </button>
          </div>
        </div>
        {audioError && <p className={styles.error} role="status">The track could not load.</p>}
        <audio ref={audio} src={audioSrc} preload="auto" autoPlay loop onPlay={() => { setPlaying(true); setAudioError(false); }} onPause={() => setPlaying(false)} onError={() => setAudioError(true)} />
      </section>
    </main>
  );
}
