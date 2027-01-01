/**
 * Checks reading chapters against the length the catalog knows.
 *
 * @module domains/manga/utils/manga-work-length/util
 * @remarks
 * Providers are matched by title, so a one-shot can carry the chapters of the
 * series named after it, and a mislabelled upload can add a chapter 574 to a
 * work of 272. Only finished works are judged: a running one may be ahead of
 * the catalog.
 */

/** What MyAnimeList says about the length of a work. */
export interface MangaWorkLength {
  status: string | null
  type: string | null
  chapters: number | null
}

/** Distance from the previous chapter that makes an upload a stray one. */
const STRAY_GAP = 10
/** More after the gap, or half of the list, are another numbering. */
const MAX_STRAYS = 5
/** Webtoons are listed by season, so their totals fall short. */
const SEASONAL_TYPES = new Set(['manhwa', 'manhua'])

/**
 * Last chapter of a finished work.
 *
 * @param work - Status and total of the work
 * @param catalogLast - Highest chapter of the metadata catalog, if any
 * @returns `undefined` when the length is not certain
 */
export const lastChapterOf = (
  work: MangaWorkLength | undefined,
  catalogLast = 0
): number | undefined =>
  work?.status === 'finished' &&
  work.chapters &&
  !SEASONAL_TYPES.has(work.type ?? '')
    ? Math.max(work.chapters, catalogLast)
    : undefined

const keepNumbers = (numbers: number[], last: number): Set<number> => {
  const sorted = [...new Set(numbers)].sort((a, b) => a - b)
  const beyond = sorted.filter((number) => number > last)
  // Several times the work: the provider matched another one.
  if (beyond.length > last * 3 + STRAY_GAP) return new Set()
  const start = beyond.findIndex(
    (number, i) => number - (beyond[i - 1] ?? last) > STRAY_GAP
  )
  const strays = start === -1 ? [] : beyond.slice(start)
  const isOtherNumbering =
    strays.length > MAX_STRAYS || strays.length * 2 >= sorted.length
  if (isOtherNumbering) return new Set(sorted)
  return new Set(sorted.filter((number) => !strays.includes(number)))
}

/**
 * Drops the rows that cannot belong to the work, judging each provider alone.
 *
 * @param rows - Chapters of one language, one row per provider
 * @param last - Last chapter of the work, from {@linkcode lastChapterOf}
 */
export const keepWorkChapters = <
  Row extends { number: string; provider: string },
>(
  rows: Row[],
  last: number | undefined
): Row[] => {
  if (last === undefined) return rows
  const byProvider = new Map<string, number[]>()
  for (const { provider, number } of rows)
    byProvider.set(provider, [
      ...(byProvider.get(provider) ?? []),
      Number(number),
    ])
  const kept = new Map(
    [...byProvider].map(([id, numbers]) => [id, keepNumbers(numbers, last)])
  )
  return rows.filter(({ provider, number }) =>
    kept.get(provider)?.has(Number(number))
  )
}
