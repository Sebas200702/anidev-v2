/**
 * Turns the notable work names of a person into catalog cards. A wrong work is
 * worse than none: only their own credits are searched.
 *
 * @module domains/people/utils/notable-works/util
 */
import { workImageUrl } from '@people/mappers/media'
import { bestRank, shownRoles } from './roles'
import { titleFinder } from './titles'
import type { CreditTitleRow, NotableWork, NotableWorks } from './types'

const members = (row: CreditTitleRow): number => row.members ?? 0

/** The match with the main role, then the most popular; `null` on a tie. */
const pick = (found: CreditTitleRow[]): CreditTitleRow | null => {
  const compare = (a: CreditTitleRow, b: CreditTitleRow) =>
    bestRank(a.positions) - bestRank(b.positions) || members(b) - members(a)
  const [first, second] = [...found].sort(compare)
  if (!first || (second && compare(first, second) === 0)) return null
  return first
}

/** `light_novel` reads `Light novel`; `TV` stays. */
const typeLabel = (type: string | null): string | null =>
  type && type[0].toUpperCase() + type.slice(1).replaceAll('_', ' ')

const toWork = (row: CreditTitleRow): NotableWork => ({
  medium: row.medium,
  malId: row.malId,
  title: row.title,
  titleEnglish: row.titleEnglish,
  titleJapanese: row.titleJapanese,
  year: row.year,
  score: row.score,
  type: typeLabel(row.type),
  positions: shownRoles(row.positions),
  imageUrl: workImageUrl(row.medium, row.malId),
})

/** The credited work a name means, or `null`. */
export const workFinder = (rows: CreditTitleRow[]) => {
  const find = titleFinder(rows)
  return (name: string): CreditTitleRow | null => pick(find(name))
}

export const matchNotableWorks = (
  values: string[],
  rows: CreditTitleRow[]
): NotableWorks => {
  const find = workFinder(rows)
  const matched = new Set<CreditTitleRow>()
  const others: string[] = []
  for (const value of values) {
    const row = find(value)
    if (row) matched.add(row)
    else others.push(value)
  }
  const cards = [...matched].sort((a, b) => members(b) - members(a)).map(toWork)
  return { cards, others }
}
