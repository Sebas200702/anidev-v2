/**
 * Props of the continue card.
 *
 * @module shared/components/continue-card/types
 */

/** Props of {@link ContinueCard}. */
export interface ContinueCardProps {
  /** Which catalog it resumes; picks the plate shown while the art loads. */
  kind: 'anime' | 'manga'
  /** Where the card resumes (episode or chapter). */
  href: string
  title: string
  /** English title variant for the user's title language preference. */
  titleEnglish?: string | null
  /** Japanese title variant for the user's title language preference. */
  titleJapanese?: string | null
  /** Episode thumbnail, page image or cover; empty until a script fills it. */
  imageUrl?: string
  /** `Ep 4` or `Ch 12`. */
  label: string
  /** `12 min left` or `p 7 / 20`. */
  detail?: string
  /** Done share, 0 to 100. */
  percent: number
  /** `<img sizes>` of the slot. */
  sizes?: string
}
