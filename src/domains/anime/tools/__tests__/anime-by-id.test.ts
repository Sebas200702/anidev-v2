import { beforeEach, describe, expect, it, vi } from 'vitest'
import { animeByIdTool } from '@anime/tools'
import { DomainError } from '@shared/errors/domain-error'

const getAnimeDetails = vi.hoisted(() => vi.fn())
vi.mock('@anime/services/anime', () => ({
  animeService: { getAnimeDetails },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const read = async (input: unknown) =>
  JSON.parse((await animeByIdTool.call(input)).split('\n')[1])

beforeEach(() => {
  getAnimeDetails.mockReset()
})

describe('anime_by_id', () => {
  it('answers the facts of the details service only', async () => {
    getAnimeDetails.mockResolvedValue({
      isStale: false,
      value: {
        malId: 1,
        title: 'Cowboy Bebop',
        year: 0,
        status: 'Unknown',
        genres: ['Action'],
        themes: [],
        demographics: [],
        synopsis: 'No synopsis available.',
        imageUrl: 'https://x.test/a.webp',
        url: 'https://x.test/anime/1',
        shareText: 'Check out',
      },
    })
    expect(await read({ id: 1 })).toEqual({
      malId: 1,
      title: 'Cowboy Bebop',
      year: null,
      status: null,
      genres: ['Action'],
      themes: [],
      demographics: [],
      synopsis: null,
    })
    expect(getAnimeDetails).toHaveBeenCalledWith(1)
  })

  it('answers not-found for an entry the parental floor hides', async () => {
    getAnimeDetails.mockRejectedValue(new DomainError('ANIME_NOT_FOUND', 'x'))
    expect(await read({ id: 2 })).toEqual({ error: 'not-found' })
  })
})
