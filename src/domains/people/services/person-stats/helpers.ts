/**
 * Pure aggregation helpers of the person page.
 *
 * @module domains/people/services/person-stats/helpers
 */
import type {
  PersonDecadeRow,
  PersonLanguageRow,
  PersonPositionRow,
  PersonStats,
} from '@people/types'

/**
 * Merges rows of the same decade and drops rows without a usable decade or
 * count, oldest decade first.
 *
 * @param rows - Raw per-decade counts
 * @returns One entry per decade with at least one anime
 *
 * @example
 * ```ts
 * normalizeDecades([{ decade: 2010, count: 3 }, { decade: 2010, count: 2 }])
 * // [{ decade: 2010, count: 5 }]
 * ```
 */
export const normalizeDecades = (rows: PersonDecadeRow[]) => {
  const totals = new Map<number, number>()
  for (const { decade, count } of rows) {
    if (!Number.isFinite(decade) || count <= 0) continue
    totals.set(decade, (totals.get(decade) ?? 0) + count)
  }
  return [...totals]
    .toSorted(([a], [b]) => a - b)
    .map(([decade, count]) => ({ decade, count }))
}

/**
 * Builds {@link PersonStats} from the repository aggregates.
 *
 * @param parts - Raw aggregates of one person
 * @returns Stats with decades merged and blank alternative names removed
 */
export const buildPersonStats = (parts: {
  voicedAnime: number
  decades: PersonDecadeRow[]
  positions: PersonPositionRow[]
  languages: PersonLanguageRow[]
  alternativeNames: string[]
}): PersonStats => ({
  voicedAnime: parts.voicedAnime,
  animeByDecade: normalizeDecades(parts.decades),
  positions: parts.positions,
  languages: parts.languages,
  alternativeNames: parts.alternativeNames
    .map((name) => name.trim())
    .filter(Boolean),
})
