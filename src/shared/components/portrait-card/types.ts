/**
 * Prop types of the shared person card.
 *
 * @module shared/components/portrait-card/types
 */

export interface PortraitCardProps {
  name: string
  href?: string
  /** Accessible name of the link when the card text is not enough. */
  label?: string
  imageUrl?: string | null
  /** First line under the name (`Main`, `Artist`, the voice language). */
  meta?: string | null
  /** Second line (`Jujutsu Kaisen +8`, `95 songs`). */
  detail?: string | null
}
