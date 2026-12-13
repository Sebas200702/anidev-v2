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
  providers: [],
})

const chaptersState = (pending: boolean, chapters = [chapter(2, 2)]) => ({
  chapters,
  languages: [{ language: 'en', count: chapters.length }],
  pending,
})

let clock = 0
const make = (fetchFn: typeof fetch) =>
  new ApiMangaSource({
    fetch: fetchFn,
    sleep: async (ms) => {
      clock += ms
    },
    now: () => clock,
    pollDeadlineMs: 10_000,
  })

const ref = { mangaId: '13', chapterId: '42', language: 'en' }

describe('ApiMangaSource', () => {
  it('lists chapters ordered by number with string ids', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(
        envelope(
          chaptersState(false, [
            chapter(9, 2, 'es-419'),
            chapter(8, 1, 'es-419'),
          ])
        )
      )
    const chapters = await make(fetchFn).listChapters('13', 'es-419')
    expect(fetchFn).toHaveBeenCalledWith('/api/manga/13/chapters?lang=es-419')
    expect(chapters.map((c) => [c.chapterId, c.number])).toEqual([
      ['8', 1],
      ['9', 2],
    ])
  })

  it('asks again with backoff while the language is pending, then lists it', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(envelope({ ...chaptersState(true, []) }))
      .mockResolvedValueOnce(envelope({ ...chaptersState(true, []) }))
      .mockResolvedValue(envelope(chaptersState(false, [chapter(5, 1, 'es')])))
    const chapters = await make(fetchFn).listChapters('13', 'es')
    expect(fetchFn).toHaveBeenCalledTimes(3)
    expect(chapters.map((c) => c.chapterId)).toEqual(['5'])
  })

  it('gives up empty at the deadline while still pending', async () => {
    const fetchFn = vi
      .fn()
      .mockImplementation(async () => envelope(chaptersState(true, [])))
    expect(await make(fetchFn).listChapters('13', 'es')).toEqual([])
  })

  it('never passes the fallback language off as the asked one', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(envelope(chaptersState(false, [chapter(2, 2, 'en')])))
    expect(await make(fetchFn).listChapters('13', 'es')).toEqual([])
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

  it('asks a chapter whose pages came back empty once more', async () => {
    const pages = [{ index: 0, url: '/api/manga/image/a' }]
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(envelope({ provider: null, pages: [] }))
      .mockResolvedValueOnce(envelope({ provider: 'x', pages }))
    expect(await make(fetchFn).getPages(ref)).toHaveLength(1)
    expect(fetchFn).toHaveBeenCalledTimes(2)
  })

  it('returns empty lists, never errors, on empty pages, failures and junk', async () => {
    const empty = vi
      .fn()
      .mockResolvedValue(envelope({ provider: null, pages: [] }))
    const down = vi.fn().mockRejectedValue(new Error('offline'))
    const junk = vi.fn().mockResolvedValue(envelope({ nope: true }))
    expect(await make(empty).getPages(ref)).toEqual([])
    expect(empty).toHaveBeenCalledTimes(2)
    expect(await make(down).getPages(ref)).toEqual([])
    expect(await make(down).listChapters('13', 'en')).toEqual([])
    expect(await make(junk).listLanguages('13')).toEqual([])
  })
})
