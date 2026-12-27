/**
 * Identity of the picture behind a stored URL.
 *
 * @module domains/media/utils/picture-key/util
 */

/**
 * The sizes, formats and `?s=` variants of one MyAnimeList file are one
 * picture (`…/9/310307l.webp`, `…/9/310307.jpg?s=…`); any other URL is its
 * own.
 *
 * @param src - Stored URL
 */
export const toPictureKey = (src: string): string =>
  src.includes('myanimelist.net')
    ? src.replace(/[lt]?\.(?:jpe?g|webp|png)(?:\?.*)?$/i, '')
    : src
