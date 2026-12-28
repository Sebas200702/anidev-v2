/**
 * Pure helpers of the artist page: tab parsing, URLs and availability.
 *
 * @module domains/music/utils/artist-page-tab/util
 * @remarks
 * Overview lives at `/artist/:id/:slug`; every other tab at
 * `/artist/:id/:slug/:tab`, paged with `?page=`.
 */
import { slugify } from '@utils/string'
import {
  ARTIST_FALLBACK_SLUG,
  ARTIST_MAX_PAGE,
  ARTIST_TAB_LABELS,
  ARTIST_TABS,
  DEFAULT_ARTIST_TAB,
} from './constants'
import type {
  ArtistTab,
  ArtistTabCounts,
  ArtistTabLink,
  ArtistTabTarget,
} from './types'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/**
 * Validates a raw route segment as a tab id.
 *
 * @param raw - The `:tab` route param
 * @returns The tab, or `undefined` for unknown or missing segments
 */
export const parseArtistTab = (
  raw: string | undefined
): ArtistTab | undefined => ARTIST_TABS.find((tab) => tab === raw)

/**
 * Parses the `?page=` query value.
 *
 * @param raw - Raw query value (`null` when absent)
 * @returns The page from 1; `1` when absent, `undefined` when it is not a
 * canonical positive integer or exceeds {@link ARTIST_MAX_PAGE}
 */
export const parseArtistPage = (raw: string | null): number | undefined => {
  if (raw === null) return 1
  if (!/^[1-9]\d{0,5}$/.test(raw)) return undefined
  const page = Number(raw)
  return page <= ARTIST_MAX_PAGE ? page : undefined
}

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

/**
 * Tabs that have content, in nav order. Overview is always available.
 *
 * @param counts - Items per list; a tab with none is left out
 */
export const getAvailableArtistTabs = (
  counts: ArtistTabCounts,
  locale?: Locale
): ArtistTabLink[] =>
  ARTIST_TABS.flatMap((id): ArtistTabLink[] => {
    const label = translator(locale)(ARTIST_TAB_LABELS[id])
    if (id === DEFAULT_ARTIST_TAB) return [{ id, label }]
    return counts[id] > 0 ? [{ id, label, count: counts[id] }] : []
  })

/** Number of pages of `total` items. */
export const getPageCount = (total: number, pageSize: number): number =>
  Math.ceil(total / pageSize)
