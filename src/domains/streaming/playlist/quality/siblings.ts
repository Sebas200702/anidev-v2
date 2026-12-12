/**
 * Sibling variant URL prediction from provider patterns.
 *
 * @module domains/streaming/playlist/quality/siblings
 */
import { getSiblingPatterns } from '../../providers/variant-patterns'
import { KNOWN_HEIGHTS, MAX_SIBLING_CANDIDATES } from './constants'
import type { SiblingCandidate } from './types'

/**
 * Builds the candidate URLs of the other qualities of a single-variant source.
 *
 * @remarks Uses the first provider pattern that finds a height token in the
 * URL, swaps the token for every known height below the current one and keeps
 * at most {@linkcode MAX_SIBLING_CANDIDATES}, highest first.
 *
 * @param url - Absolute URL of the known media playlist
 * @param provider - `episode_source.provider`
 * @returns Candidates, or an empty list when the URL is not predictable
 */
export const buildSiblingCandidates = (
  url: string,
  provider: string
): SiblingCandidate[] => {
  for (const { match } of getSiblingPatterns(provider)) {
    const found = match.exec(url)
    if (!found?.[1]) continue
    const current = Number(found[1])
    return KNOWN_HEIGHTS.filter((height) => height < current)
      .slice(0, MAX_SIBLING_CANDIDATES)
      .map((height) => ({
        height,
        url: url.replace(match, (whole, token: string) =>
          whole.replace(token, String(height))
        ),
      }))
  }
  return []
}
