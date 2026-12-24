/**
 * Queues the chapters that follow the one being read.
 *
 * @module domains/player/components/MediaShell/use-next-chapter-enqueue
 */
import { dispatch } from '@player/commands'
import type { MangaChapterInfo } from '@player/manga-sources'
import { markAuto } from '@player/services/queue'
import { isInRoom } from '@player/services/room-state'
import { useCurrentItem, usePlayerStore } from '@player/stores/use-player-store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import {
  autoQueueSkips,
  isAutoQueueHalted,
} from '@player/utils/auto-queue-skips'
import { countAutoUpcoming, isTopUpDue } from '@player/utils/queue-window'
import { playerStore } from '@player/stores/use-player-store/store'
import { pickNextChaptersToEnqueue } from '@player/utils/next-chapter'
import { useEffect, useState } from 'react'

const NO_CHAPTERS: readonly MangaChapterInfo[] = []

/** Chapter list the reader session loaded for the chapter on screen. */
const useSessionChapters = (isEnabled: boolean) => {
  const [chapters, setChapters] = useState(NO_CHAPTERS)
  useEffect(() => {
    if (!isEnabled) return
    let active = true
    let unsubscribe: (() => void) | undefined
    void import('@player/services/manga-session').then(
      ({ getMangaSession }) => {
        if (!active) return
        const { store } = getMangaSession()
        setChapters(store.getState().chapters)
        unsubscribe = store.subscribe((state) => setChapters(state.chapters))
      }
    )
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [isEnabled])
  return chapters
}

/**
 * While a chapter is current, queues the next chapters of its manga after
 * it. The rule skips chapters already queued, so the effect is safe to
 * repeat across re-renders and navigation.
 *
 * @param seedChapters - Chapters the page embedded (see `readChapterSeed`);
 * used while the session list is empty so the queue fills with the first
 * commit
 * @param pageMangaId - Manga of the dock on screen; a current chapter of
 * another manga (a hydrated queue) never receives this page's chapters
 */
export const useNextChapterEnqueue = (
  pageMangaId?: string,
  seedChapters: readonly MangaChapterInfo[] = NO_CHAPTERS
): void => {
  const current = useCurrentItem()
  const isManga = current?.kind === 'manga'
  const sessionChapters = useSessionChapters(isManga)
  // The page's own list answers until the reader session has fetched its own.
  const chapters = sessionChapters.length > 0 ? sessionChapters : seedChapters
  const autoUpcoming = usePlayerStore((state) =>
    countAutoUpcoming(state.queue, selectCurrentItem(state))
  )
  const isEnabled = usePlayerStore((state) =>
    state.prefs.queue.autoNext.includes('manga')
  )
  useEffect(() => {
    // The next page of chapters waits until the auto ones run low.
    if (!isEnabled || !isManga || !isTopUpDue(autoUpcoming)) return
    // A room lines up its own, once for everybody.
    if (isInRoom() || isAutoQueueHalted(current?.uid)) return
    const { items, order } = playerStore.getState().queue
    const queuedResourceIds = order.flatMap((uid) =>
      items[uid] ? [items[uid].resourceId] : []
    )
    const picked = pickNextChaptersToEnqueue({
      current,
      chapters,
      queuedResourceIds: [...queuedResourceIds, ...autoQueueSkips()],
      pageMangaId,
    })
    if (picked.length > 0)
      dispatch({ type: 'enqueueMany', items: picked.map(markAuto) })
  }, [isEnabled, isManga, current, chapters, pageMangaId, autoUpcoming])
}
