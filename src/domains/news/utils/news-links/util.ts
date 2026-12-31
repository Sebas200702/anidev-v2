/**
 * Which story links are certain enough to show. Pure.
 *
 * @module domains/news/utils/news-links/util
 */

/** Doubtful matches stay out until an editor picks one. */
export const LINK_MIN_CONFIDENCE = 0.9

/**
 * An entry we chose among a story's candidates: enough to write with and to
 * suggest, never enough to publish or to show without an editor.
 */
export const DERIVED_CONFIDENCE = 0.85

type Sureness = { confidence: number }

// `real` columns arrive rounded, hence the margin.
export const isSureLink = ({ confidence }: Sureness): boolean =>
  confidence >= LINK_MIN_CONFIDENCE - 1e-6

/** Sure, or chosen among the candidates. */
export const isUsableLink = ({ confidence }: Sureness): boolean =>
  confidence >= DERIVED_CONFIDENCE - 1e-6

/** The entry the public page shows, from links ordered as that page does. */
export const selectedLink = <T extends Sureness>(links: T[]): T | null =>
  links.find(isSureLink) ?? null

/**
 * The main entry that waits for a person to confirm it: none once one is sure.
 * The review page shows its lists and artwork, readers do not.
 */
export const suggestedLink = <T extends Sureness & { isMain: boolean }>(
  links: T[]
): T | null =>
  selectedLink(links)
    ? null
    : (links.find((link) => link.isMain && isUsableLink(link)) ?? null)
