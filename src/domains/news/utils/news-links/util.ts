/**
 * Which story links are certain enough to show. Pure.
 *
 * @module domains/news/utils/news-links/util
 */

/** Doubtful matches stay out until an editor picks one. */
export const LINK_MIN_CONFIDENCE = 0.9

/** The entry the public page shows, from links ordered as that page does. */
export const selectedLink = <T extends { confidence: number }>(
  links: T[]
): T | null =>
  // `real` columns arrive rounded, hence the margin.
  links.find((link) => link.confidence >= LINK_MIN_CONFIDENCE - 1e-6) ?? null
