/**
 * Episode source refresher — keeps stored provider URLs fresh.
 *
 * @module domains/streaming/services/source-refresh/service
 * @remarks
 * Provider stream links expire (e.g. `sun`: upstream `403 "Media link is
 * invalid or expired"`), so every episode load asks the provider service to
 * re-resolve that episode (`forceRefresh`). The service upserts
 * `episode_source` on `(episode_id, provider, audio)`, keeping each row `id`,
 * so URLs already signed for the client stay valid and start serving the new
 * link.
 *
 * Concurrent refreshes of one episode share a single request, and the stream
 * proxy can wait for the one in flight (bounded) before reading the row.
 * Never throws: `providerClient` already turns every failure into `false`.
 */
import { providerClient } from '../provider-client'
import { SOURCE_REFRESH_COOLDOWN_MS, SOURCE_REFRESH_WAIT_MS } from './constants'
import type { SourceRefreshTarget } from './types'

const inFlight = new Map<number, Promise<boolean>>()
const lastAttemptAt = new Map<number, number>()

/** Clears in-flight and attempt state (intended for unit tests). */
export const resetSourceRefresher = (): void => {
  inFlight.clear()
  lastAttemptAt.clear()
}

const startRefresh = (target: SourceRefreshTarget): Promise<boolean> => {
  const { episodeId } = target
  lastAttemptAt.set(episodeId, Date.now())
  const request = providerClient
    .requestEpisodeResolve({ ...target, forceRefresh: true })
    .finally(() => inFlight.delete(episodeId))
  inFlight.set(episodeId, request)
  return request
}

export const sourceRefresher = {
  /**
   * Re-resolves one episode's sources through the provider service.
   *
   * @param target - Episode coordinates
   * @returns `true` when the service promoted fresh sources
   */
  refresh(target: SourceRefreshTarget): Promise<boolean> {
    return inFlight.get(target.episodeId) ?? startRefresh(target)
  },

  /**
   * Waits for the episode's in-flight refresh, if any.
   *
   * @param episodeId - Surrogate `episode.id`
   * @param timeoutMs - Upper bound; past it the caller goes on with the
   * stored row
   * @returns `true` when a refresh was in flight (the row may have changed)
   */
  async waitForPending(
    episodeId: number,
    timeoutMs = SOURCE_REFRESH_WAIT_MS
  ): Promise<boolean> {
    const pending = inFlight.get(episodeId)
    if (!pending) return false
    let timer: ReturnType<typeof setTimeout> | undefined
    const bound = new Promise<void>((done) => {
      timer = setTimeout(done, timeoutMs)
    })
    await Promise.race([pending.then(() => undefined), bound])
    clearTimeout(timer)
    return true
  },

  /**
   * @param episodeId - Surrogate `episode.id`
   * @returns `true` when a refresh was attempted within the cooldown
   */
  wasRefreshedRecently(episodeId: number): boolean {
    const attemptedAt = lastAttemptAt.get(episodeId)
    if (attemptedAt === undefined) return false
    return Date.now() - attemptedAt <= SOURCE_REFRESH_COOLDOWN_MS
  },
}
