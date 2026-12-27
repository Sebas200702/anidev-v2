/**
 * Types of the magazine page payload.
 *
 * @module domains/producer/services/producer-magazine/types
 */
import type { MangaCard } from '@manga/types'
import type { MagazineMediaItem } from '@media/mappers/magazine-gallery'
import type { EntityFacts } from '@people/utils/entity-facts'
import type { EntityLink } from '@people/utils/external-links'
import type { StatusSegment } from '@producer/mappers/producer-page'
import type { GenreCountRow } from '@producer/repositories/producer-magazine-stats'

/** Everything the magazine page renders, loaded in one cached call. */
export interface MagazinePage {
  malId: number
  /** Magazine name (never the namesake anime company). */
  name: string
  slug: string
  /** Japanese name; `null` when unknown or the id is shared. */
  nativeName: string | null
  /**
   * The id is shared with an anime company: `established` and the logo
   * describe that company, so they are left out.
   */
  publisher: string | null
  demographic: string | null
  /** Aliases; empty when the id is shared. */
  facts: EntityFacts
  /** Official site and id links; empty when the id is shared. */
  links: EntityLink[]
  /** `/media/magazine/:id/logo`, `null` without a stored logo. */
  logoUrl: string | null
  /** Stored logos of the gallery, in priority order. */
  media: MagazineMediaItem[]
  /** Founding date, only when the id is not shared; `null` otherwise. */
  established: string | null
  /** `/media/studio/:id/logo`, only when the id is not shared. */
  /** Visible series serialized in the magazine. */
  series: number
  /** Series per publication state, in display order. */
  segments: StatusSegment[]
  topGenres: GenreCountRow[]
  /** Most popular series (by members). */
  popular: MangaCard[]
  /** Artwork of the anime adapting its top series, else a series banner. */
  backdropUrl?: string
}

/** One page of the magazine's series. */
export interface MagazineSeriesPage {
  list: MangaCard[]
  total: number
  page: number
  pageCount: number
}
