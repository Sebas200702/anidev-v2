/**
 * Relevance ordering of the All tab.
 *
 * @module shared/components/quick-search/rows/ranking
 * @remarks
 * Every catalog ranks its own hits, but the All tab used to stack sections in
 * a fixed order, so an exact artist or studio match sat below two loose anime
 * hits. Sections (and the rows inside them) are re-ordered by how well their
 * title reads against the query; ties keep the catalog order, so a query that
 * matches everything equally still reads anime → manga → music…
 */
import type { QuickSearchGroup, QuickSearchRow } from '../types'

/** Lower-case, accent-free, punctuation collapsed to single spaces. */
const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

const scoreText = (query: string, value: string | undefined) => {
  if (!value) return 0
  const text = normalize(value)
  if (!text) return 0
  if (text === query) return 4
  if (text.startsWith(query)) return 3
  if (` ${text}`.includes(` ${query}`)) return 2
  return text.replaceAll(' ', '').includes(query.replaceAll(' ', '')) ? 1 : 0
}

/** 4 exact · 3 prefix · 2 a word starts with it · 1 contains · 0 none. */
export const getMatchScore = (query: string, row: QuickSearchRow) => {
  const needle = normalize(query)
  if (!needle) return 0
  return Math.max(scoreText(needle, row.title), scoreText(needle, row.subtitle))
}

/** Stable sort by descending score (`Array#sort` is stable since ES2019). */
const byScore = <T>(items: T[], score: (item: T) => number) =>
  items
    .map((item) => ({ item, value: score(item) }))
    .sort((a, b) => b.value - a.value)
    .map(({ item }) => item)

/** Best-matching section first, best-matching row first inside each. */
export const rankGroups = (
  query: string,
  groups: QuickSearchGroup[]
): QuickSearchGroup[] =>
  byScore(
    groups.map((group) => ({
      ...group,
      rows: byScore(group.rows, (row) => getMatchScore(query, row)),
    })),
    ({ rows: [first] }) => (first ? getMatchScore(query, first) : 0)
  )
