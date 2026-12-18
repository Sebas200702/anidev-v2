/**
 * Types of the help card.
 *
 * @module shared/components/content-blocks/help-card/types
 */

/** One action link of {@link HelpCard}. */
export interface HelpCardLink {
  label: string
  href: string
  /** Opens in a new tab with `rel="noopener noreferrer"`. */
  external?: boolean
}
