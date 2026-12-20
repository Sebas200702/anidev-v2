/**
 * The page URL, the language row and the notice follow the chapter shown.
 *
 * @module domains/player/__tests__/services/manga-session/url-sync
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource, buildFixtureChapters } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'

const setup = (empty: string[]) => {
  const source = new FixtureMangaSource(
    buildFixtureChapters(),
    Object.fromEntries(empty.map((id) => [id, []]))
  )
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  const syncUrl = vi.fn()
  const session = createMangaSession({
    source,
    storage: memoryStorage(),
    openChapter: vi.fn(),
    syncUrl,
  })
  session.bind(engine)
  const load = (chapterId: string, language: string) =>
    engine.load(fixtureMangaItem('Ch', chapterId, language), {
      signal: new AbortController().signal,
    })
  return { session, syncUrl, load }
}

describe('manga session URL sync', () => {
  it('moves the URL to the chapter that replaced a pageless one', async () => {
    const { session, syncUrl, load } = setup(['en-2'])
    await load('en-2', 'en')
    expect(syncUrl).toHaveBeenLastCalledWith({
      mangaId: '1',
      chapterId: 'es-2',
      language: 'es',
    })
    expect(session.store.getState().language).toBe('es')
    await vi.waitFor(() =>
      expect(session.store.getState().languageNotice).toBe(
        'Chapter 2 is not available in EN.'
      )
    )
  })

  it('leaves the URL alone when the chapter opens as named', async () => {
    const { syncUrl, load } = setup([])
    await load('en-2', 'en')
    expect(syncUrl).toHaveBeenLastCalledWith({
      mangaId: '1',
      chapterId: 'en-2',
      language: 'en',
    })
  })

  it('follows a language pick', async () => {
    const { session, syncUrl, load } = setup([])
    await load('en-2', 'en')
    await session.controls.switchLanguage('es')
    expect(syncUrl).toHaveBeenLastCalledWith({
      mangaId: '1',
      chapterId: 'es-2',
      language: 'es',
    })
  })
})
