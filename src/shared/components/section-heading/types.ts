/**
 * Props of the shared section heading.
 *
 * @module shared/components/section-heading/types
 */
import type { PixelEmblemName } from '@components/pixel-emblem'
import type { SectionViewAllVariant } from '@components/section-view-all/types'

/** Props of {@link SectionHeading}. */
export interface SectionHeadingProps {
  /** Id of the `<h2>`, referenced by the section's `aria-labelledby`. */
  headingId: string
  title: string
  /** Japanese word of the section: under the emblem, or under the title. */
  kanji?: string
  /** Emblem; by default the one of the Japanese word. */
  emblem?: PixelEmblemName
  /** Emblem below 768px, where the phone board draws another one. */
  emblemPhone?: PixelEmblemName
  /** Short note beside the title (an era, `2013–2019`). */
  note?: string
  /** Plain tally beside the title (`64 episodes`). */
  count?: string
  /** Result total set inside the title (search "All" groups). */
  tally?: string
  /**
   * Header of the boards that drop the top padding: `flush` (contact, FAQ),
   * `lobby` (AniParty, 22px, notes hidden on phones), `showcase` (22px) and
   * `specimen` (design system, 20px), `player` (episode player: sentence
   * case tally, unruled link).
   */
  variant?: 'flush' | 'lobby' | 'showcase' | 'specimen' | 'player'
  /** `lg` for the home and player sections (26px from 1100px). */
  size?: 'md' | 'lg'
  /** Destination with the complete content; renders the "View all" link. */
  viewAllHref?: string
  /** Link text; defaults to `View all`. */
  viewAllLabel?: string
  /** Look of the "View all" link; `text` also puts it before the arrows. */
  viewAllVariant?: SectionViewAllVariant
}
