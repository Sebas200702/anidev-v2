/**
 * Loads the languages and chapter list around the chapter on screen.
 *
 * @module domains/player/services/manga-session/context
 */
import { clientText } from '@shared/i18n/translate/client'
import type { MangaReaderEngine } from '@player/engines/manga'
import type { MangaChapterInfo } from '@player/manga-sources'
import { toNumberedChapterId } from '@manga/utils/manga-chapter-id'
import { findChapterContext, findNeighbourElsewhere } from './chapters'
import type { SessionStore } from './store'
import type { MangaSessionDeps } from './types'

/**
 * Fills `languages`, `chapters` and the neighbours of `chapterId`.
 *
 * @remarks
 * Neighbours come from the language being read, chapters without a source
 * included; only when it has none does the preferred language, then any other,
 * supply one. A chapter opened in another language because the wanted one
 * lacks it goes on in the wanted one. Ignored when the engine
 * has moved on to another chapter meanwhile. When
 * the stored language preference could not be honoured, says so in the
 * language menu's notice.
 */
export const refreshChapterContext = async (
  deps: MangaSessionDeps,
  store: SessionStore,
  engine: MangaReaderEngine | undefined,
  language: string,
  chapterId: string,
  preferred?: string
): Promise<void> => {
  const ref = engine?.getRef()
  if (!ref) return
  let languages: string[]
  let chapters: MangaChapterInfo[]
  try {
    ;[languages, chapters] = await Promise.all([
      deps.source.listLanguages(ref.mangaId),
      listOrder(deps, ref.mangaId, language),
    ])
  } catch {
    // No list: the reader keeps reading, without neighbours.
    return
  }
  if (engine?.getRef()?.chapterId !== chapterId) return
  let context = findChapterContext(chapters, chapterId)
  const missing = engine?.getUnavailableLanguage()
  if (missing && context.number !== null) {
    const wanted = await listOrder(deps, ref.mangaId, missing).catch(() => [])
    if (engine?.getRef()?.chapterId !== chapterId) return
    if (wanted[0]?.language === missing) {
      chapters = wanted
      context = findChapterContext(wanted, toNumberedChapterId(context.number))
    }
  }
  const matchedChapter = chapters.find((ch) => ch.chapterId === chapterId)
  const fallbackProviders =
    store.getState().providers.length === 0 && matchedChapter?.providers?.length
      ? { providers: [...matchedChapter.providers] }
      : {}
  store.setState({
    languages,
    chapters,
    chapterNumber: context.number,
    previous: context.previous,
    next: context.next,
    ...fallbackProviders,
  })
  await fillMissingNeighbours(deps, store, engine, {
    language,
    chapterId,
    preferred,
    languages,
    number: context.number,
    missing: { next: !context.next, previous: !context.previous },
  })
  if (missing) {
    store.setState({
      languageNotice: clientText(
        'Chapter {number} is not available in {language}.',
        { number: context.number ?? '', language: missing.toUpperCase() }
      ),
    })
  }
}

const listOrder = (
  { source }: MangaSessionDeps,
  mangaId: string,
  language: string
): Promise<MangaChapterInfo[]> =>
  source.listReadingOrder?.(mangaId, language) ??
  source.listChapters(mangaId, language)

interface MissingNeighbours {
  language: string
  chapterId: string
  preferred?: string
  languages: readonly string[]
  number: number | null
  missing: { next: boolean; previous: boolean }
}

/** Looks for the neighbours the reading language lacked in other languages. */
const fillMissingNeighbours = async (
  deps: MangaSessionDeps,
  store: SessionStore,
  engine: MangaReaderEngine | undefined,
  input: MissingNeighbours
): Promise<void> => {
  const { number, missing } = input
  const mangaId = engine?.getRef()?.mangaId
  if (number === null || !mangaId || !(missing.next || missing.previous)) return
  const others = [input.preferred, ...input.languages].filter(
    (code, at, all): code is string =>
      !!code && code !== input.language && all.indexOf(code) === at
  )
  const list = (code: string) => deps.source.listChapters(mangaId, code)
  const [next, previous] = await Promise.all([
    missing.next ? findNeighbourElsewhere(list, others, number, 'next') : null,
    missing.previous
      ? findNeighbourElsewhere(list, others, number, 'previous')
      : null,
  ])
  if (engine?.getRef()?.chapterId !== input.chapterId) return
  if (next) store.setState({ next })
  if (previous) store.setState({ previous })
}
