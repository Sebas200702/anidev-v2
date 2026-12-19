/**
 * Language tag comparison for the manga reader.
 *
 * @module domains/player/utils/manga-language/util
 */

const baseOf = (tag: string): string =>
  (tag.split('-')[0] ?? tag).trim().toLowerCase()

/**
 * Whether two language tags share their primary subtag.
 *
 * @example
 * sameBaseLanguage('es-419', 'es') // true
 * sameBaseLanguage('pt-BR', 'PT') // true
 * sameBaseLanguage('es-419', 'en') // false
 */
export const sameBaseLanguage = (a: string, b: string): boolean =>
  baseOf(a) === baseOf(b)
