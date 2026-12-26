/**
 * Props of the shared section heading.
 *
 * @module shared/components/section-heading/types
 */
import type { PixelEmblemName } from '@components/pixel-emblem'

/** Props of {@link SectionHeading}. */
export interface SectionHeadingProps {
  /** Id of the `<h2>`, referenced by the section's `aria-labelledby`. */
  headingId: string
  title: string
  /** Japanese word of the section: under the emblem, or under the title. */
  kanji?: string
  /** Emblem; by default the one of the Japanese word. */
  emblem?: PixelEmblemName
  /** Short note beside the title (an era, `2013–2019`). */
  note?: string
  /** Plain tally beside the title (`64 episodes`). */
  count?: string
  /** `lg` for the home and player sections (26px from 1100px). */
  size?: 'md' | 'lg'
  /** Destination with the complete content; renders the "View all" link. */
  viewAllHref?: string
  /** Link text; defaults to `View all`. */
  viewAllLabel?: string
}
