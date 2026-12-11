/**
 * Props of the shared section heading.
 *
 * @module shared/components/section-heading/types
 */

/** Props of {@link SectionHeading}. */
export interface SectionHeadingProps {
  /** Id of the `<h2>`, referenced by the section's `aria-labelledby`. */
  headingId: string
  title: string
  /** Japanese name drawn as a faint backdrop behind the title. */
  kanji?: string
  /** Destination with the complete content; renders the "View all" link. */
  viewAllHref?: string
  /** Link text; defaults to `View all`. */
  viewAllLabel?: string
}
