/**
 * Shared helpers of the top result card parts.
 *
 * @module domains/search/components/search-top-result/parts-helpers
 */
import { buildSearchPath } from '@search/utils/search-url'
import type {
  PreviewOf,
  QuickSearchPreview,
} from '@shared/components/quick-search/preview-types'
import type { QuickSearchRow } from '@shared/components/quick-search/types'
import type { TopResultItem, TopResultParts } from './types'

type Work = { malId: number; title: string; imageUrl: string }

export const works = (list: readonly Work[], base: string): TopResultItem[] =>
  list.map(({ malId, title, imageUrl }) => ({
    title,
    imageUrl,
    href: `${base}/${malId}`,
  }))

export const searchHref = (type: 'staff' | 'music' | 'characters', q: string) =>
  buildSearchPath({ type, q, genre: [], status: [], format: [], page: 1 })

export const scoreMetric = (row: QuickSearchRow) =>
  row.score ? { value: row.score, note: row.note, isScore: true } : undefined

export const count = (value: number, label: string) => ({
  value: value.toLocaleString('en-US'),
  label,
})

/** Record id of a row (`magazines-11` → 11). */
export const rowRecordId = (row: QuickSearchRow): number =>
  Number(row.id.slice(row.id.lastIndexOf('-') + 1))

export type PartsOf = {
  [Type in QuickSearchPreview['type']]: (
    row: QuickSearchRow,
    preview: PreviewOf<Type> | undefined,
    card: Record<string, unknown>
  ) => TopResultParts
}

/** Parts per catalog; every preview field is optional (best effort). */
