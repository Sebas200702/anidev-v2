/**
 * Constants of the episode page blocks mapper.
 *
 * @module domains/anime/mappers/episode-page-blocks/constants
 */

/** `20 Oct 2023`, in UTC so the server and the date column agree. */
export const AIRED_DATE_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
