import { afterEach, describe, expect, it, vi } from 'vitest'
import { groupKeys } from '@user/components/onboarding-favorites/helpers'
import { searchFavorites } from '@user/components/onboarding-favorites/search'

afterEach(() => vi.unstubAllGlobals())

it('splits the picked keys into the list each one is saved in', () => {
  expect(groupKeys(['anime:1', 'music:7', 'anime:5'])).toEqual({
    anime: [1, 5],
    manga: [],
    music: [7],
  })
})

describe('searchFavorites', () => {
  const { signal } = new AbortController()

  it('asks for the open tab and returns items', async () => {
    const card = {
      id: 7,
      title: 'Tank!',
      coverUrl: '/media/music/7/cover',
      artists: [],
      anime: null,
    }
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ data: [card] }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const items = await searchFavorites('music', 'tank & co', signal)
    expect(items.map(({ key }) => key)).toEqual(['music:7'])
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      '/api/search?q=tank+%26+co&type=music&limit=24'
    )
  })

  it('throws when the search fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    await expect(searchFavorites('anime', 'x', signal)).rejects.toThrow()
  })
})
