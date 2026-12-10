/**
 * Shared helpers of the top result card parts.
 *
 * @module domains/search/components/search-top-result/parts-helpers
 */
import { buildSearchPath } from '@search/utils/search-url'
import type { QuickSearchRow } from '@utils/search-rows'
import type { TopResultItem, TopResultWork } from './types'

/**
 * Context-strip items of linked works.
 *
 * @param base - Route prefix of the works (`/anime`)
 * @example
 * mapWorks([{ malId: 1, title: 'Bebop', imageUrl }], '/anime')
 * // [{ title: 'Bebop', imageUrl, href: '/anime/1' }]
 */
export const mapWorks = (
  list: readonly TopResultWork[],
  base: string
): TopResultItem[] =>
  list.map(({ malId, title, imageUrl }) => ({
    title,
    imageUrl,
    href: `${base}/${malId}`,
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
