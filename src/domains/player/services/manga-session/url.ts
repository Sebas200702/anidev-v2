/**
 * Keeps the page URL on the chapter the reader shows.
 *
 * @module domains/player/services/manga-session/url
 */
import { parseChapterId } from '@manga/utils/manga-chapter-id'
import type { ChapterRef } from '@player/manga-sources'
import { getChapterHref } from '@player/utils/manga-item'

/** The slice of `window` the sync touches. */
export interface UrlTarget {
  location: Pick<Location, 'pathname' | 'search' | 'hash'>
  history: Pick<History, 'state' | 'replaceState'>
}

/**
 * Replaces the chapter segment of the reader URL with `ref.chapterId`.
 *
 * @remarks
 * A language pick or a chapter with no pages shows another chapter id than
 * the URL names; a reload would then open the named one. Only a reader page
 * of the same manga is rewritten, and a catalog chapter (`n12`) keeps its
 * URL. The swap is `replaceState` with the router's own state, never a
 * navigation.
 */
export const replaceChapterUrl = (
  ref: ChapterRef,
  target: UrlTarget | undefined = globalThis.window
): void => {
  if (!target) return
  const { pathname, search, hash } = target.location
  const prefix = `/manga/${ref.mangaId}/chapter/`
  if (!pathname.startsWith(prefix)) return
  const named = pathname.slice(prefix.length)
  if (named === ref.chapterId || parseChapterId(named)?.kind === 'numbered')
    return
  const href = getChapterHref(ref.mangaId, ref.chapterId)
  target.history.replaceState(target.history.state, '', href + search + hash)
}
