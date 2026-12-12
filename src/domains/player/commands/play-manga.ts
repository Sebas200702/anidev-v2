/**
 * "Read this chapter" action shared by the chapter list and the reader.
 *
 * @module domains/player/commands/play-manga
 * @remarks
 * Launching a chapter makes it the current queue item before the route
 * changes, so the chapter page finds its dock already active and the
 * reader opens docked instead of offering "play here". Launching the
 * chapter that is already current changes nothing.
 */
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMangaItem } from '@player/utils/manga-item'
import type { MangaItemInput } from '@player/utils/manga-item'
import { dispatch } from './dispatch'

/** Starts reading `input`; `false` when it was already the current chapter. */
export const playMangaChapter = (input: MangaItemInput): boolean => {
  const item = createMangaItem(input)
  const current = selectCurrentItem(playerStore.getState())
  if (current?.resourceId === item.resourceId) return false
  dispatch({ type: 'playNow', item })
  return true
}
