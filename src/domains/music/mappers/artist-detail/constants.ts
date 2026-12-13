/**
 * Constants of the artist detail mapper.
 *
 * @module domains/music/mappers/artist-detail/constants
 */

/**
 * Facts read from the staff biography, in display order. `aliases` are the
 * lower-cased keys MAL uses for the same fact (`Birthplace` and `Hometown`).
 */
export const ABOUT_INFO_FACTS = [
  { label: 'Birth name', aliases: ['birth name'] },
  { label: 'Nickname', aliases: ['nickname'] },
  { label: 'Hometown', aliases: ['hometown', 'birthplace'] },
  { label: 'Blood type', aliases: ['blood type'] },
  { label: 'Height', aliases: ['height'] },
  { label: 'Hobbies', aliases: ['hobbies', 'hobby'] },
] as const

/**
 * Social networks whose handle the biography lists (`X: @NM_NANAPARTY`).
 * `profileUrl` is joined with the handle without its `@`.
 */
export const ABOUT_LINK_NETWORKS = [
  { label: 'X', aliases: ['x', 'twitter'], profileUrl: 'https://x.com/' },
  {
    label: 'Instagram',
    aliases: ['instagram', 'ig'],
    profileUrl: 'https://www.instagram.com/',
  },
  {
    label: 'YouTube',
    aliases: ['youtube'],
    profileUrl: 'https://www.youtube.com/@',
  },
  {
    label: 'TikTok',
    aliases: ['tiktok'],
    profileUrl: 'https://www.tiktok.com/@',
  },
] as const

/** A biography line that is a `Key: value` fact. */
export const ABOUT_FACT_LINE = /^([^:\n]{1,30}):\s*(\S.*)$/

/** An account name: optional `@`, then letters, digits, dots, underscores. */
export const SOCIAL_HANDLE = /^@?[\w.]{1,40}$/

/** English short month names for {@link formatBirthday}. */
export const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const
