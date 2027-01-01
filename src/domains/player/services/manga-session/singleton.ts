/**
 * The shell's manga session, wired to the queue, the router and storage.
 *
 * @module domains/player/services/manga-session/singleton
 * @remarks
 * Created lazily on the client (the manga engine factory calls it), so
 * importing the barrel on the server never touches `localStorage`.
 */
import { dispatch, playMangaChapter } from '@player/commands'
import { willQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { ApiMangaSource } from '@player/manga-sources'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { isInRoom } from '@player/services/room-state'
import { watchChapterNotice } from '@player/services/notice-toasts'
import { playerStore } from '@player/stores/use-player-store/store'
import { getChapterHref } from '@player/utils/manga-item'
import { createMangaSession, type MangaSession } from './service'
import { replaceChapterUrl } from './url'

let session: MangaSession | undefined

const getStorage = (): Storage | undefined => {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

/** Source the reader and its engine share. */
export const mangaSource = new ApiMangaSource()

/** Plays `chapter` (replacing the current item) and moves the route to it. */
export const openChapter: Parameters<
  typeof createMangaSession
>[0]['openChapter'] = (chapter) => {
  const current = selectCurrentItem(playerStore.getState())
  if (current?.kind !== 'manga') return
  // The room's queue decides which chapter follows, for everyone.
  if (isInRoom()) {
    dispatch({ type: 'next', reason: 'user' })
    return
  }
  const { mangaId } = current.payload
  playMangaChapter({
    malId: Number(mangaId),
    chapterId: chapter.chapterId,
    chapterNumber: chapter.number,
    language: chapter.language,
    title: current.title,
    artworkUrl: current.artworkUrl,
    volume: chapter.volume,
    mangaType: current.payload.mangaType,
  })
  const href = getChapterHref(mangaId, chapter.chapterId)
  // The queue follow rule already opens the page when it applies.
  if (willQueueFollow(href)) return
  void import('astro:transitions/client').then(({ navigate }) => navigate(href))
}

/** The one session of this page lifetime. */
export const getMangaSession = (): MangaSession => {
  if (session) return session
  session = createMangaSession({
    source: mangaSource,
    storage: getStorage(),
    openChapter,
    syncUrl: (ref) => replaceChapterUrl(ref),
  })
  watchChapterNotice(session.store)
  return session
}
