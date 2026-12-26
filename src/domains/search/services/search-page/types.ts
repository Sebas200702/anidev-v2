/**
 * Types of the search page loader.
 *
 * @module domains/search/services/search-page/types
 */
import type { CatalogRequestType } from '@search/mappers/catalog-request'
import type { CatalogSearchAllGroup, TrendingSearch } from '@search/schemas'
import type { SearchPreview } from '@search/schemas/search-preview-schema'
import type { ImageSearchResult } from '@search/schemas/image-search-schema'
import type {
  AnimeSearchCard,
  CatalogSearchResult,
} from '@search/services/catalog-search'
import type { ResolvedFacets } from '@search/services/search-facets'

/** First result of a page with its preview extras (none when unavailable). */
export interface FeaturedResult {
  type: CatalogRequestType
  /** The enriched card, as the API serves it. */
  card: unknown
  preview?: SearchPreview
}

/** One catalog page, ready to render. */
export type CatalogPageView =
  | { ok: false }
  | {
      ok: true
      result: CatalogSearchResult
      labels: ResolvedFacets
      isStale: boolean
      featured?: FeaturedResult
      /** Present on an image search page (S27); `result: null` = expired. */
      image?: { result: ImageSearchResult | null; malIds: number[] }
    }

/** The grouped `all` page. */
export interface AllPageView {
  groups: CatalogSearchAllGroup[]
  isStale: boolean
  featured?: FeaturedResult
}

/** Visible records of one catalog (landing tiles). */
export interface CatalogCount {
  type: CatalogRequestType
  total: number | null
  /** Images of its first results, for the tile. */
  art: string[]
}

/** A recent search of the signed-in user. */
export interface RecentSearch {
  scope: string
  query: string
}

/** The `/search` landing. */
export interface LandingView {
  trending: (TrendingSearch & { imageUrl?: string })[]
  recents: RecentSearch[]
  counts: CatalogCount[]
  /** The most common anime genres with their title counts. */
  genres: { name: string; count: number; imageUrl?: string }[]
  topAnime: AnimeSearchCard[]
}
