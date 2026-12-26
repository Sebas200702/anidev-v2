/**
 * Props of the anime landing sections.
 *
 * @module domains/anime/components/anime-landing/types
 */
import type {
  AiringSlot,
  AnimeCard,
  LandingFormat,
  LandingGenre,
  LandingStudio,
  SeasonFeature,
} from '@anime/types'
import type { SeasonTab } from '@anime/utils/season-tabs'

export interface AnimeLandingHeroProps {
  season: string
  year: number
  week: number
  totalWeeks: number
  seasonCount: number
  totalCount: number
  feature: SeasonFeature | null
  leaders: AnimeCard[]
  searchHref: string
}

export interface AiringTodayProps {
  /** Today first, then tomorrow. */
  days: { day: number; label: string; slots: AiringSlot[] }[]
}

export interface SeasonShelfProps {
  tabs: SeasonTab[]
  items: AnimeCard[]
  viewAllHref: string
}

export interface TopAnimeProps {
  items: AnimeCard[]
  /** Facts of the first title that a card does not carry. */
  lead: { synopsis: string; genres: string[]; studio: string | null } | null
  viewAllHref: string
}

export interface AnimeGenresProps {
  genres: (LandingGenre & { href: string })[]
  formats: (LandingFormat & { href: string })[]
  allHref: string
}

export interface AnimeStudiosProps {
  studios: LandingStudio[]
  allHref: string
}

export interface AnimeDecadesProps {
  decades: { label: string; href: string; anime: AnimeCard }[]
}
