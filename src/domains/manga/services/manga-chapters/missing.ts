/**
 * Chapters that exist but have no source in the language being listed.
 *
 * @module domains/manga/services/manga-chapters/missing
 * @remarks
 * The metadata catalog says which chapters a work has; a language only says
 * which ones can be read in it. The difference is listed too (by number,
 * `n12`), so a reader is told a chapter has no source instead of jumping over
 * it. Without a catalog, the whole numbers between two listed chapters are the
 * only evidence.
 */
import type { MangaCatalogChapterRow } from '@manga/repositories/manga-catalog'
import type {
  MangaCatalogItem,
  MangaChapterItem,
} from '@manga/types/manga-chapters-service-types'
import { toCatalogItems } from './catalog'

/** A longer jump is a misnumbered upload, not missing chapters. */
const MAX_INFERRED_GAP = 20

const inferGaps = (numbers: readonly number[]): MangaCatalogChapterRow[] => {
  const whole = [...new Set(numbers.map(Math.floor))].sort((a, b) => a - b)
  return whole.flatMap((number, at) => {
    const gap = (whole[at + 1] ?? number) - number - 1
    return gap > 0 && gap <= MAX_INFERRED_GAP
      ? Array.from({ length: gap }, (_, step) => ({
          number: String(number + step + 1),
          title: null,
          volume: null,
          publishedAt: null,
          titleNative: null,
          publishedOfficial: false,
        }))
      : []
  })
}

/**
 * @param items - Chapters readable in the listed language
 * @param catalog - Chapters of the work, oldest first
 * @param last - Last chapter of a finished work, when certain
 * @returns The chapters `items` lacks, newest first; a chapter uploaded in
 * parts (`12.1`, `12.2`) is not missing
 */
export const findMissing = (
  malId: number,
  items: readonly MangaChapterItem[],
  catalog: readonly MangaCatalogChapterRow[],
  last?: number
): MangaCatalogItem[] => {
  if (items.length === 0) return []
  const numbers = items.map(({ number }) => number)
  const owned = new Set([...numbers, ...numbers.map(Math.floor)])
  const known = catalog.length > 0 ? catalog : inferGaps(numbers)
  return toCatalogItems(malId, known).filter(
    ({ number }) => !owned.has(number) && (last === undefined || number <= last)
  )
}
