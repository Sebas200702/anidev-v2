/**
 * Two rows of posters, the rest behind "Read more", on the columns of
 * `ENTITY_CARD_GRID`.
 *
 * @module domains/people/components/notable-works/helpers
 */

/** Hides what follows the second row of each column count, while closed. */
export const POSTER_CLAMP = [
  'group-not-has-checked/works:@max-md:nth-[n+5]:hidden',
  'group-not-has-checked/works:@md:@max-2xl:nth-[n+7]:hidden',
  'group-not-has-checked/works:@2xl:nth-[n+11]:hidden',
].join(' ')

/** The toggle shows only at the widths where posters are hidden. */
export const getToggleClass = (posters: number): string | null => {
  if (posters <= 4) return null
  if (posters <= 6) return '@md:hidden'
  return posters <= 10 ? '@2xl:hidden' : ''
}
