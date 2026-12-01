'use client';

import { useEffect, useRef, useState } from 'react';
import styles from './GreenLightFunkExperience.module.css';

function formatTime(seconds: number) {
  const whole = Math.floor(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function GreenLightFunkExperience() {
  const video = useRef<HTMLVideoElement>(null);
  const hasPlayed = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [showStandby, setShowStandby] = useState(true);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [message, setMessage] = useState('');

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
      await player.play();
      setMessage('');
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        setMessage('No se pudo reproducir el vídeo.');
      }
    }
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
            src="/assets/green-light-funk/green-light-funk.mp4?v=final-chorus-dance-v3"
            poster="/assets/green-light-funk/poster.webp"
            preload="auto"
            autoPlay
            playsInline
            disablePictureInPicture
            loop
            onPlay={() => { hasPlayed.current = true; setPlaying(true); }}
            onPlaying={() => { setShowStandby(false); setMessage(''); }}
            onPause={() => setPlaying(false)}
            onTimeUpdate={({ currentTarget }) => setTime(currentTarget.currentTime)}
            onLoadedMetadata={({ currentTarget }) => setDuration(currentTarget.duration)}
            onVolumeChange={({ currentTarget }) => setMuted(currentTarget.muted)}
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
              <span aria-hidden="true">▶</span>
            </button>
          )}
        </div>

        <div className={styles.controls} role="group" aria-label="Controles del videoclip">
          <span className={styles.channel} aria-hidden="true"><i data-live={playing} /> HI-FI</span>
          <button type="button" onClick={() => void togglePlayback()} aria-label={playing ? 'Pausar' : 'Reproducir'}>
            <span aria-hidden="true">{playing ? 'Ⅱ' : '▶'}</span>
          </button>
          <input
            type="range" min="0" max={duration || 1} step="0.05" value={time}
            aria-label="Posición de reproducción" aria-valuetext={formatTime(time)}
            disabled={!duration}
            style={{ backgroundSize: `${duration ? time / duration * 100 : 0}% 100%` }}
            onChange={(event) => {
              if (!video.current) return;
              const next = Number(event.currentTarget.value);
              setShowStandby(false);
              video.current.currentTime = next;
              setTime(next);
            }}
          />
          <span className={styles.time} aria-hidden="true">{formatTime(time)} / {formatTime(duration)}</span>
          <button type="button" aria-label={muted ? 'Activar sonido' : 'Silenciar'}
            aria-pressed={muted} onClick={() => { if (video.current) video.current.muted = !video.current.muted; }}>
            <span aria-hidden="true">{muted ? '♩×' : '♫'}</span>
          </button>
        </div>
        {message && <p className={styles.message} role="status">{message}</p>}
      </div>
    </main>
  );
}
