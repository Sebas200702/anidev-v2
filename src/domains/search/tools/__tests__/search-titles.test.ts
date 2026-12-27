import { beforeEach, describe, expect, it, vi } from 'vitest'
import { searchTitlesTool } from '@search/tools'

const search = vi.hoisted(() => vi.fn())
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { search },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const read = async (input: unknown) =>
  JSON.parse((await searchTitlesTool.call(input)).split('\n')[1])

beforeEach(() => {
  search.mockReset()
})

describe('search_titles', () => {
  it('asks the catalog search for one short page', async () => {
    search.mockResolvedValue({
      value: {
        type: 'anime',
        total: 40,
        list: [
          {
            malId: 1,
            title: 'Cowboy Bebop',
            titleEnglish: null,
            type: 'TV',
            year: 1998,
            imageUrl: 'https://x.test/a.webp',
          },
        ],
      },
    })
    expect(await read({ query: 'bebop', catalog: 'anime' })).toEqual({
      total: 40,
      list: [
        {
          malId: 1,
          title: 'Cowboy Bebop',
          titleEnglish: null,
          type: 'TV',
          year: 1998,
        },
      ],
    })
    expect(search).toHaveBeenCalledWith({
      q: 'bebop',
      type: 'anime',
      page: 1,
      limit: 5,
    })
  })

  it.each([
    { query: 'be', catalog: 'anime' },
    { query: 'bebop', catalog: 'music' },
    { query: 'bebop', catalog: 'anime', limit: 500 },
    { query: 'x'.repeat(101), catalog: 'manga' },
  ])('refuses %o', async (input) => {
    expect(await read(input)).toEqual({ error: 'invalid-input' })
    expect(search).not.toHaveBeenCalled()
  })
})
