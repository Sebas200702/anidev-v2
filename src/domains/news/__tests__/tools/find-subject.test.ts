import { beforeEach, describe, expect, it, vi } from 'vitest'
import { findSubject, findSubjectTool } from '@news/tools'

const fake = vi.hoisted(() => ({
  lookup: vi.fn(),
  search: vi.fn(),
  staff: vi.fn(),
  full: vi.fn(),
  context: vi.fn(),
  manga: vi.fn(),
  profile: vi.fn(),
  credits: vi.fn(),
  voices: vi.fn(),
}))
vi.mock('@config/env', () => ({ env: {} }))
vi.mock('@news/services/subject-lookup', () => ({ findSubject: fake.lookup }))
vi.mock('@search/tools', () => ({ searchCatalogTool: { call: fake.search } }))
vi.mock('@people/tools', () => ({ staffByIdTool: { call: fake.staff } }))
vi.mock('@anime/services/anime-full', () => ({
  animeFullService: { getAnimeFullByMalId: fake.full },
}))
vi.mock('@news/services/story-context', () => ({ storyContext: fake.context }))
vi.mock('@manga/services/manga-detail', () => ({
  mangaDetailsService: { getMangaDetails: fake.manga },
}))
vi.mock('@anime/services/anime-characters', () => ({
  animeCharacterService: {},
}))
vi.mock('@anime/services/anime-staff', () => ({ animeStaffService: {} }))
vi.mock('@manga/services/manga-page', () => ({ mangaPageService: {} }))
vi.mock('@people/services/character', () => ({ characterService: {} }))
vi.mock('@people/services/person', () => ({
  personService: {
    getProfile: fake.profile,
    getCredits: fake.credits,
    getVoices: fake.voices,
  },
}))

const block = (value: object) => `<data>\n${JSON.stringify(value)}\n</data>`
const lines = (answer: string) => answer.split('\n').slice(1, -1)
const hino = {
  type: 'staff',
  id: 4735,
  name: 'Hino, Hideshi',
  year: 1946,
  match: 'possible',
}
const page = (list: object[]) => ({ value: { list, total: list.length } })

beforeEach(() => {
  vi.resetAllMocks()
  fake.lookup.mockResolvedValue([])
  fake.search.mockResolvedValue(block({ list: [] }))
  fake.staff.mockResolvedValue(block({ malId: 4735 }))
  fake.credits.mockResolvedValue(page([]))
  fake.voices.mockResolvedValue(page([]))
})

describe('find_subject', () => {
  it('writes the name as read, sure when a birth year backs the only one', async () => {
    fake.lookup.mockResolvedValue([hino])
    const answer = await findSubjectTool.call({
      name: 'Hideshi Hino',
      kind: 'person',
      hints: ['born 1946'],
    })
    expect(lines(answer)).toEqual(['sure staff 4735 Hideshi Hino (born 1946)'])
  })

  it('stays possible with two of the name or with no second fact', async () => {
    fake.lookup.mockResolvedValue([hino, { ...hino, id: 2 }])
    const two = await findSubject({
      name: 'Hideshi Hino',
      kind: 'person',
      hints: ['1946'],
    })
    expect(two.map(({ match }) => match)).toEqual(['possible', 'possible'])
    fake.lookup.mockResolvedValue([hino])
    const [alone] = await findSubject({ name: 'Hideshi Hino', kind: 'person' })
    expect(alone.match).toBe('possible')
  })

  it('passes hints that are no year as known works', async () => {
    await findSubject({
      name: 'Hideshi Hino',
      kind: 'person',
      hints: ['Jigokuhen', 'born 1946'],
    })
    expect(fake.lookup.mock.calls[0][0].hints).toMatchObject({
      knownFor: ['Jigokuhen'],
    })
  })

  it('passes the death date and age the hints give', async () => {
    await findSubject({
      name: 'Hideshi Hino',
      kind: 'person',
      hints: ['died 2026-12-21', 'age 80'],
    })
    expect(fake.lookup.mock.calls[0][0].hints).toEqual({
      died: '2026-12-21',
      age: 80,
      knownFor: [],
    })
  })

  it('splits a joined title when nothing has it', async () => {
    fake.lookup.mockResolvedValueOnce([]).mockResolvedValueOnce([
      {
        type: 'anime',
        id: 7,
        name: 'Moon Fox',
        year: null,
        match: 'possible',
      },
    ])
    const [found] = await findSubject({ name: 'MoonFox', kind: 'work' })
    expect(found.id).toBe(7)
    expect(fake.lookup.mock.calls[1][0].name).toBe('Moon Fox')
  })

  it('asks the one lookup for characters too without a kind', async () => {
    await findSubject({ name: 'Rin Aoi', hints: ['Night Bus'] })
    expect(fake.lookup.mock.calls.map(([query]) => query.kind)).toEqual([
      undefined,
      'character',
    ])
  })
})
