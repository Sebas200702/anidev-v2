/**
 * Queues the next episode when an episode starts (E14).
 *
 * @module domains/player/components/MediaShell/use-next-enqueue
 */
import { dispatch } from '@player/commands'
import type { DockLinks } from '@player/utils/dock-links'
import { pickNextEpisodeToEnqueue } from '@player/utils/next-episode'
import {
  useCurrentItem,
  usePlaybackStatus,
  usePlayerStore,
} from '@player/stores/use-player-store'
import { playerStore } from '@player/stores/use-player-store/store'
import { useEffect } from 'react'

/**
 * While the dock on screen belongs to the episode that plays, queues the next
 * episode right after it the first time playback runs (`prefs.video
 * .autoEnqueueNext`, on by default). The queue rule ignores an episode that
 * is already queued, so the effect is safe to repeat.
 *
 * @param links - The dock's previous and next episode data
 * @param isOwnEpisode - The dock's item is the current one
 * @param pageMalId - Anime of the dock; a current item of another anime (a
 * hydrated queue) is never given this page's next episode
 */
export const useNextEpisodeEnqueue = (
  links: DockLinks,
  isOwnEpisode: boolean,
  pageMalId?: number
): void => {
  const current = useCurrentItem()
  const status = usePlaybackStatus()
  const isEnabled = usePlayerStore((state) => state.prefs.video.autoEnqueueNext)
  const { nextNumber, nextTitle, nextImageUrl } = links
  useEffect(() => {
    if (!isOwnEpisode || status !== 'playing') return
    const item = pickNextEpisodeToEnqueue({
      isEnabled,
      current,
      links: { nextNumber, nextTitle, nextImageUrl },
      order: playerStore.getState().queue.order,
      pageMalId,
    })
    if (item) dispatch({ type: 'playNext', item })
  }, [
    isOwnEpisode,
    status,
    isEnabled,
    current,
    nextNumber,
    nextTitle,
    nextImageUrl,
    pageMalId,
  ])
}
