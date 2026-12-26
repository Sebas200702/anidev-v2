/**
 * Props of the music landing sections.
 *
 * @module domains/music/components/music-landing/types
 */
import type { AnimeThemeSet, MusicCard, ThemeYear } from '@music/types'
import type { ArtistSearchCard } from '@search/types'

export interface MusicLandingHeroProps {
  song: MusicCard | null
  total: number
  searchHref: string
}

export interface VersusProps {
  openings: MusicCard[]
  endings: MusicCard[]
  viewAllHref: string
}

export interface SeasonThemesProps {
  songs: MusicCard[]
  /** `Fall 2026`. */
  label: string
  viewAllHref: string
}

export interface LandingArtistsProps {
  artists: ArtistSearchCard[]
  allHref: string
}

export interface ByAnimeProps {
  sets: AnimeThemeSet[]
}

export interface ByYearProps {
  years: (ThemeYear & { href: string })[]
}
