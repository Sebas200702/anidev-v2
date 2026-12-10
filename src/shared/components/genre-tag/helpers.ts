/**
 * Pure helpers of the genre tag.
 *
 * @module shared/components/genre-tag/helpers
 */
import { IconTag, type TablerIcon } from '@tabler/icons-react'
import { slugify } from '@utils/string'
import { GENRE_ICONS } from './constants'

/**
 * Glyph for a genre or theme tag.
 *
 * @param name - MAL genre or theme name
 * @returns Its icon from {@link GENRE_ICONS}, or a tag
 */
export const getGenreIcon = (name: string): TablerIcon =>
  GENRE_ICONS[name] ?? IconTag

/**
 * Composed search path of a genre.
 *
 * @param name - MAL genre or theme name
 * @param scope - Catalog to search, `anime` by default
 * @returns `/search/{scope}/genre-{slug}`
 */
export const getGenreHref = (name: string, scope = 'anime'): string =>
  `/search/${scope}/genre-${slugify(name)}`
