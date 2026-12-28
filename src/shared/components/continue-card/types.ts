/**
 * Props of the continue card.
 *
 * @module shared/components/continue-card/types
 */

/** Props of {@link ContinueCard}. */
export interface ContinueCardProps {
  /** Which catalog it resumes; picks the plate and the crop of the art. */
  kind: 'anime' | 'manga'
  /** `row` only in a list of chapters alone; `tile` by default. */
  layout?: 'tile' | 'row'
  /** Where the card resumes (episode or chapter). */
  href: string
  title: string
  /** English title variant for the user's title language preference. */
  titleEnglish?: string | null
  /** Japanese title variant for the user's title language preference. */
  titleJapanese?: string | null
  /** Episode thumbnail, page image or cover; empty until a script fills it. */
  imageUrl?: string
  /** `Episode 4` or `Chapter 12`. */
  label: string
  /** `12 min left` or `Page 7 of 20`. */
  detail?: string
  /** Length of an episode (`24 min`), shown over its art. */
  duration?: string
  /** Done share, 0 to 100. */
  percent: number
  /** `<img sizes>` of the slot. */
  sizes?: string
}
