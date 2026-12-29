/**
 * Artist page URLs, apart from its translated tabs so browser code can link.
 *
 * @module domains/music/utils/artist-href/util
 */
import { slugify } from '@utils/string'
import {
  ARTIST_FALLBACK_SLUG,
  DEFAULT_ARTIST_TAB,
} from '@music/utils/artist-page-tab/constants'
import type {
  ArtistTab,
  ArtistTabTarget,
} from '@music/utils/artist-page-tab/types'

/** Canonical slug of an artist name; names without letters get a fallback. */
export const buildArtistSlug = (name: string): string =>
  slugify(name) || ARTIST_FALLBACK_SLUG

/**
 * Canonical URL of an artist tab; overview maps to the bare URL and page 1 to
 * no query.
 *
 * @example
 * ```ts
 * buildArtistTabHref({ id: 4214, slug: 'nana-mizuki', tab: 'songs', page: 2 })
 * // → '/artist/4214/nana-mizuki/songs?page=2'
 * ```
 */
export const buildArtistTabHref = ({
  id,
  slug,
  tab,
  page = 1,
}: ArtistTabTarget & { tab: ArtistTab; page?: number }): string => {
  const base = `/artist/${id}/${encodeURIComponent(slug)}`
  const path = tab === DEFAULT_ARTIST_TAB ? base : `${base}/${tab}`
  return page > 1 ? `${path}?page=${page}` : path
}
