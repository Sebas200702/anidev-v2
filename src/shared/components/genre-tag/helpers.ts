/**
 * Pure helpers of the genre tag.
 *
 * @module shared/components/genre-tag/helpers
 */
import { slugify } from '@utils/string'

/**
 * Composed search path of a genre.
 *
 * @param name - MAL genre or theme name
 * @param scope - Catalog to search, `anime` by default
 * @returns `/search/{scope}/genre-{slug}`
 */
export const getGenreHref = (name: string, scope = 'anime'): string =>
  `/search/${scope}/genre-${slugify(name)}`
