/**
 * Next/previous chapter of the reader session across languages.
 *
 * @module domains/player/__tests__/services/manga-session/neighbours
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import type { MangaChapterInfo } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import { pickNextChaptersToEnqueue } from '@player/utils/next-chapter'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'

const info = (chapterId: string, number: number, language: string) => ({
  chapterId,
  number,
  language,
  title: null,
  pageCount: 4,
})

// en has 93 and 94 (ids 10, 14); es-419 has 93, 94 and 95 (ids 9, 12, 13).
const chapters = [
  info('10', 93, 'en'),
  info('14', 94, 'en'),
  info('9', 93, 'es-419'),
  info('12', 94, 'es-419'),
  info('13', 95, 'es-419'),
  info('20', 96, 'es-419'),
]

const read = async (chapterId: string, language: string, preferred: string) => {
  const storage = memoryStorage()
  storage.setItem(`anidev:manga:language:1`, preferred)
  const source = new FixtureMangaSource(chapters)
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  const session = createMangaSession({ source, storage, openChapter: vi.fn() })
  session.bind(engine)
  await engine.load(fixtureMangaItem('Manga', chapterId, language), {
    signal: new AbortController().signal,
  })
  return session
}

describe('session neighbours', () => {
  it('end-card next is the chapter the queue enqueues, in the reading language', async () => {
    const session = await read('10', 'en', 'es-419')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('14')
    )
    const current = fixtureMangaItem('Manga', '10', 'en')
    const queued = pickNextChaptersToEnqueue({
      current,
      chapters: chapters as MangaChapterInfo[],
      queuedResourceIds: [],
    })
    expect(queued[0]?.payload.chapterId).toBe('14')
    expect(session.store.getState().language).toBe('en')
  })

  it('keeps the preferred language neighbour when it reads that language', async () => {
    const session = await read('9', 'es-419', 'es-419')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('12')
    )
  })

  it('falls back to the preferred language when the read one has no next', async () => {
    const session = await read('14', 'en', 'es-419')
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('13')
    )
    expect(session.store.getState().previous?.chapterId).toBe('10')
  })
})
