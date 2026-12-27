/**
 * Exact title matching: main titles as written, then any name without
 * punctuation.
 *
 * @module domains/people/utils/notable-works/titles
 */
import type { CreditTitleRow } from './types'

/** Lower case, no Latin accents, punctuation as single spaces. */
export const normaliseTitle = (title: string): string =>
  title
    .normalize('NFD')
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1')
    .normalize('NFC')
    .toLowerCase()
    .replaceAll('×', 'x')
    .replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .trim()

const asWritten = (title: string): string => title.toLowerCase().trim()

const primary = (row: CreditTitleRow) => [
  row.title,
  row.titleEnglish,
  row.titleJapanese,
]

const everyName = (row: CreditTitleRow) => [
  ...primary(row),
  ...(row.synonyms ?? []),
]

const index = (
  rows: CreditTitleRow[],
  namesOf: (row: CreditTitleRow) => (string | null)[],
  key: (title: string) => string
) => {
  const found = new Map<string, Set<CreditTitleRow>>()
  for (const row of rows)
    for (const name of namesOf(row))
      if (name && key(name))
        found.set(key(name), (found.get(key(name)) ?? new Set()).add(row))
  return (value: string) => [...(found.get(key(value)) ?? [])]
}

/**
 * The works a name may mean. A main title written the same way wins, since
 * punctuation can tell two seasons apart; a synonym never does.
 */
export const titleFinder = (rows: CreditTitleRow[]) => {
  const exact = index(rows, primary, asWritten)
  const loose = index(rows, everyName, normaliseTitle)
  return (value: string): CreditTitleRow[] => {
    const found = exact(value)
    return found.length > 0 ? found : loose(value)
  }
}
