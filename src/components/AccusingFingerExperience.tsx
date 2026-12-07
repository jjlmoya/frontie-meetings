'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import lyricData from '../../public/assets/accusing-finger/lyrics.json';
import visemes from '../../public/assets/accusing-finger/visemes.json';
import vocalCues from '../../public/assets/accusing-finger/vocal-cues.json';
import { art, clamp, collapse, ease, edit, plates, ramp } from './accusingFingerCut';
import styles from './AccusingFingerExperience.module.css';
import { barrageAt } from './commitBarrages';

const audioUrl = '/assets/accusing-finger/audio/the-accusing-finger.m4a';
const cast = {
  point: 'frontie-accuser.webp',
  pointOpen: 'frontie-point-open.webp',
  spell: 'frontie-conjure.webp',
  spellClosed: 'frontie-spell-closed.webp',
  thrower: 'frontie-throw.webp',
  ledge: 'frontie-ledge.webp',
  verdict: 'frontie-verdict.webp',
  verdictClosed: 'frontie-verdict-closed.webp',
  throwerOpen: 'frontie-throw-open.webp',
  lunge: 'frontie-lunge.webp',
  closed: 'frontie-lunge-closed.webp',
  sitting: 'anonymous-human.webp',
  recoil: 'developer-recoil.webp',
  caught: 'developer-evidence.webp',
  buried: 'developer-paper-buried.webp',
  taped: 'developer-tape-tangle.webp',
  hit: 'developer-paper-hit.webp',
  smug: 'developer-smug.webp',
  hide: 'developer-hide.webp',
  defeated: 'developer-defeated.webp',
  flight: 'developer-flight.webp',
  stride: 'developer-stride.webp',
  falling: 'developer-falling.webp',
  back: 'developer-back.webp',
  reflection: 'developer-reflection.webp',
  choir: 'human-choir.webp',
  choirClosed: 'human-choir-closed.webp',
  finger: 'accusing-finger.webp',
  curtain: 'burning-curtain.webp',
  diff: 'flying-diff.webp',
  console: 'orchestra-console.webp',
  directClosed: 'shot-look-closed.webp',
};
const media = [...Object.values(plates), ...Object.values(cast)];

// Each accent belongs to an existing sung word. Use the same beat for the
// subtitle, Frontie's gesture and the accused developer's reaction.
const charges: Record<number, readonly number[]> = {
  0: [1, 2, 3, 7], 2: [2, 3], 4: [2, 3], 5: [1, 3, 5], 6: [1, 4], 7: [3],
  8: [1, 3, 8], 9: [2], 10: [3, 7], 11: [1, 5, 7], 12: [1, 7], 13: [2, 7],
  14: [2, 5], 15: [5, 7], 16: [4, 6], 17: [2, 6], 18: [1, 7], 19: [0, 4],
  21: [4, 7], 22: [2, 5], 23: [5, 8], 24: [2, 3], 25: [4], 26: [1, 4], 27: [4, 6, 8],
};

const vocal = vocalCues.tracks.vocal;

type Mouth = {
  alternate: string;
  closedMask?: string;
  openMask: string;
  origin: string;
};

const mouthCels: Record<string, Mouth> = {
  [cast.verdict]: {
    alternate: cast.verdictClosed, closedMask: 'ellipse(2.65% 1.4% at 50.7% 30.75%)',
    openMask: 'ellipse(1.48% .9% at 50.8% 30.8%)', origin: '50.8% 30.6%',
  },
  [cast.thrower]: {
    alternate: cast.throwerOpen, openMask: 'ellipse(1.5% .91% at 40.3% 32.07%)', origin: '40.3% 31.7%',
  },
  [cast.lunge]: {
    alternate: cast.closed, closedMask: 'ellipse(3.3% 2.45% at 62.15% 32.5%)',
    openMask: 'ellipse(1.66% 1.81% at 62.35% 32.35%)', origin: '62.35% 31.5%',
  },
  [cast.point]: {
    alternate: cast.pointOpen, openMask: 'ellipse(1.68% 1.26% at 51.08% 29.48%)', origin: '51.08% 28.9%',
  },
  [cast.spell]: {
    alternate: cast.spellClosed,
    closedMask: 'polygon(44% 26%, 53% 24.9%, 56.9% 24%, 56% 27.1%, 54% 30%, 52% 32.6%, 48.5% 32.9%, 46% 30.3%)',
    openMask: 'polygon(44.4% 26.1%, 51.7% 25.75%, 56.25% 24.75%, 55.4% 26.6%, 53.8% 29.8%, 52.3% 32.8%, 49.2% 32.4%, 46.6% 30%)',
    origin: '50.6% 26%',
  },
};

const directMouth: Mouth = {
  alternate: cast.directClosed, closedMask: 'ellipse(1.8% 3.35% at 49.2% 52.05%)',
  openMask: 'ellipse(1.27% 2.48% at 49.2% 52.1%)', origin: '49.2% 48.8%',
};

// Closed, teeth/lip, narrow, stretched, round, open.
const mouthShape = [[0, 0], [.88, .29], [.79, .52], [1.12, .58], [.69, .91], [1, 1]] as const;

// The five singers share one canvas, so the clipped cels retain their exact
// positions while each singer sways independently from their feet.
const choirCels = [
  { clip: 'inset(0 71.4% 0 0)', mouth: 'ellipse(1.05% 1.15% at 23.3% 17%)', origin: '23.3% 17%', foot: '19% 96%' },
  { clip: 'inset(0 58.2% 0 28.6%)', mouth: 'ellipse(1.05% 1.15% at 37.8% 21.5%)', origin: '37.8% 21.5%', foot: '36% 96%' },
  { clip: 'inset(0 43.5% 0 41.8%)', mouth: 'ellipse(1.1% 1.2% at 51.3% 12.9%)', origin: '51.3% 12.9%', foot: '50% 96%' },
  { clip: 'inset(0 28.6% 0 56.5%)', mouth: 'ellipse(1.1% 1.2% at 64.9% 19.9%)', origin: '64.9% 19.9%', foot: '65% 96%' },
  { clip: 'inset(0 0 0 71.4%)', mouth: 'ellipse(1.05% 1.15% at 78.6% 16.7%)', origin: '78.6% 16.7%', foot: '80% 96%' },
] as const;

function Choir({ time, cell, motion }: { time: number; cell: number; motion: boolean }) {
  return <div className={styles.choir}>
    {choirCels.map((singer, index) => {
      const sway = motion ? Math.sin(time * 3.2 + index * .85) * 1.35 : 0;
      const breath = motion ? Math.sin(time * 6.4 + index * .45) * .32 : 0;
      const shape = mouthShape[cell] ?? mouthShape[0];
      return <div key={singer.foot} className={styles.choirSinger} style={{
        clipPath: singer.clip, transformOrigin: singer.foot,
        transform: `rotate(${sway}deg) translateY(${breath}%)`,
      }}>
        <Graphic file={cast.choirClosed} className={styles.choirCel} />
        {motion && cell > 0 && <Graphic file={cast.choir} className={styles.choirCel} style={{
          clipPath: singer.mouth, transformOrigin: singer.origin,
          transform: `scale(${shape[0]}, ${shape[1]})`,
        }} />}
      </div>;
    })}
  </div>;
}

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
}

function Graphic({ file, className, style }: { file: string; className: string; style?: CSSProperties }) {
  // Native images keep the preloaded WebP URL identical to the layer URL.
  /* eslint-disable-next-line @next/next/no-img-element */
  return <img src={art + file} alt="" draggable={false} className={className} style={style} />;
}

function MouthLayers({ base, mouth, cell, className }: { base: string; mouth: Mouth; cell: number; className: string }) {
  const shape = mouthShape[cell] ?? mouthShape[0];
  return <>
    {mouth.closedMask && (cell !== 5) && <Graphic file={mouth.alternate}
      className={className} style={{ clipPath: mouth.closedMask }} />}
    {cell > 0 && (cell !== 5 || !mouth.closedMask) && <Graphic
      file={mouth.closedMask ? base : mouth.alternate} className={className} style={{
        clipPath: mouth.openMask,
        transform: `scale(${shape[0]}, ${shape[1]})`,
        transformOrigin: mouth.origin,
      }} />}
  </>;
}

export function AccusingFingerExperience() {
  const audio = useRef<HTMLAudioElement>(null);
  const started = useRef(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(lyricData.duration);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(.78);
  const [error, setError] = useState(false);
  const [motion, setMotion] = useState(true);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setMotion(!preference.matches);
    update();
    preference.addEventListener('change', update);
    for (const file of media) {
      const preload = new window.Image();
      preload.src = art + file;
    }
    const player = audio.current;
    if (player) {
      player.volume = .78;
      void player.play().catch(() => {});
    }
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!playing) return;
    let frame: number;
    const sync = () => {
      if (audio.current) setTime(audio.current.currentTime);
      frame = requestAnimationFrame(sync);
    };
    frame = requestAnimationFrame(sync);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  function play() {
    void audio.current?.play().catch(() => setError(true));
  }

  const lineIndex = lyricData.lines.findIndex((cue) => time >= cue.start && time < cue.end);
  const line = lyricData.lines[lineIndex];
  const chargedWords = charges[lineIndex] ?? [];
  const activeWord = line?.words.findIndex((word) => time >= word.start && time < word.end) ?? -1;
  let cut = edit.length - 1;
  while (cut > 0 && edit[cut][0] > time) cut -= 1;
  const [at, plate, blocking, action] = edit[cut];
  const elapsed = time - at;
  // Holds belong to the shot, independently of whether a caption is visible.
  const actingLine = lyricData.lines.findIndex((cue) => cue.start === at);
  const previous = edit[cut - 1]?.[1];
  const direct = blocking === 'direct';
  const plunge = blocking === 'plunge';
  const wipe = motion && !direct && !plunge && previous !== 'lens' && previous && previous !== plate && elapsed < .28 ? ease(elapsed / .28) : 1;
  const firstShove = at < 24;
  const contact = firstShove && action === 'shove' ? lyricData.lines[5].words[3].start - at
    : at >= 102 && action === 'shove' ? lyricData.lines[24].words[3].start - at : 1.5;
  const showHand = action === 'summon' || action === 'shove' || action === 'sentence';
  const push = action === 'shove' && elapsed >= contact;
  const launch = push && motion ? ease((elapsed - contact) / .86) : 0;
  const travel = motion ? ramp(elapsed, contact - .6, contact) ** 1.7 : 1;
  const chased = blocking === 'chase' && motion && action === 'shove';
  const brace = chased ? Math.sin(Math.PI * ramp(elapsed, contact - .65, contact)) : 0;
  const accusation = action === 'tear' ? 2.67 : action === 'alarm' ? 1.1 : action === 'flood' ? .63 : .26;
  const stressedCue = line?.words.find((word, index) =>
    chargedWords.includes(index) && time >= word.start && time < word.start + .42,
  );
  const stress = motion && stressedCue ? Math.sin(Math.PI * ramp(time, stressedCue.start, stressedCue.start + .42)) : 0;
  const accent = motion ? Math.max(stress, Math.sin(Math.PI * ramp(elapsed, accusation, accusation + .44))) : 0;
  const pointing = blocking === 'press' || blocking === 'chase' || blocking === 'trial';
  const recoil = action === 'shove' || blocking === 'glass' ? 0 : Math.max(stress, pointing ? accent : 0);
  const flagBurn = motion ? ease((time - lyricData.lines[16].words[7].start) / .81) : .35;
  const depart = push && motion ? ease((elapsed - contact) / .85) : 0;
  const conjure = motion ? ease((elapsed - .18) / 1.05) : 1;
  const reveal = action === 'reveal' && motion ? ease(elapsed / .85) : 1;
  const barrage = barrageAt(actingLine, time, motion);
  const frontie = barrage ? cast.thrower : blocking === 'glass' ? cast.verdict : action === 'summon' || blocking === 'cast' ? cast.spell
    : blocking === 'face' || blocking === 'press' ? cast.lunge : cast.point;
  const hiddenHuman = blocking === 'face' || blocking === 'solo';
  const blackout = motion ? ramp(time, 118.85, duration - .12) * .99 : 0;
  const opener = motion && started.current ? 1 - ramp(time, 0, .32) : 0;
  const greenCue = lyricData.lines[8].words[8];
  const green = action === 'rerun' && time >= greenCue.start && (time < greenCue.end || (actingLine === 9 && elapsed > 1.6 && elapsed < 1.86));
  const red = action === 'alarm' || (action === 'rerun' && !green);
  const paper = action === 'flood' || action === 'tear' || action === 'squash';
  const vocalFrame = Math.floor(time * vocalCues.sampleRateHz);
  const voice = line ? vocal[vocalFrame] ?? 0 : 0;
  const cell = motion && line ? Number(visemes.frames[Math.floor(time * visemes.fps)] ?? 0) : 0;
  const mouth = mouthCels[frontie];
  const escape = action === 'escape' && motion ? ramp(time, at, edit[cut + 1][0]) : .55;
  const stride = motion ? Math.floor(elapsed / .135) % 2 : 0;
  const drop = motion ? ramp(time, collapse.drop, collapse.shaft - .015) ** 2 : .58;
  const opening = motion ? ease(ramp(time, collapse.crack, collapse.drop)) : 1;
  const slip = motion ? ramp(time, collapse.crack, collapse.drop) : 1;
  const hang = Math.sin(slip * Math.PI * .83);
  const seam = [[31, 72], [44, 58], [59, 52], [79, 45], [96, 62], [104, 100], [52, 104]];
  const aperture = seam.map(([x, y]) => `${66 + (x - 66) * opening}% ${64 + (y - 64) * opening}%`).join(',');
  const bearing = ease(ramp(elapsed, .28, 1.5));
  const descent = motion ? ramp(elapsed, 0, 2.85) : .6;
  const runnerStyle = {
    left: `${8 + escape * 49}%`,
    transform: `translateY(${motion ? -Math.abs(Math.sin(elapsed / .135 * Math.PI)) * 6 : 0}%) rotate(${stride ? 2 : -1}deg)`,
  };
  const spillAt = lyricData.lines[11].words[2].start;
  const tapeAt = lyricData.lines[17].words[2].start;
  const buried = (actingLine === 11 && time >= spillAt) || actingLine === 12;
  const tangled = actingLine === 17 && time >= tapeAt;
  const swallow = buried ? (motion ? ease((time - spillAt) / .48) : 1) : 0;
  const tug = tangled && motion ? Math.sin((time - tapeAt) * 13) * (1 - ramp(time, tapeAt + .75, tapeAt + 1.7)) : 0;
  let developer: string = cast.sitting;
  if (blocking === 'glass') developer = cast.back;
  else if (action === 'escape') developer = stride ? cast.stride : cast.flight;
  else if (time >= collapse.return) developer = cast.defeated;
  else if (buried) developer = cast.buried;
  else if (tangled) developer = cast.taped;
  else if (barrage?.contact) developer = cast.hit;
  else if (barrage || (actingLine >= 11 && actingLine <= 13)) developer = cast.caught;
  else if (actingLine >= 2 && actingLine <= 4) developer = cast.smug;
  else if (blocking === 'chase') developer = cast.recoil;
  else if ((actingLine >= 14 && actingLine <= 22) || actingLine === 9) developer = cast.hide;
  else if (actingLine >= 23) developer = cast.defeated;
  const shock = barrage?.jolt ?? 0;
  const drive = barrage?.drive ?? 0;
  const developerClass = [
    styles.developer,
    action === 'escape' ? styles.runner : '',
    buried ? styles.buried : '',
    tangled ? styles.tangled : '',
  ].filter(Boolean).join(' ');

  return (
    <main className={styles.experience}
      onPointerDown={(event) => {
        if (!started.current && !(event.target as HTMLElement).closest('button,input,label')) play();
      }}>
      <audio ref={audio} src={audioUrl} preload="auto" loop
        onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
        onSeeked={(event) => setTime(event.currentTarget.currentTime)}
        onPause={(event) => { setTime(event.currentTarget.currentTime); setPlaying(false); }}
        onPlay={() => { started.current = true; setPlaying(true); setError(false); }}
        onError={() => setError(true)} />

      <div className={styles.picture} data-blocking={blocking} data-plate={plate} data-cut={cut} data-mouth={cell} data-barrage={Boolean(barrage)} data-volley={Boolean(barrage?.rapid)} data-hit={Boolean(barrage?.contact)} aria-hidden="true">
        {direct ? (
          <div className={styles.directPlate} style={{
            transform: `translate(-50%, -50%) scale(${motion && plate === 'lens' ? 1 + .025 * ease(elapsed / .13) : 1})`,
          }}>
            <Graphic file={plates[plate]} className={styles.directCel} />
            <MouthLayers base={plates[plate]} mouth={directMouth} cell={cell} className={styles.directCel} />
          </div>
        ) : <Graphic file={plates[plate]} className={styles.plate} />}
        {action === 'trapdoor' && opening < 1 && <Graphic file={plates.diff}
          className={`${styles.plate} ${styles.previous}`}
          style={{ clipPath: `polygon(evenodd, 0 0,100% 0,100% 100%,0 100%,0 0,${aperture},${aperture.split(',')[0]},0 0)`,
            opacity: 1 - ramp(opening, .84, 1) }} />}
        {wipe < 1 && previous && <Graphic file={plates[previous]} className={`${styles.plate} ${styles.previous}`}
          style={{ clipPath: `polygon(${wipe * 115 - 15}% 0,100% 0,100% 100%,${wipe * 115}% 100%)` }} />}

        {action === 'trace' && <div className={styles.ribbon} style={{
          clipPath: `inset(0 ${100 * (1 - (motion ? ease(elapsed / 1.6) : 1))}% 0 0)`,
        }} />}
        {(action === 'rerun' || action === 'alarm') && <div className={styles.signal} data-green={green} style={{
          opacity: green ? 1 : red && motion ? .38 + .47 * Math.abs(Math.sin(elapsed * 5)) : .73,
        }} />}
        {action === 'flag' && <Graphic file={cast.curtain} className={styles.flag} style={{
          transform: `translate(${-35 * flagBurn}%, ${-104 * flagBurn}%) rotate(${-17 * flagBurn}deg)`,
        }} />}
        {paper && <div className={styles.paperStorm}>{Array.from({ length: 10 }, (_, index) => {
          const phase = motion ? (elapsed * (.27 + index * .014) + index * .18) % 1 : (index + 1) / 12;
          const crush = action === 'squash' && motion ? ease((elapsed - .3) / .8) : 0;
          const split = action === 'tear' && motion ? ease((elapsed - 1.95) / .55) * (index < 5 ? -1 : 1) : 0;
          return <Graphic key={index} file={cast.diff} className={styles.sheet} style={{
            left: `${22 + (phase * 68 + index * 6) % 67 + split * 18}%`,
            top: `${12 + (index * 19) % 55 + phase * 19 + crush * 15}%`,
            transform: `rotate(${(phase - .5) * 90 + index * 21}deg) scaleY(${1 - crush * .88})`,
            opacity: Math.sin(phase * Math.PI) * .85,
          }} />;
        })}</div>}

        {stress > 0 && !showHand && !direct && <div className={styles.accusationLight}
          style={{ opacity: stress * .52 }} />}
        {blocking === 'trial' && <Choir time={time} cell={cell} motion={motion} />}
        {(action === 'reveal' || blocking === 'glass') && <div className={styles.spotlight}
          style={{ opacity: reveal * (blocking === 'glass' ? .23 : .47) }} />}

        {!hiddenHuman && !direct && !plunge && <Graphic file={developer}
          className={developerClass} style={action === 'escape' ? runnerStyle : {
            transform: `translate(${launch * 165 - brace * 3 + recoil * 5 + shock * 8 + drive + tug * 3 - (action === 'sentence' ? 8 * bearing : 0)}%, ${-Math.sin(launch * Math.PI) * 28 + brace * 2 + recoil * 3 - shock * 2.8 + (buried ? 3 * swallow : 0) + (action === 'sentence' ? 6 * bearing : 0)}%) rotate(${launch * 32 - brace * 3 + recoil * 4 + shock * 9 + tug * 5 - (action === 'sentence' ? 5 * bearing : 0)}deg)`,
            opacity: 1 - ramp(launch, .85, 1),
          }} />}
        {blocking === 'glass' && <Graphic file={cast.reflection} className={styles.reflection} style={{
          opacity: motion ? .18 + .6 * ease((time - lyricData.lines[27].words[4].start) / .58) : .78,
        }} />}
        {actingLine === 11 && time >= spillAt - .3 && time < spillAt + .65 && (
          <div className={styles.paperAvalanche}>
            {Array.from({ length: 7 }, (_, index) => {
              const slide = motion ? clamp((time - spillAt + .34 - index * .035) / .59) : .6;
              return <Graphic key={index} file={cast.diff} className={styles.sheet} style={{
                left: `${44 + index * 6 + slide * 8}%`,
                top: `${-27 + (index % 3) * 8 + slide ** 1.6 * 112}%`,
                transform: `rotate(${-35 + index * 29 + slide * 95}deg) scale(${1.45 + slide * .45})`,
                opacity: 1 - ramp(slide, .8, 1),
              }} />;
            })}
          </div>
        )}
        {showHand && <Graphic file={cast.finger} className={`${styles.hand} ${action === 'sentence' ? styles.sentencingHand : ''}`} style={{
          left: action === 'sentence' ? `${-62 + 79 * bearing}%`
            : action === 'summon' ? `${-51 + 72 * conjure}%` : `${-49 + 68.5 * travel + 30 * depart}%`,
          opacity: action === 'sentence' ? bearing : action === 'summon' ? conjure : 1 - ramp(depart, .72, 1),
          top: action === 'sentence' ? `${46 - 12 * bearing}%` : action === 'summon' ? `${49 - conjure * 21}%` : undefined,
          transform: `rotate(${action === 'sentence' ? -2 : action === 'summon' ? -13 * conjure : -depart * 7}deg)`,
        }} />}
        {blocking !== 'reverse' && !direct && !plunge && <div className={styles.frontie} style={{
          transform: motion ? `translateX(${barrage ? -barrage.windup * 2.9 : pointing ? accent * 3 : 0}%) rotate(${action === 'summon' ? -2 + conjure * 3 : barrage ? -barrage.windup * (barrage.rapid ? 3 : 5) + shock * (barrage.rapid ? 4 : 2) : accent * 2.4 - voice * .65}deg)` : undefined,
        }}>
          <Graphic file={frontie} className={styles.sprite} />
          {mouth && <MouthLayers base={frontie} mouth={mouth} cell={cell} className={styles.mouthPlate} />}
        </div>}
        {action === 'trapdoor' && <Graphic file={cast.ledge} className={styles.ledgeFrontie} style={{
          transform: motion ? `rotate(${ease(drop) * 2.6}deg)` : undefined,
        }} />}
        {plunge && (
          <div className={action === 'trapdoor' ? styles.rimDrop : styles.shaftDrop}>
            <Graphic file={cast.falling} className={styles.fallingDeveloper} style={{
              left: action === 'trapdoor' ? `${64 + slip * 2.5 + drop * 3.8}%` : `${53 + Math.sin(descent * Math.PI * 1.2) * 7}%`,
              top: action === 'trapdoor' ? `${66 - hang * 9 + drop * 33}%` : `${29 + descent * 56}%`,
              transform: action === 'trapdoor'
                ? `translate(-50%, -64%) rotate(${-11 + slip * 8 + drop * 48}deg) scale(${1 - drop * .68})`
                : `translate(-50%, -50%) rotate(${-13 + descent * 390}deg) scale(${1.12 * (1 - descent) ** 2 + .075})`,
              opacity: action === 'trapdoor' ? 1 - ramp(drop, .75, 1) : 1 - ramp(descent, .81, .97),
            }} />
            {Array.from({ length: 8 }, (_, index) => {
              const spill = motion ? ramp(elapsed, index * .07, 1.2 + index * .12) : .6;
              const depth = spill ** 1.6;
              return <Graphic key={index} file={cast.diff} className={styles.fallingScrap} style={{
                left: `${(action === 'trapdoor' ? 68 : 54) + (index - 3.5) * (1 + spill * 3)}%`,
                top: `${(action === 'trapdoor' ? 60 : 30) - Math.sin(Math.PI * spill) * 9 + depth * 32}%`,
                transform: `translate(-50%, -50%) rotate(${index * 44 + spill * 219}deg) scale(${1 - .78 * spill})`,
                opacity: Math.sin(Math.PI * spill) * .85,
              }} />;
            })}
          </div>
        )}
        {barrage?.sheets.map((sheet) => (
          <Graphic key={sheet.key} file={cast.diff} className={styles.thrownCommit} style={{
            left: `calc((1 - ${sheet.progress}) * var(--throw-x) + ${sheet.progress} * var(--hit-x) + ${sheet.dx}cqw + var(--developer-width) * ${drive * sheet.progress / 100})`,
            top: `calc((1 - ${sheet.progress}) * var(--throw-y) + ${sheet.progress} * var(--hit-y) + ${sheet.dy}cqh)`,
            transform: `translate(-50%, -50%) rotate(${sheet.angle}deg) scale(${sheet.squash * sheet.size}, ${sheet.size})`,
            opacity: sheet.opacity,
          }} />
        ))}
        {showHand && action !== 'sentence' && <div className={styles.inkStrike} style={{
          opacity: motion ? action === 'summon' ? Math.sin(conjure * Math.PI) * .65
            : Math.max(0, 1 - Math.abs(elapsed - contact) / .12) * .8 : 0,
        }} />}
        <div className={styles.blackout} style={{ opacity: Math.max(blackout, opener) }} />
      </div>

      {line && <div className={styles.subtitles} data-charge={chargedWords.includes(activeWord)}>
        <p lang="en">{line.words.map((cue, index) => <span key={index}
          data-charge={chargedWords.includes(index)} data-sung={index === activeWord}>{cue.text}{index < line.words.length - 1 ? ' ' : ''}</span>)}</p>
        <p lang="es">{line.translation}</p>
      </div>}

      <div className={styles.apron}>
        <div className={styles.console}>
          <Graphic file={cast.console} className={styles.consoleArt} />
          <div className={styles.transport} role="group" aria-label="Controles de reproducción">
            <button type="button" onClick={() => audio.current?.paused ? play() : audio.current?.pause()}
              aria-label={playing ? 'Pausar' : 'Reproducir'}>{playing ? 'Ⅱ' : '▶'}</button>
            <output aria-hidden="true">{clock(time)}</output>
            <input type="range" min={0} max={duration} step={.01} value={Math.min(time, duration)} aria-label="Posición"
              aria-valuetext={clock(time)} onChange={(event) => {
                const next = event.target.valueAsNumber;
                if (audio.current) audio.current.currentTime = next;
                setTime(next);
              }} />
            <span className={styles.duration}>{clock(duration)}</span>
            <label><span aria-hidden="true">♫</span>
              <input type="range" min={0} max={1} step={.01} value={volume} aria-label="Volumen" onChange={(event) => {
                const next = clamp(event.target.valueAsNumber);
                if (audio.current) audio.current.volume = next;
                setVolume(next);
              }} />
            </label>
          </div>
        </div>
      </div>
      {error && <div className={styles.error} role="status">Pulsa reproducir para iniciar el audio.</div>}
    </main>
  );
}
