import { describe, expect, it, vi } from 'vitest'
import { ApiMangaSource } from '@player/manga-sources'

const envelope = (data: unknown) =>
  new Response(JSON.stringify({ data, status: 200 }), { status: 200 })

const chapter = (id: number, number: number, language = 'en') => ({
  id,
  number,
  language,
  title: null,
  pageCount: 10,
  providers: [] as string[],
})

const chaptersState = (pending: boolean, chapters = [chapter(2, 2)]) => ({
  chapters,
  languages: [{ language: 'en', count: chapters.length }],
  pending,
})

const make = (fetchFn: typeof fetch) =>
  new ApiMangaSource({
    fetch: fetchFn,
    sleep: async () => {},
    pendingMaxRetries: 2,
  })

const ref = { mangaId: '13', chapterId: '42', language: 'en' }

describe('ApiMangaSource', () => {
  it('lists chapters ordered by number with string ids', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(
        envelope(chaptersState(false, [chapter(9, 2), chapter(8, 1)]))
      )
    const chapters = await make(fetchFn).listChapters('13', 'es-419')
    expect(fetchFn).toHaveBeenCalledWith('/api/manga/13/chapters?lang=es-419')
    expect(chapters.map((c) => [c.chapterId, c.number])).toEqual([
      ['8', 1],
      ['9', 2],
    ])
  })

  it('quietly asks again while pending, then returns what it has', async () => {
    const fetchFn = vi.fn().mockImplementation(async () => {
      return envelope(chaptersState(true))
    })
    const chapters = await make(fetchFn).listChapters('13', 'en')
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(chapters).toHaveLength(1)
  })

  it('lists the languages the server reports', async () => {
    const fetchFn = vi.fn().mockResolvedValue(envelope(chaptersState(false)))
    expect(await make(fetchFn).listLanguages('13')).toEqual(['en'])
  })

  it('resolves pages sorted by index', async () => {
    const pages = [
      { index: 1, url: '/api/manga/image/b' },
      { index: 0, url: '/api/manga/image/a' },
    ]
    const fetchFn = vi
      .fn()
      .mockResolvedValue(envelope({ provider: 'x', pages }))
    const result = await make(fetchFn).getPages(ref)
    expect(fetchFn).toHaveBeenCalledWith('/api/manga/13/chapters/42/pages')
    expect(result.map((p) => p.index)).toEqual([0, 1])
  })

  it('remembers the stored chapter behind a numbered one', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      envelope({
        chapter: { id: 77, number: 3, language: 'es' },
        provider: 'x',
        pages: [{ index: 0, url: '/a' }],
      })
    )
    const source = make(fetchFn)
    const numbered = { mangaId: '13', chapterId: 'n3', language: 'en' }
    expect(source.getStoredRef(numbered)).toBeUndefined()
    await source.getPages(numbered)
    expect(fetchFn).toHaveBeenCalledWith(
      '/api/manga/13/chapters/n3/pages?lang=en'
    )
    expect(source.getStoredRef(numbered)).toEqual({
      mangaId: '13',
      chapterId: '77',
      language: 'es',
    })
  })

  it('remembers the real language of a stored chapter', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      envelope({
        chapter: { id: 42, number: 3, language: 'es-419' },
        provider: 'x',
        pages: [{ index: 0, url: '/a' }],
      })
    )
    const source = make(fetchFn)
    await source.getPages(ref)
    expect(source.getStoredRef(ref)?.language).toBe('es-419')
  })

  it('adds to the reading order the chapters with no source', async () => {
    const state = {
      ...chaptersState(false, [chapter(1, 1), chapter(3, 3)]),
      missing: [{ id: 'n2', number: 2, title: null }],
    }
    const source = make(vi.fn().mockImplementation(async () => envelope(state)))
    const order = await source.listReadingOrder('13', 'en')
    expect(order.map((c) => [c.chapterId, c.language])).toEqual([
      ['1', 'en'],
      ['n2', 'en'],
      ['3', 'en'],
    ])
    expect(await source.listChapters('13', 'en')).toHaveLength(2)
  })

  it('returns empty lists, never errors, on empty pages, failures and junk', async () => {
    const empty = vi
      .fn()
      .mockResolvedValue(envelope({ provider: null, pages: [] }))
    const down = vi.fn().mockRejectedValue(new Error('offline'))
    const junk = vi.fn().mockResolvedValue(envelope({ nope: true }))
    expect(await make(empty).getPages(ref)).toEqual([])
    expect(await make(down).getPages(ref)).toEqual([])
    expect(await make(down).listChapters('13', 'en')).toEqual([])
    expect(await make(junk).listLanguages('13')).toEqual([])
  })

  it('maps format text paragraphs to MangaPage items with empty url', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      envelope({
        chapter: { id: 42, number: 1, language: 'en' },
        provider: 'freewebnovel',
        format: 'text',
        pages: [],
        text: ['Line one.', 'Line two.'],
      })
    )
    const result = await make(fetchFn).getPages(ref)
    expect(result).toEqual([
      { index: 0, url: '', text: 'Line one.' },
      { index: 1, url: '', text: 'Line two.' },
    ])
  })

  it('sends provider query param, records provider info, and preserves chapter providers', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(
      envelope({
        chapter: { id: 42, number: 1, language: 'es' },
        provider: 'olympus',
        providers: ['manhwaweb', 'olympus'],
        pages: [{ index: 0, url: '/api/manga/image/tok' }],
      })
    )
    const source = make(fetchFn)
    await source.getPages(ref, undefined, 'olympus')
    expect(fetchFn).toHaveBeenCalledWith(
      '/api/manga/13/chapters/42/pages?provider=olympus'
    )
    expect(source.getChapterProviderInfo(ref)).toEqual({
      provider: 'olympus',
      providers: ['manhwaweb', 'olympus'],
    })

    const listFetch = vi
      .fn()
      .mockResolvedValueOnce(
        envelope(
          chaptersState(false, [
            { ...chapter(42, 1, 'es'), providers: ['manhwaweb', 'olympus'] },
          ])
        )
      )
    const chapters = await make(listFetch).listChapters('13', 'es')
    expect(chapters[0]?.providers).toEqual(['manhwaweb', 'olympus'])
  })
})
