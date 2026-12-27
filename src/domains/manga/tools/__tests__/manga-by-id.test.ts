import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mangaByIdTool } from '@manga/tools'
import { DomainError } from '@shared/errors/domain-error'

const getMangaDetails = vi.hoisted(() => vi.fn())
vi.mock('@manga/services/manga-detail', () => ({
  mangaDetailsService: { getMangaDetails },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const read = async (input: unknown) =>
  JSON.parse((await mangaByIdTool.call(input)).split('\n')[1])

const facts = {
  malId: 2,
  title: 'Berserk',
  titleEnglish: null,
  titleJapanese: null,
  type: 'Manga',
  status: 'Publishing',
  year: 1989,
  chapters: null,
  volumes: null,
  score: 9.4,
  synopsis: 'Guts.',
  genres: ['Action'],
  themes: [],
  demographics: ['Seinen'],
}

beforeEach(() => {
  getMangaDetails.mockReset()
})

describe('manga_by_id', () => {
  it('answers the facts of the details service only', async () => {
    getMangaDetails.mockResolvedValue({
      isStale: false,
      value: {
        ...facts,
        characters: [{ name: 'Guts' }],
        externalLinks: [{ url: 'https://x.test' }],
        imageUrl: 'https://x.test/a.webp',
      },
    })
    expect(await read({ id: 2 })).toEqual(facts)
    expect(getMangaDetails).toHaveBeenCalledWith(2)
  })

  it('reads zero chapters, volumes and year as unknown', async () => {
    getMangaDetails.mockResolvedValue({
      value: { ...facts, chapters: 0, volumes: 0, year: 0, score: 0 },
    })
    expect(await read({ id: 2 })).toMatchObject({
      chapters: null,
      volumes: null,
      year: null,
      score: 0,
    })
  })

  it('answers not-found for an entry the parental floor hides', async () => {
    getMangaDetails.mockRejectedValue(new DomainError('MANGA_NOT_FOUND', 'x'))
    expect(await read({ id: 3 })).toEqual({ error: 'not-found' })
  })
})
