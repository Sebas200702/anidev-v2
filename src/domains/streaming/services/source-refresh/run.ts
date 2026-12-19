/**
 * Refresh execution: one forced/polled resolve per episode plus the follower
 * that keeps asking the scraper until every provider is done.
 *
 * @remarks
 * Provider stream links expire (e.g. `sun`: upstream `403 "Media link is
 * invalid or expired"`). Renewal is always silent: an aging cache entry is
 * refreshed behind the response, a dead link is re-resolved by the stream
 * proxy before it answers, and late providers are followed until complete.
 * Refs are stable (`{episodeId}.{provider}.{audio}`), so URLs already signed
 * for the client keep working and start serving the new link.
 *
 * Concurrent refreshes of one episode share a single request, and the stream
 * proxy can wait for the one in flight (bounded) before reading the row.
 * Never throws: `providerClient` already turns every failure into `false`.
 *
 * @module domains/streaming/services/source-refresh/run
 */
import { setEpisodePlayback } from '@streaming/cache/episode-playback'
import {
  clearPlaybackPending,
  markPlaybackPending,
} from '@streaming/cache/source-refresh-state'
import { buildEpisodePlayback } from '@streaming/services/episode-playback'
import { providerClient } from '@streaming/services/provider-client'
import {
  SOURCE_FOLLOW_INTERVAL_MS,
  SOURCE_FOLLOW_MAX_ATTEMPTS,
} from './constants'
import { refreshState } from './state'
import type { SourceRefreshTarget } from './types'

const sleep = (ms: number): Promise<void> =>
  new Promise((done) => setTimeout(done, ms))

/**
 * Keeps asking the scraper (without forcing) until it reports every provider
 * done, so late providers land in the cache even when nobody is polling. One
 * follower per episode and a bounded number of asks; the pending flag is
 * cleared when it stops, so a viewer is never left waiting on a flag.
 */
const follow = async (target: SourceRefreshTarget): Promise<void> => {
  const { episodeId } = target
  if (refreshState.following.has(episodeId)) return
  refreshState.following.add(episodeId)
  try {
    for (let attempt = 0; attempt < SOURCE_FOLLOW_MAX_ATTEMPTS; attempt++) {
      await sleep(SOURCE_FOLLOW_INTERVAL_MS)
      await (refreshState.inFlight.get(episodeId) ??
        startRefresh(target, false))
      if (refreshState.lastComplete.get(episodeId)) return
    }
  } finally {
    refreshState.following.delete(episodeId)
    try {
      await clearPlaybackPending(episodeId)
    } catch {
      // The flag expires on its own.
    }
  }
}

/** Caches what the scraper resolved; a cache failure never fails the refresh. */
const storePlayback = async (
  target: SourceRefreshTarget,
  resolved: Parameters<typeof buildEpisodePlayback>[1]
): Promise<void> => {
  try {
    await setEpisodePlayback(buildEpisodePlayback(target, resolved))
  } catch {
    // The cache is an accelerator; the next request resolves again.
  }
}

/**
 * Runs one forced refresh. The pending flag is set when it STARTS (so the
 * polling endpoint sees it while the scraper works) and cleared when the
 * scraper settles, unless it reports unfinished providers.
 */
export const startRefresh = (
  target: SourceRefreshTarget,
  forceRefresh = true,
  mode: 'first' | 'all' = 'first'
): Promise<boolean> => {
  const { episodeId } = target
  refreshState.lastAttemptAt.set(episodeId, Date.now())
  const marked = markPlaybackPending(episodeId)
  const request = providerClient
    .requestEpisodeResolve({ ...target, forceRefresh, mode })
    .then(
      async ({ resolved, complete, sources, subtitles }) => {
        await marked
        await storePlayback(target, { sources, subtitles, complete })
        refreshState.lastComplete.set(episodeId, complete)
        if (complete) await clearPlaybackPending(episodeId)
        else {
          await markPlaybackPending(episodeId)
          void follow(target)
        }
        return resolved
      },
      async () => {
        await marked
        await clearPlaybackPending(episodeId)
        return false
      }
    )
    .finally(() => refreshState.inFlight.delete(episodeId))
  refreshState.inFlight.set(episodeId, request)
  return request
}
