/**
 * Types of the studio page payload.
 *
 * @module domains/producer/services/producer-studio/types
 */
import type { AnimeCard, AnimeMediaItem } from '@anime/types'
import type { EntityFacts } from '@people/utils/entity-facts'
import type { EntityLink } from '@people/utils/external-links'
import type { YearCount } from '@producer/mappers/producer-page'
import type {
  GenreCountRow,
  StudioSummaryRow,
} from '@producer/repositories/producer-studio-stats'

/** Everything the studio page renders, loaded in one cached call. */
export interface StudioPage {
  malId: number
  /** Anime company name (never the namesake magazine). */
  name: string
  slug: string
  /** Other names of the company (`KyoAni`). */
  aliases: string[]
  /** Founding date as MAL stores it; `null` when unknown. */
  established: string | null
  about: string | null
  /** `/media/studio/:id/logo`, `null` without a logo. */
  logoUrl: string | null
  /** Stored logos of the gallery, in priority order. */
  media: AnimeMediaItem[]
  country: string | null
  nameNative: string | null
  headquarters: string | null
  /** Founders, parent company and owners, per fact kind. */
  facts: EntityFacts
  /** Official website first, then the stored links. */
  links: EntityLink[]
  summary: StudioSummaryRow
  perYear: YearCount[]
  topGenres: GenreCountRow[]
  /** Most popular anime credited as a studio. */
  popular: AnimeCard[]
  /** Artwork of the most popular of them; absent when none has any. */
  backdropUrl?: string
}

/** One page of the studio's anime. */
export interface StudioAnimePage {
  list: AnimeCard[]
  total: number
  page: number
  pageCount: number
}
