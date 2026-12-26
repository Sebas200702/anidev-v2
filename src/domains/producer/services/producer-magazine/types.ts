/**
 * Types of the magazine page payload.
 *
 * @module domains/producer/services/producer-magazine/types
 */
import type { MangaCard } from '@manga/types'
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
  isAmbiguous: boolean
  /** Founding date, only when the id is not shared; `null` otherwise. */
  established: string | null
  /** `/media/studio/:id/logo`, only when the id is not shared. */
  logoUrl: string | null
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
