/**
 * Types of the genre tag.
 *
 * @module shared/components/genre-tag/types
 */

export interface GenreTagProps {
  /** MAL genre or theme name; also picks the glyph. */
  name: string
  /** Destination; defaults to the composed anime genre search. */
  href?: string
}
