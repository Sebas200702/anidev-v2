/**
 * Cuts the edge cache of an anime page short when an episode is about to air.
 *
 * @module pages/anime/[malId]/_release-cache
 */
import {
  type EpisodeRelease,
  releaseCacheControl,
  resolveHeroPremiere,
} from '@anime/utils/episode-release'
import { HTML_CACHE_TAG } from '@middleware/html-cache'
import { hasAuthCookie } from '@middleware/session-cookies'

/** The hero premiere and every listed episode of a detail page. */
export const pageReleases = (
  full: Parameters<typeof resolveHeroPremiere>[0],
  episodes: Parameters<typeof resolveHeroPremiere>[1]
) => [
  resolveHeroPremiere(full, episodes),
  ...(episodes ?? []).map(({ release }) => release),
]

/** Sets `Cache-Control` and `Cache-Tag` when `releases` call for it. */
export const applyReleaseCache = (
  releases: readonly (EpisodeRelease | null | undefined)[],
  requestHeaders: Headers,
  responseHeaders: Headers,
  now = Date.now()
): void => {
  const cacheControl = releaseCacheControl(
    releases,
    now,
    hasAuthCookie(requestHeaders.get('cookie'))
  )
  if (!cacheControl) return
  responseHeaders.set('Cache-Control', cacheControl)
  responseHeaders.set('Cache-Tag', HTML_CACHE_TAG)
}
