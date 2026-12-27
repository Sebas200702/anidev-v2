/**
 * The birthday a character page prints.
 *
 * @module domains/people/components/character-details/birthday
 * @remarks
 * A full date beats a day without a year, which beats a year alone. The
 * columns never replace a biography line that says more, and the two are never
 * merged.
 */
import type { CharacterProfile } from '@people/types'
import type { AboutFact } from '@people/utils/about-facts'
import { formatPartialDate } from '@people/utils/partial-date'
import { isKnownValue } from '@people/utils/profile-facts'

const FULL = 4
const YEARLESS = 3
/** Stored shapes by how much they say. */
const RANKS: [RegExp, number][] = [
  [/^\d{4}-\d{2}-\d{2}$/, FULL],
  [/^--/, YEARLESS],
  [/^\d{4}-/, 2],
  [/^\d{4}$/, 1],
]

const rankOf = (value: string): number =>
  RANKS.find(([shape]) => shape.test(value.trim()))?.[1] ?? 0

/** Whether the biography line says more than a column of this rank. */
const saysMore = (line: string, rank: number): boolean => {
  if (rank === FULL) return false
  const hasYear = /\b\d{4}\b/.test(line)
  return rank === YEARLESS ? hasYear : !/^\d{4}$/.test(line)
}

/** @returns The most informative birthday, or `''` when none is known */
export const pickBirthday = (
  { birthday, dateOfBirth }: CharacterProfile,
  aboutFacts: AboutFact[]
): string => {
  const [best] = [birthday, dateOfBirth]
    .flatMap((value) => {
      const printed = formatPartialDate(value)
      return printed ? [{ printed, rank: rankOf(value ?? '') }] : []
    })
    .sort((a, b) => b.rank - a.rank)
  const line = aboutFacts
    .find(({ label }) => label === 'Birthday')
    ?.value.trim()
  if (line && isKnownValue(line) && (!best || saysMore(line, best.rank))) {
    return line
  }
  return best?.printed ?? ''
}
