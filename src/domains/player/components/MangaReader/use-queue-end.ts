/**
 * Applies "When nothing is left" when the last chapter of everything ends.
 *
 * @module domains/player/components/MangaReader/use-queue-end
 * @remarks
 * Only on the end seen here (not on mounting into an ended chapter) and only
 * when the manga has no next chapter and nothing waits in the queue.
 */
import { runQueueEnd } from '@player/services/queue-end'
import { isInRoom } from '@player/services/room-state'
import {
  selectCurrentItem,
  selectUpcomingUids,
} from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { PlaybackStatus } from '@player/types'
import { useEffect, useRef } from 'react'

export const useMangaQueueEnd = (
  hasNext: boolean,
  status: PlaybackStatus
): void => {
  const wasEnded = useRef(status === 'ended')
  // biome-ignore lint/correctness/useExhaustiveDependencies: fires on the end, once
  useEffect(() => {
    const hasJustEnded = status === 'ended' && !wasEnded.current
    wasEnded.current = status === 'ended'
    // Everybody reads at their own pace: nobody's end moves a room.
    if (!hasJustEnded || hasNext || isInRoom()) return
    const state = playerStore.getState()
    const item = selectCurrentItem(state)
    if (item?.kind !== 'manga' || selectUpcomingUids(state).length > 0) return
    void runQueueEnd(state.prefs.queue.onEnd, item)
  }, [status])
}
