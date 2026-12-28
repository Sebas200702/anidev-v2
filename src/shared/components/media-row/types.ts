/**
 * Prop types of the media row.
 *
 * @module shared/components/media-row/types
 */
export interface MediaRowProps {
  title: string
  /** English and Japanese titles for the title language preference. */
  titleEnglish?: string | null
  titleJapanese?: string | null
  href: string
  imageUrl?: string | null
  /** Accent badge over the title (`Main`, `Japanese`). */
  badge?: string | null
  /** Mono line under the title (`Manga`, `Main · Nana`). */
  meta?: string
  /** Draws the manga spine on the thumbnail. */
  spine?: boolean
}
