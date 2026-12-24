/**
 * Queues the next page of upcoming episodes when the queue runs low.
 *
 * @module domains/player/utils/next-episode/top-up-runner
 * @remarks
 * Never blocks playback: the page is read from the episodes API in the
 * background and appended in one `enqueueMany`. A request is made once per
 * "last queued episode", so re-renders and repeated calls cannot duplicate
 * work or items.
 */
import { dispatch } from '@player/commands/dispatch'
import { markAuto } from '@player/services/queue'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import {
  autoQueueSkips,
  isAutoQueueHalted,
} from '@player/utils/auto-queue-skips'
import { isTopUpDue, countAutoUpcoming } from '@player/utils/queue-window'
import { setQueueRemaining } from '@player/utils/queue-window/remaining'
import { fetchEpisodesAfter, getLastQueuedEpisode } from './top-up'
import { pickUpcomingEpisodesToEnqueue } from './upcoming'

const requested = new Set<string>()

/** Options of {@link topUpEpisodes}. */
export interface TopUpEpisodesOptions {
  /** `prefs.queue.autoNext` has `episode`. */
  isEnabled: boolean
  /** Anime of the dock on screen. */
  malId: number
}

/**
 * Queues the next page of episodes of `malId` when its auto items left are
 * at or below the low-water mark.
 */
export const topUpEpisodes = async ({
  isEnabled,
  malId,
}: TopUpEpisodesOptions): Promise<void> => {
  const state = playerStore.getState()
  const current = selectCurrentItem(state)
  if (!isEnabled || current?.kind !== 'episode') return
  if (current.payload.malId !== malId) return
  if (!isTopUpDue(countAutoUpcoming(state.queue, current))) return
  const { items, order } = state.queue
  const after = Math.max(
    current.payload.number,
    getLastQueuedEpisode(items, order, malId)
  )
  const key = `${malId}:${after}`
  if (requested.has(key)) return
  requested.add(key)
  const { episodes, total } = await fetchEpisodesAfter(malId, after)
  if (total === undefined) {
    requested.delete(key)
    return
  }
  const latest = playerStore.getState()
  const now = selectCurrentItem(latest)
  // Cleared while the page was on its way.
  if (isAutoQueueHalted(now?.uid)) {
    requested.delete(key)
    return
  }
  const picked = pickUpcomingEpisodesToEnqueue({
    isEnabled,
    current: now,
    upcoming: episodes,
    order: [...latest.queue.order, ...autoQueueSkips()],
    pageMalId: malId,
  })
  if (picked.length > 0)
    dispatch({ type: 'enqueueMany', items: picked.map(markAuto) })
  const last = picked.at(-1)?.payload.number ?? after
  setQueueRemaining(`anime:${malId}`, total - last)
}
