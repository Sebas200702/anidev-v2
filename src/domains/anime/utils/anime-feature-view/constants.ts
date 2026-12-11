/**
 * Constants of the home feature copy.
 *
 * @module domains/anime/utils/anime-feature-view/constants
 */

/**
 * Credit lines MAL appends to synopses, dropped from the blocks.
 *
 * @remarks
 * The `(?<!\s)` anchor starts each whitespace run once, so a long run of
 * spaces cannot be rescanned from every position (quadratic backtracking).
 */
export const SYNOPSIS_CREDIT_PATTERN =
  /(?<!\s)\s*(?:\[Written by MAL Rewrite\]|\(Source:[^)]*\))/g
