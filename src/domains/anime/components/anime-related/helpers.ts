/**
 * Pure helpers for the related-titles grid.
 *
 * @module domains/anime/components/anime-related/helpers
 */

/** Up to this many titles share one row of equal columns. */
const FILL_ROW_MAX = 4

/**
 * Grid columns (from `sm` up) for the related titles.
 *
 * @param count - Titles shown
 * @param isFull - Whether this is the full tab (denser auto-fill tracks)
 * @returns 4 equal columns up to 4 titles, so a full summary spans the
 *   row; auto-filled columns beyond that
 */
export const getRelatedGridColumns = (
  count: number,
  isFull: boolean
): string => {
  if (count <= FILL_ROW_MAX) return 'sm:grid-cols-4'
  return isFull
    ? 'sm:grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]'
    : 'sm:grid-cols-[repeat(auto-fill,minmax(13rem,1fr))]'
}
