import { beforeEach, describe, expect, it, vi } from 'vitest'
import { m } from './search-catalog-doubles'
import { ask, found, reset } from './search-catalog-support'

vi.mock('@search/services/catalog-search', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { catalogSearchService: { search: m.search } }
})
vi.mock('@anime/services/anime', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { animeService: { getAnimeDetails: m.anime } }
})
vi.mock('@people/services/person', async () => {
  const { m } = await import('./search-catalog-doubles')
  return { personService: { getProfile: m.person, getMusic: m.music } }
})
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

beforeEach(() => {
  reset()
})

describe('search_catalog parental floor', () => {
  const song = {
    id: 7,
    title: 'Tank!',
    type: 'opening',
    artists: [{ id: 3, name: 'Seatbelts' }, { name: 'Unknown Artist' }],
    audioUrl: 'https://x.test/a.mp3',
  }

  it('leaves out an adult anime of a song', async () => {
    found('music', {
      ...song,
      title: 'Unknown Title',
      type: 'unknown',
      anime: { malId: 9, title: 'Adult Work' },
    })
    expect((await ask('music')).list).toEqual([
      { id: 7, name: null, type: null, artists: ['Seatbelts'] },
    ])
  })

  it('hides staff with nothing outside adult entries, and the total', async () => {
    const person = { birthday: '1965-05-24', kind: 'staff', voiceRoles: 0 }
    found(
      'staff',
      { ...person, malId: 1, name: 'Watanabe' },
      { ...person, malId: 2, name: 'Hidden' }
    )
    expect(await ask('staff')).toEqual({
      list: [
        { id: 1, name: 'Watanabe', role: 'staff', birthday: '1965-05-24' },
      ],
    })
  })

  it('hides a person it cannot check', async () => {
    m.person.mockRejectedValue(new Error('down'))
    found('staff', { malId: 1, name: 'W', kind: 'staff', birthday: null })
    expect(await ask('staff')).toEqual({ list: [] })
  })
})
