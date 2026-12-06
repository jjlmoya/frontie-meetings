'use client';

import { useEffect, useRef, useState } from 'react';
import { DUEL_AUDIO, duelScenes, duelSpanish } from '@/data/duel';
import cues from '@/data/duelCues.json';
import beats from '@/data/duelBeat.json';
import vocalLevels from '@/data/duelVoice.json';
import { duelCoda, duelPlates, duelShots, duelShotWipe, type DuelShot } from '@/data/duelShots';
import { attachDuelPuppet } from './duelPuppet';
import styles from './DuelExperience.module.css';

const asset = '/assets/duel';
const sceneLayouts = [
  [27, 74], [26, 73], [30, 75], [25, 73],
  [25, 72], [30, 77], [25, 75], [27, 73],
];
const acting = [
  { light: [1, 3, 0, 4], dark: [0, 3, 4, 1] }, // Push, block, demand a date.
  { light: [0, 2, 4, 5], dark: [2, 4, 3, 5] }, // He has to absorb each objection.
  { light: [2, 1, 3, 0], dark: [4, 0, 3, 5] },
  { light: [4, 2, 5, 0], dark: [2, 3, 4, 5] },
  { light: [3, 4, 1, 2], dark: [3, 0, 1, 4] },
  { light: [2, 0, 4, 5], dark: [5, 2, 3, 4] },
  { light: [3, 4, 2, 5], dark: [3, 4, 0, 1] },
  { light: [2, 1, 4, 5], dark: [0, 2, 3, 5] }, // The test leads into a truce.
];
const lines = duelScenes.flatMap(scene => scene.lines);
const formatTime = (time: number) => `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`;

export function DuelExperience() {
  const stage = useRef<HTMLDivElement>(null);
  const audio = useRef<HTMLAudioElement>(null);
  const lightCanvas = useRef<HTMLCanvasElement>(null);
  const darkCanvas = useRef<HTMLCanvasElement>(null);
  const oldPlate = useRef<HTMLDivElement>(null);
  const newPlate = useRef<HTMLDivElement>(null);
  const cutLight = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState({ scene: 0, line: -1, word: -1 });
  const [position, setPosition] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [duration, setDuration] = useState(131.4);

  useEffect(() => {
    const player = audio.current;
    const surface = stage.current;
    const outgoing = oldPlate.current;
    const incoming = newPlate.current;
    const rim = cutLight.current;
    if (!player || !surface || !outgoing || !incoming || !rim) return;
    const plates = new Map(duelPlates.map(name => {
      const image = new Image();
      image.src = `${asset}/${name}.webp`;
      return [name, image] as const;
    }));
    const applyShot = (layer: HTMLDivElement, shot: DuelShot, drift: number) => {
      // Retain a decoded plate if a seek gets ahead of a cold image load.
      if (plates.get(shot.plate)?.naturalWidth) layer.style.setProperty('--scene-image', `url(${asset}/${shot.plate}.webp)`);
      layer.style.setProperty('--frame-size', `${shot.zoom + drift * 2.7}%`);
      layer.style.setProperty('--frame-x', `${shot.x + drift * shot.lean}%`);
      layer.style.setProperty('--frame-y', `${shot.y - drift * 3}%`);
    };
    const lightPuppet = lightCanvas.current && attachDuelPuppet(lightCanvas.current, `${asset}/light.webp`, true);
    const darkPuppet = darkCanvas.current && attachDuelPuppet(darkCanvas.current, `${asset}/dark.webp`, false);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let animation = 0;
    let previousFrame = '';
    let previousTick = -1;
    let focus = 0;
    let leftPosition = 27;
    let rightPosition = 74;
    let jaw = 0;
    let lastSinger = 0;
    let previousTime = 0;
    let territory = 50;
    let dance = 0;
    player.volume = 0.8;
    void player.play().catch(() => undefined);

    const draw = () => {
      const t = player.currentTime;
      const i = cues.findLastIndex(cue => cue.start <= t);
      const cue = cues[i];
      const coda = duelCoda.findLastIndex(frame => t >= frame.start);
      const lyricShot = Math.max(0, i);
      const shotIndex = coda < 0 ? lyricShot : duelShots.length + coda;
      const shot = coda < 0 ? duelShots[lyricShot] : duelCoda[coda].shot;
      const shotStart = coda < 0 ? cue?.start ?? 0 : duelCoda[coda].start;
      const shotLife = Math.max(0, t - shotStart);
      const change = shotIndex > 0 && shotLife < shot.sweep && !reduced.matches;
      const prior = coda > 0 ? duelCoda[coda - 1].shot : duelShots[coda === 0 ? lyricShot : Math.max(0, lyricShot - 1)];
      const priorStart = coda > 0 ? duelCoda[coda - 1].start : cues[coda === 0 ? lyricShot : Math.max(0, lyricShot - 1)].start;
      const targetReady = !!plates.get(shot.plate)?.naturalWidth;
      const drift = reduced.matches ? 0 : Math.min(1, shotLife / 3.6);
      const priorDrift = reduced.matches ? 0 : Math.min(1, (t - priorStart) / 3.6);
      if (change || !targetReady) applyShot(outgoing, prior, priorDrift);
      else applyShot(outgoing, shot, drift);
      const part = change ? shotLife / shot.sweep : 1;
      const shotProgress = part * part * (3 - 2 * part);
      if (change && targetReady) {
        const wipe = duelShotWipe(shotProgress, shot.light, shot.slant);
        applyShot(incoming, shot, drift);
        incoming.style.clipPath = wipe.clip;
        incoming.style.visibility = 'visible';
        rim.style.clipPath = wipe.rim;
        rim.style.opacity = String(.42 * Math.sin(Math.PI * part));
        rim.dataset.light = String(shot.light);
      } else {
        incoming.style.visibility = 'hidden';
        rim.style.opacity = '0';
      }
      if (surface.dataset.shot !== String(shotIndex)) {
        surface.dataset.shot = String(shotIndex);
        surface.dataset.plate = shot.plate;
        surface.dataset.coda = String(coda >= 0);
        surface.dataset.ending = String(coda >= 1);
      }
      const scene = Math.max(0, Math.floor(i / 4));
      const lit = scene % 2;
      if (lit !== lastSinger || Math.abs(t - previousTime) > .25) jaw = 0;
      lastSinger = lit;
      previousTime = t;
      const line = cue && t < cue.end + 0.25 ? i : -1;
      const word = line >= 0 ? cue.words.findLastIndex(start => start <= t) : -1;
      const frameKey = `${scene}-${line}-${word}`;
      const tick = Math.floor(t * 15);
      if (frameKey !== previousFrame) {
        setFrame({ scene, line, word });
        previousFrame = frameKey;
      }
      if (tick !== previousTick) {
        setPosition(t);
        previousTick = tick;
      }
      const elapsed = t - cues[scene * 4].start;
      const beatIndex = Math.floor(t * 25);
      const accent = Math.max(...beats.slice(Math.max(0, beatIndex - 2), beatIndex + 1), 0) / 255;
      dance += (accent - dance) * (accent > dance ? .32 : .10);
      const vocalStrike = Math.exp(-Math.max(0, t - (cue?.words[word] ?? t - 2)) * 11);
      const hit = reduced.matches ? 0 : Math.max(accent, vocalStrike * 0.5);
      const level = (vocalLevels[Math.floor((t + 0.035) * 50)] ?? 0) / 255;
      const singing = !player.paused && cue && t >= cue.start && t <= cue.end + .045;
      const jawTarget = singing ? Math.min(1, Math.max(0, (level - .21) / .70)) : 0;
      jaw += (jawTarget - jaw) * (jawTarget > jaw ? .64 : .43);
      if (jawTarget === 0 && jaw < .045) jaw = 0;
      // Each pose turns as the edge replaces the plate at that character.
      const edge = shot.light ? -15 + 130 * shotProgress : 115 - 130 * shotProgress;
      const shotFor = (x: number) => {
        if (shotIndex === 0) return 0;
        return !targetReady || (change && (shot.light ? edge < x : edge > x)) ? shotIndex - 1 : shotIndex;
      };
      const lightShot = shotFor(leftPosition);
      const darkShot = shotFor(rightPosition);
      const poseFor = (index: number, role: 'light' | 'dark') =>
        index >= duelShots.length ? duelCoda[index - duelShots.length][role] : acting[Math.floor(index / 4)][role][index % 4];
      lightPuppet?.draw(coda < 0 && lit ? jaw : 0, poseFor(lightShot, 'light'));
      darkPuppet?.draw(coda < 0 && !lit ? jaw : 0, poseFor(darkShot, 'dark'));
      const blockEnd = cues[scene * 4 + 3].end;
      const progress = Math.max(0, Math.min(1, elapsed / (blockEnd - cues[scene * 4].start)));
      const pressure = (scene === 0 ? 2 + 25 * progress : 11 + 16 * progress) + hit * 2.5;
      const codaWave = coda < 0 || reduced.matches ? 0 : Math.sin((t - duelCoda[0].start) * 2.4) * Math.max(0, 5.2 - (t - duelCoda[0].start) * .32);
      const destination = coda < 0 ? 50 + (lit ? pressure : -pressure) : 50 + codaWave;
      territory += (destination - territory) * (reduced.matches ? 1 : .095);
      surface.style.setProperty('--seam', `${territory}%`);
      surface.style.setProperty('--seam-low', `${territory - 4.3}%`);
      surface.style.setProperty('--seam-high', `${territory + 5.2}%`);
      surface.style.setProperty('--seam-tip', `${territory - 1.8}%`);
      const handoff = reduced.matches ? 0 : Math.exp(-Math.max(0, elapsed) * 4.5);
      surface.style.setProperty('--handoff', String(handoff));
      focus += ((coda < 0 ? lit : .5) - focus) * 0.13;
      const [left, right] = coda < 0 ? sceneLayouts[scene] : coda >= 1 ? [43, 57] : [32, 68];
      const response = reduced.matches || coda >= 0 ? 0 : progress * 3.4 * (lit ? 1 : -1) + shot.lean * .48;
      leftPosition += (left + response - leftPosition) * 0.055;
      rightPosition += (right + response - rightPosition) * 0.055;
      surface.style.setProperty('--focus', String(focus));
      surface.style.setProperty('--light-x', `${leftPosition}%`);
      surface.style.setProperty('--dark-x', `${rightPosition}%`);
      surface.style.setProperty('--strike', String(hit));
      surface.style.setProperty('--dance', String(dance));
      surface.style.setProperty('--prism', `${Math.max(4, Math.min(96, territory + Math.sin(shotLife * .75) * 11))}%`);
      const join = coda < 0 ? 0 : Math.min(.13, (t - duelCoda[0].start) / 5.2);
      surface.style.setProperty('--coda-join', String(join));
      surface.style.setProperty('--coda-wash', `${coda < 0 ? 60 : 81 - 58 * ((t - shotStart) % 2.64) / 2.64}%`);
      const fadeIn = Math.max(0, 1 - Math.min(1, t / .95));
      const fadeOut = Number.isFinite(player.duration) ? Math.max(0, Math.min(1, (t - (player.duration - 2.2)) / 1.2)) : 0;
      const loopFade = Math.max(fadeIn, fadeOut);
      surface.style.setProperty('--loop-fade', String(loopFade));
      animation = requestAnimationFrame(draw);
    };
    animation = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(animation);
      lightPuppet?.dispose();
      darkPuppet?.dispose();
    };
  }, []);

  const toggle = () => {
    const player = audio.current;
    if (!player) return;
    if (player.paused) void player.play().catch(() => undefined);
    else player.pause();
  };
  const scene = duelScenes[frame.scene];

  return (
    <main className={styles.page}>
      <div className={styles.stage} ref={stage} data-scene={frame.scene} data-light={frame.scene % 2 === 1}>
        <div ref={oldPlate} className={styles.backdrop} data-layer="base" aria-hidden="true"><i /><i /></div>
        <div ref={newPlate} className={styles.backdrop} data-layer="incoming" aria-hidden="true"><i /><i /></div>
        <div ref={cutLight} className={styles.cutLight} aria-hidden="true" />
        <div className={styles.refraction} aria-hidden="true" />
        <div className={styles.projector} />
        <div className={styles.territory} aria-hidden="true"><i /><i /><b /></div>
        <div className={styles.actors} aria-hidden="true">
          <div className={`${styles.actor} ${styles.light}`}><i /><div className={styles.performer}><canvas ref={lightCanvas} width={440} height={660} /></div></div>
          <div className={`${styles.actor} ${styles.dark}`}><i /><div className={styles.performer}><canvas ref={darkCanvas} width={440} height={660} /></div></div>
        </div>
        <div className={styles.endingDuo} aria-hidden="true" />
        <div className={styles.vignette} />
        <div className={styles.inscription}>
          <div className={styles.motif} key={scene.motif}>{scene.motif}</div>
          <div className={styles.lyric} lang="en" key={frame.line}>
            {frame.line >= 0 && lines[frame.line].split(' ').map((word, i) => (
              <span key={i} data-lit={i <= frame.word} data-current={i === frame.word}><b>{word}</b></span>
            ))}
          </div>
          <div className={styles.translation} lang="es"><span>{frame.line >= 0 ? duelSpanish[frame.line] : ''}</span></div>
        </div>
        <div className={styles.transport}>
          <button type="button" onClick={toggle} aria-label={playing ? 'Pausar' : 'Reproducir'}>{playing ? 'Ⅱ' : '▶'}</button>
          <span aria-label="Tiempo transcurrido">{formatTime(position)}</span>
          <input type="range" min="0" max={duration} step="0.05" value={position} aria-label="Posición" onChange={event => {
            if (audio.current) audio.current.currentTime = Number(event.currentTarget.value);
            setPosition(Number(event.currentTarget.value));
          }} />
          <span>{formatTime(duration)}</span>
          <input type="range" min="0" max="1" step="0.01" value={volume} aria-label="Volumen" onChange={event => {
            const next = Number(event.currentTarget.value);
            if (audio.current) audio.current.volume = next;
            setVolume(next);
          }} />
        </div>
        <div className={styles.loopFade} aria-hidden="true" />
      </div>
      <audio ref={audio} src={DUEL_AUDIO} loop preload="auto" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onLoadedMetadata={event => setDuration(event.currentTarget.duration)} />
    </main>
  );
}
