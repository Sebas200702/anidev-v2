/**
 * Types of the detail-page cast section.
 *
 * @module domains/anime/components/anime-cast/types
 */

/** One dub language in the cast language picker. */
export interface CastLanguage {
  /** Slug from `toCastLanguageId`, e.g. `portuguese-br`. */
  id: string
  /** Name as the source spells it, e.g. `Portuguese (BR)`. */
  label: string
  /** Characters voiced in this language. */
  count: number
}
