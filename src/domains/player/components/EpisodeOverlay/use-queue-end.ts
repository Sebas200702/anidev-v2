/**
 * Applies "When nothing is left" when the last episode of everything ends.
 *
 * @module domains/player/components/EpisodeOverlay/use-queue-end
 * @remarks
 * Only on the end seen here (not on mounting into the last episode's end) and
 * only when no next episode exists and nothing waits in the queue.
 */
import type { EpisodeDockLinks } from '@player/components/EpisodeDockBar'
import { runQueueEnd } from '@player/services/queue-end'
import {
  selectCurrentItem,
  selectUpcomingUids,
} from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackStatus } from '@player/types'
import { useEffect, useRef } from 'react'

export const useEpisodeQueueEnd = (
  links: EpisodeDockLinks,
  status: PlaybackStatus
): void => {
  const wasEnded = useRef(status === 'ended')
  const hasNext = links.nextHref !== undefined
  // biome-ignore lint/correctness/useExhaustiveDependencies: fires on the end, once
  useEffect(() => {
    const hasJustEnded = status === 'ended' && !wasEnded.current
    wasEnded.current = status === 'ended'
    if (!hasJustEnded || hasNext) return
    const state = playerStore.getState()
    const item = selectCurrentItem(state)
    if (!item || selectUpcomingUids(state).length > 0) return
    void runQueueEnd(state.prefs.queue.onEnd, item)
  }, [status])
}
