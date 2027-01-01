/**
 * What the end card knows when the list failed or the language was wrong.
 *
 * @module domains/player/__tests__/services/manga-session/end-context
 */
import { MangaReaderEngine } from '@player/engines/manga'
import {
  type ChapterRef,
  FixtureMangaSource,
  type MangaChapterInfo,
} from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'
import { GatedMangaSource } from '@player/__tests__/helpers/manga-gated-source'

/** Like the API: the pages answer says which language the id belongs to. */
class NamingSource extends GatedMangaSource {
  getStoredRef(ref: ChapterRef): ChapterRef {
    return { ...ref, language: ref.chapterId.split('-')[0] ?? '' }
  }
}

const info = (chapterId: string, number: number, language: string) => ({
  chapterId,
  number,
  language,
  title: null,
  pageCount: 4,
})

/** `es` has no chapter 2; the server opens `n2` from `en`. */
class GapSource extends FixtureMangaSource {
  constructor() {
    super(
      [1, 2, 3].flatMap((n) => [info(`1${n}`, n, 'en'), info(`2${n}`, n, 'es')])
    )
  }
  override async listChapters(mangaId: string, language: string) {
    const list = await super.listChapters(mangaId, language)
    return list.filter(({ chapterId }) => chapterId !== '22')
  }
  async listReadingOrder(mangaId: string, language: string) {
    const list: MangaChapterInfo[] = await this.listChapters(mangaId, language)
    return language === 'es' ? [...list, info('n2', 2, 'es')] : list
  }
  override getPages(ref: ChapterRef) {
    return super.getPages(
      ref.chapterId === 'n2' ? { ...ref, chapterId: '12' } : ref
    )
  }
  getStoredRef(ref: ChapterRef): ChapterRef | undefined {
    return ref.chapterId === 'n2'
      ? { ...ref, chapterId: '12', language: 'en' }
      : undefined
  }
}

const open = async (
  source: FixtureMangaSource,
  id: string,
  language: string
) => {
  const storage = memoryStorage()
  storage.setItem('anidev:manga:language:1', 'es')
  const engine = new MangaReaderEngine({
    source,
    preloadImage: () => () => {},
    preferredLanguage: () => 'es',
  })
  const session = createMangaSession({
    source,
    storage,
    openChapter: vi.fn(),
  })
  session.bind(engine)
  await engine.load(fixtureMangaItem('Frieren', id, language), {
    signal: new AbortController().signal,
  })
  return session
}

describe('manga session at the end of a chapter', () => {
  it('finds the next chapter when the item names another language', async () => {
    const session = await open(new NamingSource(), 'es-1', 'en')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('es-2')
    )
    expect(session.store.getState().language).toBe('es')
  })

  it('asks for the list again when it had failed', async () => {
    const source = new GatedMangaSource()
    source.isChapterListDown = true
    const session = await open(source, 'en-1', 'en')
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(session.store.getState().chapterNumber).toBeNull()
    source.isChapterListDown = false
    session.controls.seek(session.store.getState().total - 1)
    session.controls.next()
    expect(session.store.getState().status).toBe('ended')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('en-2')
    )
  })

  it('offers the chapter the language has no source for, not the one after', async () => {
    const session = await open(new GapSource(), '21', 'es')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('n2')
    )
  })

  it('says it opened in another language and goes on in the wanted one', async () => {
    const session = await open(new GapSource(), 'n2', 'es')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('23')
    )
    expect(session.store.getState().language).toBe('en')
    expect(session.store.getState().languageNotice).toBe(
      'Chapter 2 is not available in ES.'
    )
  })
})
