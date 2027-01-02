/**
 * Unit tests for the manga reader session: store, controls and prefs.
 *
 * @module domains/player/__tests__/services/manga-session
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource, type MangaSource } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'

const item = (chapterId = 'en-2', language = 'en') =>
  fixtureMangaItem('Frieren', chapterId, language)

const setup = async (storage = memoryStorage()) => {
  const source = new FixtureMangaSource()
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  const openChapter = vi.fn()
  const session = createMangaSession({ source, storage, openChapter })
  session.bind(engine)
  await engine.load(item(), { signal: new AbortController().signal })
  await vi.waitFor(() =>
    expect(session.store.getState().chapters).toHaveLength(3)
  )
  return { engine, session, storage, openChapter }
}

describe('manga session', () => {
  it('mirrors the engine: pages, position, languages and neighbours', async () => {
    const { session } = await setup()
    const state = session.store.getState()
    expect(state.total).toBe(8)
    expect(state.position).toBe(0)
    expect(state.language).toBe('en')
    expect(state.languages).toEqual(['en', 'es'])
    expect(state.chapterNumber).toBe(2)
    expect(state.previous?.chapterId).toBe('en-1')
    expect(state.next?.chapterId).toBe('en-3')
  })

  it('follows page turns and reports the end of the chapter', async () => {
    const { session } = await setup()
    session.controls.next()
    expect(session.store.getState().position).toBe(1)
    session.controls.seek(7)
    session.controls.next()
    expect(session.store.getState().status).toBe('ended')
    session.controls.previous()
    expect(session.store.getState().status).not.toBe('ended')
  })

  it('changes the reading layout through the engine', async () => {
    const { session, engine } = await setup()
    session.controls.setReading({ mode: 'double' })
    expect(session.store.getState().reading.mode).toBe('double')
    expect(engine.reading.state.mode).toBe('double')
  })

  it('switches language keeping the page', async () => {
    const { session } = await setup()
    session.controls.seek(4)
    await session.controls.switchLanguage('es')
    const state = session.store.getState()
    expect(state.language).toBe('es')
    expect(state.position).toBe(4)
    expect(state.chapterNumber).toBe(2)
  })

  it('stays put when the language has no such chapter', async () => {
    const { session } = await setup()
    await session.controls.switchLanguage('fr')
    expect(session.store.getState().language).toBe('en')
  })

  it('opens the neighbouring chapters through the host', async () => {
    const { session, openChapter } = await setup()
    session.controls.openNext()
    expect(openChapter).toHaveBeenCalledWith(
      expect.objectContaining({ chapterId: 'en-3' })
    )
  })

  it('opens any chapter of the list through the same host path', async () => {
    const { session, openChapter } = await setup()
    const target = session.store.getState().chapters[0]
    if (!target) throw new Error('no chapters')
    session.controls.openChapter(target)
    expect(openChapter).toHaveBeenCalledWith(target)
    expect(session.store.getState().menu).toBeNull()
  })

  it('opens the chapter list as a menu', async () => {
    const { session } = await setup()
    session.controls.setMenu('chapters')
    expect(session.store.getState().menu).toBe('chapters')
  })

  it('persists the visual settings, animation and fit', async () => {
    const { session, storage } = await setup()
    session.controls.setVisual({ nightFilter: true })
    session.controls.setAnimation('curl')
    const again = createMangaSession({
      source: new FixtureMangaSource(),
      storage,
      openChapter: vi.fn(),
    })
    expect(again.store.getState().visual.nightFilter).toBe(true)
    expect(again.store.getState().animation).toBe('curl')
  })

  it('resets the zoom when the page changes or the fit does', async () => {
    const { session } = await setup()
    session.controls.setZoom(2.5)
    session.controls.next()
    expect(session.store.getState().zoom).toBe(1)
    session.controls.setZoom(2)
    session.controls.setFit('width')
    expect(session.store.getState().zoom).toBe(1)
  })

  it('keeps the chrome and menus as ephemeral UI state', async () => {
    const { session } = await setup()
    session.controls.toggleChrome()
    expect(session.store.getState().isChromeVisible).toBe(true)
    session.controls.setMenu('language')
    expect(session.store.getState().menu).toBe('language')
    session.controls.setMenu(null)
    expect(session.store.getState().menu).toBeNull()
  })
})

describe('manga session layout persistence', () => {
  it('keeps the chosen layout for the next chapter and after a reload', async () => {
    const { session, storage } = await setup()
    session.controls.setReading({ mode: 'vertical', direction: 'ltr' })
    const again = await setup(storage)
    expect(again.session.store.getState().reading).toEqual({
      mode: 'vertical',
      direction: 'ltr',
    })
  })

  it('leaves the manga-type default alone until the reader chooses', async () => {
    const { session, storage } = await setup()
    expect(storage.getItem('anidev:manga:reader-prefs') ?? '').not.toContain(
      '"reading"'
    )
    expect(session.store.getState().reading.mode).toBe('single')
  })
})

describe('manga session layout per title', () => {
  it('remembers the layout of each manga on its own', async () => {
    const { session } = await setup()
    session.controls.setReading({ mode: 'vertical', direction: 'ltr' })
    expect(session.getTitleReading('1')).toEqual({
      mode: 'vertical',
      direction: 'ltr',
    })
    expect(session.getTitleReading('2')).toBeUndefined()
  })

  it('opens a title in the layout it remembers', async () => {
    const source = new FixtureMangaSource()
    const engine = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
      readingFor: () => ({ mode: 'horizontal', direction: 'ltr' }),
    })
    await engine.load(item(), { signal: new AbortController().signal })
    expect(engine.reading.state).toEqual({
      mode: 'horizontal',
      direction: 'ltr',
    })
  })
})

describe('manga session language persistence', () => {
  it('remembers the chosen language per manga', async () => {
    const { session } = await setup()
    await session.controls.switchLanguage('es')
    expect(session.getPreferredLanguage('1')).toBe('es')
    expect(session.getPreferredLanguage('2')).toBe('es-419')
  })

  it('survives a reload and opens the next chapter in that language', async () => {
    const { session, storage } = await setup()
    await session.controls.switchLanguage('es')
    const source = new FixtureMangaSource()
    const again = createMangaSession({
      source,
      storage,
      openChapter: vi.fn(),
    })
    const engine = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
      preferredLanguage: again.getPreferredLanguage,
    })
    again.bind(engine)
    await engine.load(
      { ...item('en-3'), origin: 'auto' },
      { signal: new AbortController().signal }
    )
    await vi.waitFor(() =>
      expect(again.store.getState().chapters).toHaveLength(3)
    )
    expect(again.store.getState().language).toBe('es')
    expect(engine.getRef()?.chapterId).toBe('es-3')
  })

  it('shows the missing-language notice when the chapter has no such language', async () => {
    const { session, storage } = await setup()
    await session.controls.switchLanguage('es')
    const source = new FixtureMangaSource(
      [
        {
          chapterId: 'en-9',
          number: 9,
          language: 'en',
          title: null,
          pageCount: 8,
        },
      ],
      {}
    )
    const again = createMangaSession({ source, storage, openChapter: vi.fn() })
    const engine = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
      preferredLanguage: again.getPreferredLanguage,
    })
    again.bind(engine)
    await engine.load(
      { ...item('en-9'), origin: 'auto' },
      { signal: new AbortController().signal }
    )
    await vi.waitFor(() =>
      expect(again.store.getState().languageNotice).toBe(
        'Chapter 9 is not available in ES.'
      )
    )
    expect(again.store.getState().language).toBe('en')
  })

  it('switches servers keeping the page and reports failure without changing server', async () => {
    const source: MangaSource = new FixtureMangaSource()
    const baseGetPages = source.getPages.bind(source)
    let activeProvider: string | null = 'manhwaweb'
    source.getPages = async (ref, signal, provider) => {
      if (provider === 'broken') return []
      activeProvider = provider ?? 'manhwaweb'
      const pages = await baseGetPages(ref, signal)
      return pages.map((page) => ({
        ...page,
        url: `${page.url}?srv=${activeProvider}`,
      }))
    }
    source.getChapterProviderInfo = () => ({
      provider: activeProvider,
      providers: ['manhwaweb', 'olympus', 'broken'],
    })

    const engine = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
    })
    const session = createMangaSession({
      source,
      storage: memoryStorage(),
      openChapter: vi.fn(),
    })
    session.bind(engine)
    await engine.load(item(), { signal: new AbortController().signal })
    await vi.waitFor(() =>
      expect(session.store.getState().providers).toEqual([
        'manhwaweb',
        'olympus',
        'broken',
      ])
    )
    session.controls.seek(3)

    await session.controls.switchProvider('olympus')
    expect(session.store.getState().provider).toBe('olympus')
    expect(session.store.getState().position).toBe(3)
    expect(session.store.getState().serverNotice).toBeNull()
    expect(session.store.getState().pages[0]?.url).toContain('srv=olympus')

    await session.controls.switchProvider('broken')
    expect(session.store.getState().provider).toBe('olympus')
    expect(session.store.getState().serverNotice).toBe(
      'This server could not load the chapter. Try another one.'
    )
  })
})
