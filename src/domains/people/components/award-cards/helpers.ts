/**
 * Layout classes of the award cards: two rows, the rest behind "Read more".
 *
 * @module domains/people/components/award-cards/helpers
 */
import type { AwardGroup } from '@people/utils/awards'

/** One or two cards sit in a row at their own width. */
export const isCompact = (cards: number): boolean => cards <= 2

/** Four cards read as two by two, never three and one. */
export const getGridClass = (cards: number): string => {
  if (isCompact(cards)) return 'flex flex-wrap'
  return cards === 4
    ? 'grid @lg:grid-cols-2'
    : 'grid @lg:grid-cols-2 @3xl:grid-cols-3'
}

/** Hides what follows the second row of each column count, while closed. */
export const CARD_CLAMP = [
  'group-not-has-checked/awards:@max-lg:nth-[n+3]:hidden',
  'group-not-has-checked/awards:@lg:@max-3xl:nth-[n+5]:hidden',
  'group-not-has-checked/awards:@3xl:nth-[n+7]:hidden',
].join(' ')

/** Win lines a closed section shows under one category. */
export const WIN_LIMIT = 3

/** Categories a closed section shows of one awarding body. */
export const CATEGORY_LIMIT = 1

const overflows = ({ wins, categories }: AwardGroup): boolean =>
  categories.length > CATEGORY_LIMIT ||
  [wins, ...categories.map((category) => category.wins)].some(
    (list) => list.length > WIN_LIMIT
  )

/** The toggle shows only at the widths where something is hidden. */
export const getToggleClass = (groups: AwardGroup[]): string | null => {
  const cards = groups.length
  if (groups.some(overflows)) return ''
  if (isCompact(cards)) return null
  if (cards <= 4) return '@lg:hidden'
  return cards <= 6 ? '@3xl:hidden' : ''
}
