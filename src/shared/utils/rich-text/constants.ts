/**
 * Limits of the rich-text parser.
 *
 * @module shared/utils/rich-text/constants
 */

/** Longest source parsed; the rest is dropped (descriptions are far shorter). */
export const RICH_TEXT_MAX_LENGTH = 100_000

/** Deepest mark/link nesting; deeper markers stay literal text. */
export const RICH_TEXT_MAX_DEPTH = 4

/** Longest link target accepted; longer ones stay literal text. */
export const RICH_TEXT_MAX_HREF_LENGTH = 2048
