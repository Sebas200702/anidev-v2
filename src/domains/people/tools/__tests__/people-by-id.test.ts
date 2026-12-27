import { describe, expect, it, vi } from 'vitest'
import { characterByIdTool, staffByIdTool } from '@people/tools'

const service = vi.hoisted(() => ({
  character: vi.fn(),
  person: vi.fn(),
  music: vi.fn(),
}))
vi.mock('@people/services/character', () => ({
  characterService: { getProfile: service.character },
}))
vi.mock('@people/services/person', () => ({
  personService: { getProfile: service.person, getMusic: service.music },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const read = (block: string) => JSON.parse(block.split('\n')[1])
const extra = { imageUrl: 'https://x.test/a.webp', favorites: 3 }

const counts = (animeCredits: number, music = 0) => ({
  voices: 0,
  animeCredits,
  mangaCredits: 0,
  music,
})
const person = (of: ReturnType<typeof counts>) => ({
  value: {
    malId: 3,
    name: 'X',
    givenName: null,
    familyName: null,
    birthday: null,
    gender: null,
    about: null,
    counts: of,
  },
})

describe('staff parental floor', () => {
  it('hides a person with no credit the floor lets through', async () => {
    // Music counts include adult themes: only the filtered list is trusted.
    service.person.mockResolvedValue(person(counts(0, 4)))
    service.music.mockResolvedValue({ value: { list: [], total: 0 } })
    expect(read(await staffByIdTool.call({ id: 3 }))).toEqual({
      error: 'not-found',
    })
    expect(service.music).toHaveBeenCalledWith(3, { page: 1, limit: 1 })
  })

  it('shows a singer with a theme the floor lets through', async () => {
    service.person.mockResolvedValue(person(counts(0, 4)))
    service.music.mockResolvedValue({ value: { list: [], total: 1 } })
    expect(read(await staffByIdTool.call({ id: 3 }))).toMatchObject({
      malId: 3,
    })
  })
})

describe('people tools', () => {
  it('answers a character without images or voice lists', async () => {
    const facts = {
      malId: 1,
      name: 'Spike',
      nameKanji: null,
      about: 'Hunter.',
      gender: null,
      age: '27',
    }
    service.character.mockResolvedValue({
      value: { ...facts, ...extra, voiceActors: [] },
    })
    expect(read(await characterByIdTool.call({ id: 1 }))).toEqual(facts)
    expect(service.character).toHaveBeenCalledWith(1)
  })

  it('answers a staff member without images or counts', async () => {
    const facts = {
      malId: 2,
      name: 'Watanabe',
      givenName: null,
      familyName: null,
      birthday: null,
      gender: null,
      about: null,
    }
    service.person.mockResolvedValue({
      value: { ...facts, ...extra, counts: counts(1) },
    })
    expect(read(await staffByIdTool.call({ id: 2 }))).toEqual(facts)
    expect(service.person).toHaveBeenCalledWith(2)
  })
})
