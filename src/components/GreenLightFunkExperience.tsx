'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './GreenLightFunkExperience.module.css';

function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function GreenLightFunkExperience() {
  const video = useRef<HTMLVideoElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const gainMeter = useRef<HTMLDivElement>(null);
  const audioContext = useRef<AudioContext | null>(null);
  const analyser = useRef<AnalyserNode | null>(null);
  const outputGain = useRef<GainNode | null>(null);
  const audioSource = useRef<MediaElementAudioSourceNode | null>(null);
  const audioFrame = useRef<number | null>(null);
  const volumeRef = useRef(1);
  const mutedRef = useRef(false);
  const lastBass = useRef(0);
  const beatPulse = useRef(0);
  const beatDirection = useRef(1);
  const lastKickAt = useRef(-1);
  const hasPlayed = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [showStandby, setShowStandby] = useState(true);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const lastAudibleVolume = useRef(1);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [message, setMessage] = useState('');

  function prepareAudioMeter() {
    const player = video.current;
    if (!player || typeof window === 'undefined') return null;
    if (audioContext.current && analyser.current) return audioContext.current;

    if (typeof window.AudioContext === 'undefined') return null;

    try {
      const context = new window.AudioContext();
      const source = context.createMediaElementSource(player);
      const meter = context.createAnalyser();
      const gain = context.createGain();
      meter.fftSize = 512;
      meter.minDecibels = -82;
      meter.maxDecibels = -16;
      // Short FFT smoothing keeps kick transients visible in the controls.
      meter.smoothingTimeConstant = 0.42;
      source.connect(meter);
      meter.connect(gain);
      gain.connect(context.destination);
      gain.gain.value = mutedRef.current ? 0 : volumeRef.current;
      player.muted = false;
      player.volume = 1;
      audioContext.current = context;
      audioSource.current = source;
      analyser.current = meter;
      outputGain.current = gain;
      return context;
    } catch {
      return null;
    }
  }

  function animateAudioMeter() {
    const meter = analyser.current;
    const bars = gainMeter.current?.children;
    if (!meter || !bars?.length || audioFrame.current !== null) return;

    const spectrum = new Uint8Array(meter.frequencyBinCount);
    const renderFrame = () => {
      meter.getByteFrequencyData(spectrum);
      for (let index = 0; index < bars.length; index += 1) {
        const from = Math.floor((index / bars.length) ** 2 * spectrum.length * 0.76);
        const to = Math.max(from + 1, Math.floor(((index + 1) / bars.length) ** 2 * spectrum.length * 0.76));
        let total = 0;
        for (let bin = from; bin < to; bin += 1) total += spectrum[bin];
        const average = total / Math.max(1, to - from);
        const level = Math.min(1, average / 148) * (mutedRef.current ? 0 : volumeRef.current);
        const bar = bars[index] as HTMLElement;
        bar.style.setProperty('--audio-level', `${Math.max(5, Math.round(level * 100))}%`);
        bar.dataset.signal = level > 0.13 ? 'true' : 'false';
        bar.dataset.lit = level > 0.075 ? 'true' : 'false';
      }
      let rawBass = 0;
      for (let bin = 1; bin < 12; bin += 1) rawBass += spectrum[bin] / 255;
      const audibleBass = rawBass / 11 * (mutedRef.current ? 0 : volumeRef.current);
      const rise = audibleBass - lastBass.current;
      const kick = Math.max(0, rise - 0.005) * 32;
      const beat = Math.min(1, Math.max(kick, beatPulse.current * 0.78));
      const bassGlow = Math.min(1, audibleBass * 4.2);
      const audioTime = audioContext.current?.currentTime ?? 0;
      if (rise > 0.025 && audioTime - lastKickAt.current > 0.19) {
        beatDirection.current *= -1;
        lastKickAt.current = audioTime;
      }
      lastBass.current = audibleBass;
      beatPulse.current = beat;
      const impact = Math.max(beat, bassGlow * 0.42);
      controls.current?.style.setProperty('--beat-scale', (1 + beat * 0.3).toFixed(3));
      controls.current?.style.setProperty('--beat-glow', `${Math.round(impact * 54)}px`);
      controls.current?.style.setProperty('--beat-alpha', impact.toFixed(2));
      controls.current?.style.setProperty('--beat-tilt', `${(beat * 6 * beatDirection.current).toFixed(2)}deg`);
      controls.current?.style.setProperty('--bass-glow', bassGlow.toFixed(2));
      audioFrame.current = window.requestAnimationFrame(renderFrame);
    };
    renderFrame();
  }

  function startAudioMeter() {
    const context = prepareAudioMeter();
    if (!context) return;
    if (context.state === 'suspended') {
      void context.resume().then(animateAudioMeter).catch(() => undefined);
    } else {
      animateAudioMeter();
    }
  }

  function stopAudioMeter() {
    if (audioFrame.current !== null) {
      window.cancelAnimationFrame(audioFrame.current);
      audioFrame.current = null;
    }
    controls.current?.style.setProperty('--beat-scale', '1');
    controls.current?.style.setProperty('--beat-glow', '0px');
    controls.current?.style.setProperty('--beat-alpha', '0');
    controls.current?.style.setProperty('--beat-tilt', '0deg');
    lastBass.current = 0;
    beatPulse.current = 0;
    beatDirection.current = 1;
    lastKickAt.current = -1;
    gainMeter.current?.querySelectorAll('i').forEach((bar) => {
      bar.style.setProperty('--audio-level', '5%');
      bar.dataset.signal = 'false';
    });
  }

  useEffect(() => {
    const player = video.current;
    if (!player) return;
    let mounted = true;
    function startAutoplay() {
      if (document.visibilityState !== 'visible') return;
      void player?.play().catch((error: unknown) => {
        if (!mounted || (error instanceof DOMException &&
          (error.name === 'NotAllowedError' || error.name === 'AbortError'))) return;
        setMessage('No se pudo reproducir el vídeo.');
      });
    }
    document.addEventListener('visibilitychange', startAutoplay);
    function stopAutoplayRetries() {
      document.removeEventListener('visibilitychange', startAutoplay);
    }
    player.addEventListener('play', stopAutoplayRetries, { once: true });
    startAutoplay();
    return () => {
      mounted = false;
      stopAutoplayRetries();
      player.removeEventListener('play', stopAutoplayRetries);
      stopAudioMeter();
      audioSource.current?.disconnect();
      outputGain.current?.disconnect();
      void audioContext.current?.close();
    };
  }, []);

  async function togglePlayback() {
    const player = video.current;
    if (!player) return;
    if (!player.paused) {
      player.pause();
      return;
    }
    try {
      startAudioMeter();
      await player.play();
      setMessage('');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setMessage('No se pudo reproducir el vídeo.');
      }
    }
  }

  function toggleMute() {
    const player = video.current;
    if (!player) return;
    if (playing) startAudioMeter();
    if (muted || volume === 0) {
      const restored = volume === 0 ? lastAudibleVolume.current || 0.72 : volume;
      if (outputGain.current && audioContext.current) {
        outputGain.current.gain.setTargetAtTime(restored, audioContext.current.currentTime, 0.025);
        player.volume = 1;
      } else {
        player.volume = restored;
      }
      player.muted = false;
      mutedRef.current = false;
      volumeRef.current = restored;
      setMuted(false);
      setVolume(restored);
    } else {
      lastAudibleVolume.current = volume;
      if (outputGain.current && audioContext.current) {
        outputGain.current.gain.setTargetAtTime(0, audioContext.current.currentTime, 0.025);
      } else {
        player.muted = true;
      }
      mutedRef.current = true;
      setMuted(true);
    }
  }

  function changeVolume(next: number) {
    const player = video.current;
    if (!player) return;
    if (playing) startAudioMeter();
    if (next > 0) {
      lastAudibleVolume.current = next;
      player.muted = false;
      mutedRef.current = false;
    } else {
      player.muted = true;
      mutedRef.current = true;
    }
    if (outputGain.current && audioContext.current) {
      outputGain.current.gain.setTargetAtTime(next, audioContext.current.currentTime, 0.025);
    } else {
      player.volume = next;
    }
    volumeRef.current = next;
    setVolume(next);
    setMuted(next === 0 ? true : false);
  }

  return (
    <main className={styles.stage} onClick={(event) => {
      if (hasPlayed.current || !video.current?.paused ||
        (event.target instanceof Element && event.target.closest('button, input'))) return;
      void togglePlayback();
    }}>
      <div className={styles.deck}>
        <div className={styles.monitor}>
          <video
            ref={video}
            aria-label="Front-Line: Green Light Funk music video"
            className={styles.video}
            src="/assets/green-light-funk/green-light-funk.mp4?v=optimized-master"
            poster="/assets/green-light-funk/poster.webp"
            preload="auto"
            autoPlay
            playsInline
            disablePictureInPicture
            loop
            onPlay={() => { hasPlayed.current = true; setPlaying(true); }}
            onPlaying={() => { setShowStandby(false); setMessage(''); }}
            onPause={() => { setPlaying(false); stopAudioMeter(); }}
            onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
            onLoadedMetadata={({ currentTarget }) => setDuration(currentTarget.duration)}
            onVolumeChange={({ currentTarget }) => {
              if (analyser.current) return;
              setMuted(currentTarget.muted);
              setVolume(currentTarget.volume);
              mutedRef.current = currentTarget.muted;
              volumeRef.current = currentTarget.volume;
              if (!currentTarget.muted && currentTarget.volume > 0) {
                lastAudibleVolume.current = currentTarget.volume;
              }
            }}
            onError={() => setMessage('No se pudo cargar el videoclip.')}
          />
          {showStandby && (
            <video
              className={styles.standby}
              src="/assets/green-light-funk/standby.mp4?v=title-strikes"
              poster="/assets/green-light-funk/poster.webp"
              muted
              autoPlay
              loop
              playsInline
              aria-hidden="true"
              disablePictureInPicture
            />
          )}
          {!playing && (
            <button type="button" className={styles.bigPlay} aria-label={muted ? "Reproducir videoclip" : "Reproducir con sonido"}
              onClick={() => void togglePlayback()}>
              <span className={styles.bigPlayIcon} aria-hidden="true">▶</span>
              <span className={styles.bigPlayCaption}>{muted ? 'PRESS PLAY' : 'SOUND ON · PLAY'}</span>
            </button>
          )}
        </div>

        <div ref={controls} className={styles.controls} role="group" aria-label="Controles del videoclip" data-playing={playing}>
          <div className={styles.deckHeader} aria-hidden="true">
            <span className={styles.brand}>FRONT-LINE <b>FM</b></span>
            <span className={styles.station}>GREEN LIGHT RADIO <i>STEREO</i></span>
            <span className={styles.air}><i data-live={playing} />{playing ? 'ON AIR' : 'STANDBY'}</span>
            <span className={styles.bpm}>128 <small>BPM</small></span>
          </div>

          <div className={styles.transport}>
            <button className={styles.playButton} type="button" onClick={() => void togglePlayback()}
              aria-label={playing ? 'Pausar videoclip' : 'Reproducir videoclip'}>
              {playing ? (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 20 12 5 20.5z" /></svg>
              )}
              <span>{playing ? 'PAUSE' : 'PLAY'}</span>
            </button>
            <div className={styles.timeCard} aria-label={`Tiempo actual ${formatTime(time)}`}>
              <small>NOW</small><span>{formatTime(time)}</span>
            </div>
            <div className={styles.seekConsole}>
              <div className={styles.seekMeta} aria-hidden="true">
                <span>TRACK 01</span><span>GREEN LIGHT FUNK</span>
              </div>
              <input
                className={styles.seek}
                type="range" min="0" max={duration || 1} step="0.05" value={time}
                aria-label="Posición de reproducción" aria-valuetext={formatTime(time)}
                disabled={!duration}
                style={{ backgroundSize: `${duration ? time / duration * 100 : 0}% 100%, 100% 100%` }}
                onChange={(event) => {
                  if (!video.current) return;
                  const next = Number(event.currentTarget.value);
                  setShowStandby(false);
                  video.current.currentTime = next;
                  setTime(next);
                }}
              />
            </div>
            <div className={styles.timeCard} aria-label={`Duración ${formatTime(duration)}`}>
              <small>END</small><span>{formatTime(duration)}</span>
            </div>
          </div>

          <div className={styles.volumeRow}>
            <button className={styles.volumeButton} type="button"
              aria-label={muted || volume === 0 ? 'Activar sonido' : 'Silenciar'}
              aria-pressed={muted || volume === 0} onClick={toggleMute}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 9v6h4l5 4V5L7 9H3z" />
                {muted || volume === 0
                  ? <path className={styles.iconSlash} d="m16 9 5 6m0-6-5 6" />
                  : <path className={styles.iconWave} d="M15 9a4 4 0 0 1 0 6m2-9a7 7 0 0 1 0 12" />}
              </svg>
            </button>
            <span className={styles.volumeLabel}>GAIN</span>
            <input
              className={styles.volumeFader}
              type="range" min="0" max="1" step="0.01" value={volume}
              aria-label="Volumen" aria-valuetext={`${Math.round(volume * 100)} por ciento`}
              disabled={!duration}
              style={{ backgroundSize: `${volume * 100}% 100%, 100% 100%` }}
              onChange={(event) => changeVolume(Number(event.currentTarget.value))}
            />
            <span className={styles.volumeValue}>{muted ? 'MUTE' : `${Math.round(volume * 100)}%`}</span>
            <div ref={gainMeter} className={styles.gainMeter} aria-hidden="true">
              {Array.from({ length: 24 }, (_, index) => (
              <i key={index} data-lit="false" data-signal="false" />
              ))}
            </div>
            <span className={styles.loopBadge} aria-hidden="true"><b>↻</b> LOOP LOCK</span>
          </div>
        </div>
        {message && <p className={styles.message} role="status">{message}</p>}
      </div>
    </main>
  );
}
