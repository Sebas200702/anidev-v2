/**
 * How long the sources of an episode last, asked only inside a room.
 *
 * @module domains/player/engines/episode/room-version/durations
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { isInRoom } from '@player/services/room-state'

/** Longest an episode waits for them; every source is checked again anyway. */
const WAIT_MS = 4000

const request = async (
  ctx: EpisodeContext,
  fetchImpl: typeof fetch
): Promise<void> => {
  const { signal } = ctx.controller
  if (!ctx.item) return
  const { malId, number } = ctx.item.payload
  try {
    const response = await fetchImpl(
      `/api/anime/${malId}/episodes/${number}/durations`,
      { signal }
    )
    if (!response.ok) return
    const { data } = (await response.json()) as {
      data: Record<string, number>
    }
    // What this device measured itself wins.
    if (!signal.aborted) ctx.durations = { ...data, ...ctx.durations }
  } catch {
    // Without them nothing is switched off; opening a source still checks it.
  }
}

/** Fills `ctx.durations`; resolves at the latest after {@link WAIT_MS}. */
export const loadDurations = (
  ctx: EpisodeContext,
  onLoaded: () => void,
  fetchImpl: typeof fetch = fetch
): Promise<void> => {
  if (!isInRoom()) return Promise.resolve()
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, WAIT_MS)
    void request(ctx, fetchImpl).then(() => {
      clearTimeout(timer)
      onLoaded()
      resolve()
    })
  })
}
