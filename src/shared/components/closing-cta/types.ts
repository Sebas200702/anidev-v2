/**
 * Prop types of the closing CTA shell.
 *
 * @module shared/components/closing-cta/types
 */

export interface ClosingCtaProps {
  /** Id of the heading that names the section. */
  headingId: string
  /** `brand` is the darker blue ground (default), `neutral` the raised one. */
  tone?: 'brand' | 'neutral'
}

export interface CtaHeadingProps {
  id: string
  /** One entry per line. */
  title: readonly string[]
  kicker?: string
  /** Decorative, read before the kicker. */
  kanji?: string
  size?: 'md' | 'lg'
}
