/**
 * Sibling variant URL prediction from provider patterns.
 *
 * @module domains/streaming/playlist/quality/siblings
 */
import { getSiblingPatterns } from '@streaming/providers/variant-patterns'
import { SIBLING_LADDER } from './constants'
import type { SiblingCandidate, SiblingPlan } from './types'

/**
 * Plans the other qualities of a single-variant source.
 *
 * @remarks Patterns run on the URL pathname only, never on the host or the
 * query, so a candidate differs from the source URL by one path token: same
 * host, same query. The first provider pattern that finds a height token wins;
 * its token is swapped for each height of the ladder other than the current
 * one (at most 4 candidates), highest first.
 *
 * @param url - Absolute URL of the known media playlist
 * @param provider - Provider of the cached playback source
 * @returns The current height and candidates, or `undefined` when the URL is
 * not predictable
 */
export const planSiblings = (
  url: string,
  provider: string
): SiblingPlan | undefined => {
  const patterns = getSiblingPatterns(provider)
  if (patterns.length === 0) return undefined
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return undefined
  }
  const { pathname } = parsed
  for (const { match } of patterns) {
    const found = match.exec(pathname)
    const token = found?.[1]
    if (!found || !token) continue
    const at = found.index + found[0].indexOf(token)
    const current = Number(token)
    const candidates = SIBLING_LADDER.filter(
      (height) => height !== current
    ).map((height) => {
      const next = new URL(parsed)
      next.pathname = `${pathname.slice(0, at)}${height}${pathname.slice(at + token.length)}`
      return { height, url: next.toString() }
    })
    return { height: current, candidates }
  }
  return undefined
}

/**
 * Builds the candidate URLs of the other qualities of a single-variant source.
 *
 * @param url - Absolute URL of the known media playlist
 * @param provider - Provider of the cached playback source
 * @returns Candidates, or an empty list when the URL is not predictable
 */
export const buildSiblingCandidates = (
  url: string,
  provider: string
): SiblingCandidate[] => planSiblings(url, provider)?.candidates ?? []
