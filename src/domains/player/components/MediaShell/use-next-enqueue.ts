/**
 * Queues the next episode when an episode starts (E14).
 *
 * @module domains/player/components/MediaShell/use-next-enqueue
 */
import { markAuto } from '@player/services/queue'
import { isInRoom } from '@player/services/room-state'
import type { DockLinks } from '@player/utils/dock-links'
import {
  autoQueueSkips,
  isAutoQueueHalted,
} from '@player/utils/auto-queue-skips'
import {
  pickUpcomingEpisodesToEnqueue,
  seedUpcomingEpisodes,
  topUpEpisodes,
  type UpcomingEpisode,
} from '@player/utils/next-episode'
import { countAutoUpcoming } from '@player/utils/queue-window'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'

const NO_UPCOMING: readonly UpcomingEpisode[] = []

/**
 * While the dock on screen belongs to the current episode, queues the
 * episodes the page embedded right behind it as soon as the dock is known
 * (paused or playing: the list must come with the page, `prefs.queue
 * .autoNext`, on by default). The queue rule ignores an episode that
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
  const isEnabled = usePlayerStore((state) =>
    state.prefs.queue.autoNext.includes('episode')
  )
  const autoUpcoming = usePlayerStore((state) =>
    countAutoUpcoming(state.queue, selectCurrentItem(state))
  )
  const { nextNumber, nextTitle, nextImageUrl } = links
  const upcomingKey = JSON.stringify(upcoming)
  // biome-ignore lint/correctness/useExhaustiveDependencies: autoUpcoming re-runs the effect so the next page is queued when the queue runs low
  useEffect(() => {
    if (!isOwnEpisode || isInRoom()) return
    if (isAutoQueueHalted(current?.uid)) return
    const parsed: UpcomingEpisode[] = JSON.parse(upcomingKey)
    const list =
      parsed.length > 0 || nextNumber === undefined
        ? parsed
        : [{ number: nextNumber, title: nextTitle, imageUrl: nextImageUrl }]
    const items = pickUpcomingEpisodesToEnqueue({
      isEnabled,
      current,
      upcoming: list,
      order: [...playerStore.getState().queue.order, ...autoQueueSkips()],
      pageMalId,
    })
    seedUpcomingEpisodes(items.map(markAuto))
    // The rest of the series arrives a page at a time, in the background.
    if (pageMalId !== undefined)
      void topUpEpisodes({ isEnabled, malId: pageMalId })
  }, [
    isOwnEpisode,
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
