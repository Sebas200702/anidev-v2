/**
 * Types of the genre tag.
 *
 * @module shared/components/genre-tag/types
 */

export interface GenreTagProps {
  /** MAL genre or theme name. */
  name: string
  /** Destination; defaults to the composed anime genre search. */
  href?: string
  /** Works under the genre, drawn at the end of the tile. */
  count?: number
}
