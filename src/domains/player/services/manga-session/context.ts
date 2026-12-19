/**
 * Loads the languages and chapter list around the chapter on screen.
 *
 * @module domains/player/services/manga-session/context
 */
import type { MangaReaderEngine } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import { findChapterContext } from './chapters'
import type { SessionStore } from './store'
import type { MangaSessionDeps } from './types'

/**
 * Fills `languages`, `chapters` and the neighbours of `chapterId`.
 *
 * @remarks
 * Ignored when the engine has moved on to another chapter meanwhile. When
 * the stored language preference could not be honoured, says so in the
 * language menu's notice.
 */
export const refreshChapterContext = async (
  deps: MangaSessionDeps,
  store: SessionStore,
  engine: MangaReaderEngine | undefined,
  language: string,
  chapterId: string
): Promise<void> => {
  const ref = engine?.getRef()
  if (!ref) return
  let languages: string[]
  let chapters: MangaChapterInfo[]
  try {
    ;[languages, chapters] = await Promise.all([
      deps.source.listLanguages(ref.mangaId),
      deps.source.listChapters(ref.mangaId, language),
    ])
  } catch {
    // No list: the reader keeps reading, without neighbours.
    return
  }
  if (engine?.getRef()?.chapterId !== chapterId) return
  const context = findChapterContext(chapters, chapterId)
  store.setState({
    languages,
    chapters,
    chapterNumber: context.number,
    previous: context.previous,
    next: context.next,
  })
  const missing = engine?.getUnavailableLanguage()
  if (missing) {
    store.setState({
      languageNotice: `Chapter ${context.number ?? ''} is not available in ${missing.toUpperCase()}.`,
    })
  }
}
