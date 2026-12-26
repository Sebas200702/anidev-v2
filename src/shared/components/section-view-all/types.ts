/**
 * Props of the section "View all" link.
 *
 * @module shared/components/section-view-all/types
 */

/**
 * `arrow` (home, tabs), `chevron` (search landing) or `text`, the icon-less
 * link of the anime, manga and music landings.
 */
export type SectionViewAllVariant = 'arrow' | 'chevron' | 'text'

/** Props of {@link SectionViewAll}. */
export interface SectionViewAllProps {
  /** Section name, for the accessible label. */
  title: string
  /** Destination with the complete content. */
  href: string
  /** Link text; defaults to `View all`. */
  label?: string
  /**
   * `header` sits on the title line (tablet and desktop); `below` closes the
   * section on phones. A section renders one of each.
   */
  placement: 'header' | 'below'
  variant?: SectionViewAllVariant
}
