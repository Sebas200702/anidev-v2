/**
 * Payload of the music landing page (`/music`).
 *
 * @module domains/music/types/music-landing
 */
import type { MusicCard } from './music-card-types'

/** A theme of one anime, numbered as its opening or ending. */
export interface AnimeThemeLine {
  /** `OP 1`, `ED 2`. */
  label: string
  song: MusicCard
}

export interface AnimeThemeSet {
  malId: number
  title: string
  imageUrl: string
  /** Every theme of the anime, listed or not. */
  total: number
  themes: AnimeThemeLine[]
}

export interface ThemeYear {
  year: number
  total: number
  /** The year's best-known opening. */
  lead: MusicCard | null
}

/** Everything `/music` shows that is not the artists. */
export interface MusicLanding {
  openings: MusicCard[]
  endings: MusicCard[]
  season: MusicCard[]
  anime: AnimeThemeSet[]
  years: ThemeYear[]
}
