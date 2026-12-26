/**
 * Keeps a cached page from outliving an episode's air time.
 *
 * @module domains/anime/utils/episode-release/cache
 */
import { PUBLIC_CACHE_PROFILES } from '@http/public-cache'
import type { EpisodeRelease } from './types'

const MIN_SECONDS = 30

/**
 * @param releases - Every release the page draws
 * @param isSignedIn - Such a response may carry cookies, so it is not shared
 * @returns The `Cache-Control` to set when one of them airs within the page's
 * cache window, without stale serving; `undefined` to keep the default
 */
export const releaseCacheControl = (
  releases: readonly (EpisodeRelease | null | undefined)[],
  now: number,
  isSignedIn = false
): string | undefined => {
  const { browser, edge, swr } = PUBLIC_CACHE_PROFILES.LONG
  const waits = releases.flatMap((release) => {
    if (!release?.isDayKnown || !release.airsAt) return []
    const seconds = (Date.parse(release.airsAt) - now) / 1000
    return seconds > 0 && seconds <= edge + swr ? [seconds] : []
  })
  if (waits.length === 0) return undefined
  if (isSignedIn) return 'private, no-cache'
  const left = Math.max(MIN_SECONDS, Math.floor(Math.min(...waits)))
  return `public, max-age=${Math.min(browser, left)}, s-maxage=${Math.min(edge, left)}`
}
