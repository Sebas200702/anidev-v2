/**
 * Types of the `about` text parser.
 *
 * @module domains/people/utils/about-facts/types
 */

/** One `Key: value` line of an `about` text. */
export interface AboutFact {
  label: string
  value: string
}

/** An `about` text split into its facts and the remaining prose. */
export interface ParsedAbout {
  facts: AboutFact[]
  /** Paragraphs separated by one blank line; empty when only facts. */
  prose: string
}
