import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  getCardLine,
  groupKeys,
} from '@user/components/onboarding-favorites/helpers'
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

describe('FavoriteCard title language attributes', () => {
  const favoriteCard = readFileSync(
    resolve(
      process.cwd(),
      'src/domains/user/components/onboarding-favorites/favorite-card.astro'
    ),
    'utf8'
  )

  it('emits data-title-en and data-title-ja on the card title element', () => {
    expect(favoriteCard).toMatch(
      /data-card-title[\s\S]*?data-title-en=\{item\?\.titleEnglish \|\| undefined\}/
    )
    expect(favoriteCard).toMatch(
      /data-card-title[\s\S]*?data-title-ja=\{item\?\.titleJapanese \|\| undefined\}/
    )
  })
})

describe('getCardLine', () => {
  it('shows the performers of a song', () => {
    expect(getCardLine({ artist: 'Yui', meta: 'Fullmetal' })).toBe('Yui')
  })

  it('drops the episode or chapter count of a work', () => {
    expect(getCardLine({ artist: '', meta: 'TV · 2023 · 28 EP' })).toBe(
      'TV · 2023'
    )
    expect(getCardLine({ artist: '', meta: 'Manga · 1989 · 380 CH' })).toBe(
      'Manga · 1989'
    )
  })
})
