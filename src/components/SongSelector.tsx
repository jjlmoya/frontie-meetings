import Image from 'next/image';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { MEETINGS_CONFIG } from '@/config/meetings';
import styles from './SongSelector.module.css';

const titleFontById: Record<string, string> = {
  'accusing-finger': 'var(--font-black-ops)',
  jazz: 'Didot, Bodoni MT, Georgia, serif',
  medieval: 'var(--font-righteous)',
  campfire: 'Georgia, serif',
  wannabe: 'var(--font-audiowide)',
  beach: 'var(--font-bungee)',
  synth: 'var(--font-orbitron)',
  autumn: 'var(--font-dancing)',
  flamenco: 'var(--font-black-ops)',
  reggae: 'var(--font-geist-sans)',
  coco: 'var(--font-creepster)',
  australian: 'var(--font-monoton)',
  funky: 'Palatino Linotype, Palatino, serif',
  groovie: 'var(--font-geist-mono)',
  metal: 'Impact, Haettenschweiler, sans-serif',
  reggaeton: 'Copperplate, Papyrus, fantasy',
  xmas: 'var(--font-dancing)',
  'xmas-2': 'Baskerville, Times New Roman, serif',
};

const coverById: Record<string, string> = {
  'accusing-finger': '/assets/covers-art/the-accusing-finger.webp',
  duel: '/assets/covers-art/duel-banner.webp',
  prisma: '/assets/covers-art/prisma-home-banner.webp',
  jazz: '/assets/jazz/layers/jazz-banner.webp',
  anime: '/assets/covers-art/anime-kamehameha.webp',
  funk: '/assets/covers-art/green-light-funk.webp',
  rollout: '/assets/covers-art/eternal-rollout.webp',
};

export function SongSelector() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="Front-Line home">FRONT-LINE</Link>
      </header>

      <section className={styles.hero}>
        <h1 className={styles.heading}>Choose a song</h1>
        <Image
          className={styles.heroArtwork}
          src="/assets/covers-art/frontie-creepypasta-blink-only.webp"
          alt=""
          fill
          sizes="(max-width: 720px) 100vw, min(100vw, 1380px)"
          priority
          unoptimized
          aria-hidden="true"
        />
      </section>

      <section className={styles.grid} aria-label="Songs">
        {MEETINGS_CONFIG.map((song, index) => (
          <Link
            className={`${styles.card} ${song.id === 'prisma' ? styles.prismaCard : ''} ${song.id === 'rollout' ? styles.rolloutCard : ''} ${song.id === 'wannabe' ? styles.wannabeCard : ''} ${song.id === 'jazz' ? styles.jazzCard : ''} ${song.id === 'winter' ? styles.winterCard : ''} ${song.id === 'anime' ? styles.animeCard : ''} ${song.id === 'funk' ? styles.funkCard : ''} ${song.id === 'duel' ? styles.duelCard : ''}`}
            href={`/?config=${encodeURIComponent(song.id)}`}
            key={song.id}
            style={{
              '--cover-accent': song.style.primaryColor,
              '--title-font': titleFontById[song.id] ?? song.style.fontFamily,
            } as CSSProperties}
            aria-label={`Play ${song.name.trim()}`}
          >
            <div className={styles.art}>
              <Image
                className={styles.coverImage}
                src={coverById[song.id] ?? `/assets/covers-art/${song.id}.webp`}
                alt=""
                fill
                sizes={song.id === 'rollout' ? '(max-width: 1440px) 96vw, 1380px' : '(max-width: 720px) 94vw, (max-width: 1200px) 46vw, 44vw'}
                priority={index < 4}
              />
              {song.id !== 'winter' && (
                <>
                  <span className={styles.artShade} />
                  <span className={styles.songName} lang={song.id === 'anime' ? 'ja' : undefined}>
                    {song.id === 'duel' ? song.name.trim().split(' ').map((word, wordIndex) => (
                      <span key={word} data-side={wordIndex < 3 ? 'light' : 'dark'}>{word}{' '}</span>
                    )) : song.name.trim()}
                  </span>
                </>
              )}
            </div>
          </Link>
        ))}
      </section>

      <footer className={styles.footer} aria-hidden="true">
        <span className={styles.footerTrace} />
        <span className={styles.footerBurn} />
      </footer>
    </main>
  );
}
