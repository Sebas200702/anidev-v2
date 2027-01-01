/** Specs of the TV page of a manga. */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getFull, list, listCatalog } = vi.hoisted(() => ({
  getFull: vi.fn(),
  list: vi.fn(),
  listCatalog: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@manga/services/manga-full', () => ({
  mangaFullService: { getMangaFullByMalId: getFull },
}))
vi.mock('@manga/services/manga-chapters', () => ({
  mangaChaptersService: { list, listCatalog },
}))

const { tvMangaService } = await import('@tv/services/tv-manga')
const chapter = (number: number, id: number | string = number) => ({
  id,
  number,
  title: null,
  thumbnailUrl: `/media/${id}`,
})
const load = async (page?: number) => {
  const result = await tvMangaService.getManga(1, page, 'es')
  if (result.kind !== 'ok') throw new Error(result.kind)
  return result
}

beforeEach(() => {
  getFull.mockResolvedValue({ value: { title: 'Seed' } })
  list.mockResolvedValue({
    chapters: [chapter(3), chapter(1)],
    missing: [chapter(2, 'n2')],
  })
  listCatalog.mockResolvedValue([chapter(1, 'n1')])
})

describe('tvMangaService.getManga', () => {
  it('lists the chapters in reading order, gaps included', async () => {
    const { chapters, first } = await load()
    expect(chapters.map(({ id }) => id)).toEqual(['1', 'n2', '3'])
    expect(first?.id).toBe('1')
    expect(chapters[1].thumbnailUrl).toBe('/media/n2')
    expect(list).toHaveBeenCalledWith(1, 'es')
  })

  it('falls back to the chapters the catalog knows', async () => {
    list.mockResolvedValueOnce({ chapters: [], languages: [] })
    expect((await load()).chapters[0].id).toBe('n1')
  })

  it('splits a long work and gives the last range past the end', async () => {
    const chapters = Array.from({ length: 95 }, (_, index) =>
      chapter(index + 1)
    )
    list.mockResolvedValueOnce({ chapters })
    const result = await load(9)
    expect([result.page, result.pageCount, result.total]).toEqual([3, 3, 95])
    expect(result.chapters[0].number).toBe(81)
  })

  it('tells a missing work from a failure', async () => {
    getFull.mockRejectedValueOnce({ code: 'MANGA_NOT_FOUND' })
    expect(await tvMangaService.getManga(1)).toEqual({ kind: 'not-found' })
    getFull.mockRejectedValueOnce(new Error('db'))
    await expect(tvMangaService.getManga(1)).rejects.toThrow('db')
  })
})
