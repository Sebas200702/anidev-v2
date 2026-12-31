import { beforeEach, describe, expect, it, vi } from 'vitest'
import { m } from './search-catalog-doubles'
import {
  animeDetails,
  ask,
  found,
  profile,
  reset,
} from './search-catalog-support'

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

  /** Entry 1 answers, entry 3 never does, entry 4 waits its turn. */
  const hangsOn3 =
    (answer: (id: number) => Promise<unknown>) => (id: number) =>
      id === 3 ? new Promise(() => {}) : answer(id)

  const askUntilDeadline = async (catalog: string) => {
    vi.useFakeTimers()
    const answer = ask(catalog)
    await vi.advanceTimersByTimeAsync(8_000)
    vi.useRealTimers()
    return answer
  }

  it('returns the staff checked before the deadline', async () => {
    m.person.mockImplementation(hangsOn3(profile))
    const person = { name: 'W', kind: 'staff', birthday: null }
    found('staff', ...[1, 3, 4].map((malId) => ({ ...person, malId })))
    const { list } = await askUntilDeadline('staff')
    expect(list.map(({ id }: { id: number }) => id)).toEqual([1])
    expect(m.person).toHaveBeenCalledTimes(2)
  })

  it('names no anime it could not check before the deadline', async () => {
    m.anime.mockImplementation(hangsOn3(animeDetails))
    const songs = [1, 3, 4].map((malId) => ({
      ...song,
      id: malId,
      anime: { malId, title: `Work ${malId}` },
    }))
    found('music', ...songs)
    const { list } = await askUntilDeadline('music')
    expect(list.map(({ work }: { work?: string }) => work)).toEqual([
      'Work 1',
      undefined,
      undefined,
    ])
    expect(m.anime).toHaveBeenCalledTimes(2)
  })
})
