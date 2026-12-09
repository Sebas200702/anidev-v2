/**
 * Slug helper shared by URL builders (search facets, genre links).
 *
 * @module shared/utils/string/slugify-util
 */

/**
 * Lowercases and collapses everything that is not a letter, digit or dot
 * into single hyphens. Unicode letters survive, so `進撃の巨人` stays intact.
 *
 * @example
 * ```ts
 * slugify('Slice of Life') // 'slice-of-life'
 * ```
 */
export const slugify = (text: string): string =>
  text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.]+/gu, '-')
    .replace(/^-+|-+$/g, '')
