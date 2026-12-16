/**
 * Resolve trigger for the playback endpoint.
 *
 * @module domains/anime/services/anime-episodes/playback-resolve
 */
import { sourceRefresher } from '../../../streaming/services/source-refresh'
import { streamingService } from '../../../streaming/services/streaming'

/**
 * Starts a provider resolve when an episode has no sources yet.
 *
 * @remarks
 * The watch page HTML is edge-cached, so its SSR cannot be the only trigger:
 * a CDN hit never reaches the app. The player always calls the playback
 * endpoint, which therefore starts the resolve itself, cooldown-gated and
 * shared across instances. It never waits for the scraper: the caller answers
 * at once with `pending: true` and the player's polling joins the in-flight
 * resolve. Never throws.
 *
 * @param target - Episode to resolve
 * @returns `true` when the episode had no sources and a resolve is now
 * running; `false` when it has sources or the cooldown blocked a new resolve
 */
export async function startResolveIfEmpty(target: {
  malId: number
  episodeNumber: number
  episodeId: number
}): Promise<boolean> {
  if (await streamingService.hasEpisodeSources(target.episodeId)) return false
  return sourceRefresher.startInBackground(target).catch(() => false)
}
