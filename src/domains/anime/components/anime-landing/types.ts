/**
 * Props of the anime landing sections.
 *
 * @module domains/anime/components/anime-landing/types
 */
import type {
  AnimeCard,
  LandingFormat,
  LandingGenre,
  LandingStudio,
  RecentEpisode,
  SeasonFeature,
} from '@anime/types'
import type { UpcomingSlot } from '@anime/utils/airing-next'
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

export interface RecentEpisodesProps {
  /** A day of past and coming episodes, newest first. */
  episodes: RecentEpisode[]
  /** Moment of the render, epoch ms. */
  now: number
}

export interface AiringNextProps {
  /** Slots of the 36 hours after `now`, soonest first. */
  slots: UpcomingSlot[]
  /** Moment of the render, epoch ms. */
  now: number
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
