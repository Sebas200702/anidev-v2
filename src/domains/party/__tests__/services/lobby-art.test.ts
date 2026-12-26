import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({ search: vi.fn() }))
vi.mock('@utils/logger-util', () => ({ logger: { warn: vi.fn() } }))
vi.mock('@search/services/catalog-search', () => ({
  catalogSearchService: { searchRequest: m.search },
}))

import { loadLobbyArt } from '@party/services/lobby-art/service'

const cards: Record<string, unknown> = {
  anime: { title: 'Cowboy Bebop', imageUrl: '/media/anime/1/poster' },
  music: {
    title: 'Guren no Yumiya',
    artists: [{ name: 'Linked Horizon' }],
    coverUrl: '/media/music/2/cover?w=160',
  },
  manga: { title: 'Berserk', coverUrl: '/media/manga/3/cover' },
}

beforeEach(() => {
  m.search.mockReset()
  m.search.mockImplementation(async ({ type }) => ({
    value: { type, list: [cards[type]], total: 1 },
  }))
})

describe('loadLobbyArt', () => {
  it('takes the most popular title of each catalog, with a big image', async () => {
    const art = await loadLobbyArt()
    expect(art.anime).toEqual({
      label: 'Cowboy Bebop',
      imageUrl: '/media/anime/1/poster?w=640',
    })
    expect(art.music).toEqual({
      label: 'Guren no Yumiya · Linked Horizon',
      imageUrl: '/media/music/2/cover?w=640',
    })
    expect(art.manga?.label).toBe('Berserk')
    for (const [request] of m.search.mock.calls) {
      expect(request.params).toMatchObject({ sort: 'popularity', limit: 1 })
    }
  })

  it('leaves out a catalog that fails or is empty', async () => {
    m.search.mockImplementation(async ({ type }) => {
      if (type === 'anime') throw new Error('down')
      return { value: { type, list: [], total: 0 } }
    })
    expect(await loadLobbyArt()).toEqual({})
  })
})
