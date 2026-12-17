/**
 * Scoring of the entries of a franchise against the cues the Vision LLM
 * reported (S23): season / part parsed from catalog titles, chronological
 * order as the sequel-order proxy, type, year and recognised characters.
 *
 * @module domains/search/services/image-search/entry-score
 */

import type { AnimeDB } from '@anime/types'

/**
 * Score lead the best entry needs over the runner-up to be the single
 * answer. A season match is worth 4 and a year match 3, so one agreeing cue
 * plus a type match clears it while two entries that look alike do not.
 */
export const ENTRY_SCORE_MARGIN = 3

const WORD_NUMBER: Record<string, number> = {
  second: 2,
  third: 3,
  fourth: 4,
  fifth: 5,
  sixth: 6,
}
const ROMAN: Record<string, number> = { ii: 2, iii: 3, iv: 4, v: 5 }

const first = (
  titles: (string | null)[],
  match: (t: string) => number | null
) => {
  for (const title of titles) {
    const n = title ? match(title.toLowerCase()) : null
    if (n !== null) return n
  }
  return null
}

/** Season number a catalog title states ("2nd Season", "Season 2", "III"). */
export function parseSeasonNumber(titles: (string | null)[]): number | null {
  return first(titles, (t) => {
    const digit = /(\d+)(?:st|nd|rd|th) season|season (\d+)/.exec(t)
    if (digit) return Number(digit[1] ?? digit[2])
    const word = /\b(second|third|fourth|fifth|sixth) season/.exec(t)
    if (word) return WORD_NUMBER[word[1] as string] ?? null
    const roman = /\s(ii|iii|iv|v)$/.exec(t)
    return roman ? (ROMAN[roman[1] as string] ?? null) : null
  })
}

/** Part / cour number a catalog title or an LLM label states. */
export function parsePartNumber(titles: (string | null)[]): number | null {
  return first(titles, (t) => {
    const m = /part (\d+)|(\d+)(?:st|nd|rd|th) cour|cour (\d+)/.exec(t)
    return m ? Number(m[1] ?? m[2] ?? m[3]) : null
  })
}

/** Cues one entry is scored against. */
export type EntryCues = {
  seasonNumber: number | null
  part: string | null
  entryType: string | null
  year: number | null
  season: string | null
  characters: number
  titleMatched: boolean
  /** Nearest-hash bonus of the entry (S24); absent counts as 0. */
  hashBonus?: number
}

const norm = (v: string | null | undefined) => v?.trim().toLowerCase() ?? null

/** 1-based chronological position of each TV entry (year, then id). */
export function tvOrder(rows: AnimeDB[]): Map<number, number> {
  const tv = rows
    .filter((r) => norm(r.type) === 'tv')
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999) || a.malId - b.malId)
  return new Map(tv.map((r, i) => [r.malId, i + 1]))
}

/** Score of `row` for `cues`; `order` is its {@link tvOrder} position. */
export function scoreEntry(
  row: AnimeDB,
  cues: EntryCues,
  order: number | undefined
): number {
  const titles = [row.title, row.titleEnglish, row.titleJapanese]
  let score = cues.titleMatched ? 1 : 0
  if (cues.seasonNumber !== null) {
    const own = parseSeasonNumber(titles) ?? order ?? null
    if (own !== null) score += own === cues.seasonNumber ? 4 : -3
  }
  const part = parsePartNumber([cues.part])
  if (part !== null && parsePartNumber(titles) === part) score += 2
  const type = norm(cues.entryType)
  if (type && row.type) score += norm(row.type) === type ? 2 : -2
  if (cues.year !== null && row.year) score += row.year === cues.year ? 3 : -1
  const season = norm(cues.season)
  if (season && norm(row.season) === season) score += 1
  return score + Math.min(cues.characters, 2) * 1.5 + (cues.hashBonus ?? 0)
}
