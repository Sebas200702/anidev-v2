/**
 * Shared helpers of the top result card parts.
 *
 * @module domains/search/components/search-top-result/parts-helpers
 */
import { buildSearchPath } from '@search/utils/search-url'
import { buildCatalogHref, type CatalogSection } from '@utils/entity-route'
import type { QuickSearchRow } from '@search/utils/search-rows'
import type { PreviewSong } from '@search/utils/preview-facts'
import type { TopResultItem, TopResultWork } from './types'

/**
 * Context-strip items of linked works.
 *
 * @param section - Catalog the works belong to; links use the canonical slug URL
 * @example
 * mapWorks([{ malId: 1, title: 'Bebop', imageUrl }], 'anime')
 * // [{ title: 'Bebop', imageUrl, href: '/anime/1/bebop' }]
 */
export const mapWorks = (
  list: readonly TopResultWork[],
  section: CatalogSection
): TopResultItem[] =>
  list.map(({ malId, title, imageUrl }) => ({
    title,
    imageUrl,
    href: buildCatalogHref(section, malId, title),
  }))

/**
 * Context-strip items of songs, labelled `title · anime` and linked to the
 * song page (slug from the plain title).
 */
export const mapSongs = (list: readonly PreviewSong[]): TopResultItem[] =>
  list.map(({ id, title, coverUrl, animeTitle }) => ({
    title: animeTitle ? `${title} · ${animeTitle}` : title,
    imageUrl: coverUrl,
    href: buildCatalogHref('music', id, title),
  }))

/**
 * Search page of `q` in another catalog, unfiltered.
 *
 * @example
 * buildSearchHref('staff', 'Mayumi Tanaka') // '/search/staff/q-mayumi-tanaka'
 */
export const buildSearchHref = (
  type: 'staff' | 'music' | 'characters',
  q: string
) => buildSearchPath({ type, q, genre: [], status: [], format: [], page: 1 })

/**
 * The row's score as the headline number (star + rank note).
 *
 * @returns `undefined` when the row has no score
 */
export const getScoreMetric = (row: QuickSearchRow) =>
  row.score ? { value: row.score, note: row.note, isScore: true } : undefined

/**
 * A count as the headline number.
 *
 * @example
 * buildCountMetric(1204, 'Songs') // { value: '1,204', label: 'Songs' }
 */
export const buildCountMetric = (value: number, label: string) => ({
  value: value.toLocaleString('en-US'),
  label,
})

/** Record id of a row (`magazines-11` → 11). */
export const getRowRecordId = (row: QuickSearchRow): number =>
  Number(row.id.slice(row.id.lastIndexOf('-') + 1))
