/**
 * Layout classes of the award cards: two rows, the rest behind "Read more".
 *
 * @module domains/people/components/award-cards/helpers
 */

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
  'group-not-has-checked:@max-lg:nth-[n+3]:hidden',
  'group-not-has-checked:@lg:@max-3xl:nth-[n+5]:hidden',
  'group-not-has-checked:@3xl:nth-[n+7]:hidden',
].join(' ')

/** The toggle shows only at the widths where cards are hidden. */
export const getToggleClass = (cards: number): string | null => {
  if (isCompact(cards)) return null
  if (cards <= 4) return '@lg:hidden'
  return cards <= 6 ? '@3xl:hidden' : ''
}
