/**
 * Prop types of the landing components.
 *
 * @module domains/search/components/welcome/types
 */

export interface WelcomeArtProps {
  src: string
  alt: string
  /** Widest drawn width and the matching height, in pixels. */
  width: number
  height: number
  /** `<img sizes>` for the drawn width. */
  sizes: string
  /** The LCP candidate: eager, high priority. */
  isLead?: boolean
  fit?: string
  class?: string
}
