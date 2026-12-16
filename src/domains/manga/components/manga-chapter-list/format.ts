/**
 * Release date label shared by the server rows and the hydration script.
 *
 * @module domains/manga/components/manga-chapter-list/format
 */

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

/**
 * `2018-12-03` → `Dec 3, 2018`, identical on server and client (UTC, fixed
 * locale) so a hydrated row never differs from the server one.
 *
 * @param isoDay - `YYYY-MM-DD`
 * @returns The label, or `undefined` for an unparsable value
 */
export const formatChapterDate = (isoDay: string): string | undefined => {
  const date = new Date(`${isoDay}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? undefined : DATE_FORMAT.format(date)
}
