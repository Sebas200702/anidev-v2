/**
 * How much of a work a credit is.
 *
 * @module domains/people/utils/notable-works/roles
 */
import { splitPositions } from '@people/components/credit-row/helpers'

const LEADING = [
  'director',
  'chief director',
  'original creator',
  'story & art',
  'story',
  'art',
  'voice main',
]

/** `0` makes the work theirs; `3` is a passing part. */
const rankOf = (position: string): number => {
  const role = position.toLowerCase()
  if (LEADING.includes(role)) return 0
  if (role === 'voice supporting') return 1
  return role === 'voice background' ? 3 : 2
}

export const bestRank = (positions: string[]): number =>
  Math.min(...splitPositions(positions).map(rankOf))

/** Most roles a card names. */
const SHOWN = 2

/** The leading staff roles; `Voice actor` when they only voiced in it. */
export const shownRoles = (positions: string[]): string[] => {
  const staff = splitPositions(positions).filter(
    (role) => !role.startsWith('Voice ')
  )
  if (staff.length === 0) return ['Voice actor']
  return staff.sort((a, b) => rankOf(a) - rankOf(b)).slice(0, SHOWN)
}
