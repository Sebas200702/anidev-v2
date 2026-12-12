/**
 * The shell's manga session, wired to the queue, the router and storage.
 *
 * @module domains/player/services/manga-session/singleton
 * @remarks
 * Created lazily on the client (the manga engine factory calls it), so
 * importing the barrel on the server never touches `localStorage`.
 */
import { dispatch } from '@player/commands'
import { ApiMangaSource } from '@player/manga-sources'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { createMangaItem, getChapterHref } from '@player/utils/manga-item'
import { createMangaSession } from './service'
import type { MangaSession } from './service'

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
const openChapter: Parameters<typeof createMangaSession>[0]['openChapter'] = (
  chapter
) => {
  const current = selectCurrentItem(playerStore.getState())
  if (current?.kind !== 'manga') return
  const { mangaId } = current.payload
  dispatch({
    type: 'playNow',
    item: createMangaItem({
      malId: Number(mangaId),
      chapterId: chapter.chapterId,
      chapterNumber: chapter.number,
      language: chapter.language,
      title: current.title,
      artworkUrl: current.artworkUrl,
      mangaType: current.payload.mangaType,
    }),
  })
  void import('astro:transitions/client').then(({ navigate }) =>
    navigate(getChapterHref(mangaId, chapter.chapterId))
  )
}

/** The one session of this page lifetime. */
export const getMangaSession = (): MangaSession => {
  session ??= createMangaSession({
    source: mangaSource,
    storage: getStorage(),
    openChapter,
  })
  return session
}
