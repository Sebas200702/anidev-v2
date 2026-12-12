/**
 * Sibling variant URL prediction from provider patterns.
 *
 * @module domains/streaming/playlist/quality/siblings
 */
import { getSiblingPatterns } from '../../providers/variant-patterns'
import { SIBLING_LADDER } from './constants'
import type { SiblingCandidate } from './types'

/**
 * Builds the candidate URLs of the other qualities of a single-variant source.
 *
 * @remarks Uses the first provider pattern that finds a height token in the
 * URL and swaps the token for each height of {@linkcode SIBLING_LADDER}
 * other than the current one (at most 4 candidates), highest first.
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
    return SIBLING_LADDER.filter((height) => height !== current).map(
      (height) => ({
        height,
        url: url.replace(match, (whole, token: string) =>
          whole.replace(token, String(height))
        ),
      })
    )
  }
  return []
}
