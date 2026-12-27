/**
 * Rows of staff and artists, which draw initials without a picture.
 *
 * @module domains/search/utils/person-row/util
 */

/** @returns The name of a staff or artist row, else `undefined` */
export const getPersonName = ({
  type,
  title,
}: {
  type: string
  title: string
}): string | undefined =>
  type === 'staff' || type === 'artists' ? title : undefined
