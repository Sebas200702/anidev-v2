/**
 * Prop types of the card row.
 *
 * @module shared/components/card-row/types
 */

export interface CardRowProps {
  title: string
  /** English and Japanese titles for the title language preference. */
  titleEnglish?: string | null
  titleJapanese?: string | null
  /** Without one the row is not a link. */
  href?: string
  /** Page the title alone links to, on a row without `href`. */
  titleHref?: string
  /** Mono line under the title. */
  meta?: string | null
  /** Shape of the small art: 40x56 (default), 48x48, 96x54 or a book. */
  thumb?: 'portrait' | 'square' | 'wide' | 'book'
  /** Arrow at the right end: only for a row with nothing else there. */
  arrow?: boolean
  /** Marks the row in use (accent line). */
  current?: boolean
  /** Heading level of the title, where rows sit under a section heading. */
  level?: 2 | 3
}
