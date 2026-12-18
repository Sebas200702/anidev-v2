/**
 * "Read this chapter" action shared by the chapter list and the reader.
 *
 * @module domains/player/commands/play-manga
 * @remarks
 * Launching a chapter makes it the current queue item before the route
 * changes, so the chapter page finds its dock already active and the
 * reader opens docked instead of showing the play overlay. Launching the
 * chapter that is already current changes nothing, and one already queued
 * (the upcoming chapters the shell enqueues) is jumped to, never duplicated.
 */
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMangaItem } from '@player/utils/manga-item'
import type { MangaItemInput } from '@player/utils/manga-item'
import { dispatch } from './dispatch'
import { prepareToPlay } from './prepare-to-play'

/** Starts reading `input`; `false` when it was already the current chapter. */
export const playMangaChapter = (input: MangaItemInput): boolean => {
  const item = createMangaItem(input)
  const current = selectCurrentItem(playerStore.getState())
  if (current?.resourceId === item.resourceId) return false
  const { queue } = playerStore.getState()
  const queuedUid = queue.order.find(
    (uid) => queue.items[uid]?.resourceId === item.resourceId
  )
  // playNow jumps to a queued item and then purges the old context.
  void prepareToPlay(item, () =>
    dispatch({
      type: 'playNow',
      item: queuedUid ? { ...item, uid: queuedUid } : item,
    })
  )
  return true
}
