/**
 * Queues the next episode when an episode starts (E14).
 *
 * @module domains/player/components/MediaShell/use-next-enqueue
 */
import { dispatch } from '@player/commands'
import { markAuto } from '@player/services/queue'
import type { DockLinks } from '@player/utils/dock-links'
import {
  pickUpcomingEpisodesToEnqueue,
  topUpEpisodes,
  type UpcomingEpisode,
} from '@player/utils/next-episode'
import { countAutoUpcoming } from '@player/utils/queue-window'
import {
  useCurrentItem,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'

const NO_UPCOMING: readonly UpcomingEpisode[] = []

/**
 * While the dock on screen belongs to the episode that plays, queues the next
 * episode right after it the first time playback runs (`prefs.video
 * .autoEnqueueNext`, on by default). The queue rule ignores an episode that
 * is already queued, so the effect is safe to repeat.
 *
 * @param links - The dock's previous and next episode data
 * @param isOwnEpisode - The dock's item is the current one
 * @param upcoming - Episodes after the current one the page lists; without
 * them the dock's next episode alone is queued
 * @param pageMalId - Anime of the dock; a current item of another anime (a
 * hydrated queue) is never given this page's next episode
 */
export const useNextEpisodeEnqueue = (
  links: DockLinks,
  isOwnEpisode: boolean,
  pageMalId?: number,
  upcoming: readonly UpcomingEpisode[] = NO_UPCOMING
): void => {
  const current = useCurrentItem()
  const status = usePlaybackStatus()
  const isEnabled = usePlayerStore((state) => state.prefs.video.autoEnqueueNext)
  const autoUpcoming = usePlayerStore((state) =>
    countAutoUpcoming(state.queue, selectCurrentItem(state))
  )
  const { nextNumber, nextTitle, nextImageUrl } = links
  const upcomingKey = JSON.stringify(upcoming)
  // biome-ignore lint/correctness/useExhaustiveDependencies: autoUpcoming re-runs the effect so the next page is queued when the queue runs low
  useEffect(() => {
    if (!isOwnEpisode || status !== 'playing') return
    const parsed: UpcomingEpisode[] = JSON.parse(upcomingKey)
    const list =
      parsed.length > 0 || nextNumber === undefined
        ? parsed
        : [{ number: nextNumber, title: nextTitle, imageUrl: nextImageUrl }]
    const items = pickUpcomingEpisodesToEnqueue({
      isEnabled,
      current,
      upcoming: list,
      order: playerStore.getState().queue.order,
      pageMalId,
    })
    // Each one goes right after the current episode, so insert last first.
    for (const item of items.reverse())
      dispatch({ type: 'playNext', item: markAuto(item) })
    // The rest of the series arrives a page at a time, in the background.
    if (pageMalId !== undefined)
      void topUpEpisodes({ isEnabled, malId: pageMalId })
  }, [
    isOwnEpisode,
    status,
    isEnabled,
    current,
    nextNumber,
    nextTitle,
    nextImageUrl,
    pageMalId,
    upcomingKey,
    autoUpcoming,
  ])
}
