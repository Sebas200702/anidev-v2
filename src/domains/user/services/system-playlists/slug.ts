/**
 * Slug helper for generator keys.
 *
 * @module domains/user/services/system-playlists/slug
 */

/** `Slice of Life` -> `slice-of-life`; stable across runs. */
export const slugify = (value: string): string =>
  value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
