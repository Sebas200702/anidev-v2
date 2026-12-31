/**
 * Keeps a cached page from outliving an episode's air time.
 *
 * @module domains/anime/utils/episode-release/cache
 */
import type { EpisodeRelease } from './types'

const MIN_SECONDS = 30
/** A cut-short page never outlives the one-hour windows. */
const BROWSER_SECONDS = 60
const EDGE_SECONDS = 3600
/** The longest a page can be served: a day at the edge plus a day stale. */
const LONGEST_COPY_SECONDS = 2 * 86400

/**
 * @param releases - Every release the page draws
 * @param isSignedIn - Such a response may carry cookies, so it is not shared
 * @returns The `Cache-Control` to set when one of them airs while a cached copy
 * could still be served, without stale serving; `undefined` to keep the default
 */
export const releaseCacheControl = (
  releases: readonly (EpisodeRelease | null | undefined)[],
  now: number,
  isSignedIn = false
): string | undefined => {
  const waits = releases.flatMap((release) => {
    if (!release?.isDayKnown || !release.airsAt) return []
    const seconds = (Date.parse(release.airsAt) - now) / 1000
    return seconds > 0 && seconds <= LONGEST_COPY_SECONDS ? [seconds] : []
  })
  if (waits.length === 0) return undefined
  if (isSignedIn) return 'private, no-cache'
  const left = Math.max(MIN_SECONDS, Math.floor(Math.min(...waits)))
  return `public, max-age=${Math.min(BROWSER_SECONDS, left)}, s-maxage=${Math.min(EDGE_SECONDS, left)}`
}
