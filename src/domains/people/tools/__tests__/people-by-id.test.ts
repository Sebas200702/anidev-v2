import { describe, expect, it, vi } from 'vitest'
import { characterByIdTool, staffByIdTool } from '@people/tools'

const service = vi.hoisted(() => ({ character: vi.fn(), person: vi.fn() }))
vi.mock('@people/services/character', () => ({
  characterService: { getProfile: service.character },
}))
vi.mock('@people/services/person', () => ({
  personService: { getProfile: service.person },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

const read = (block: string) => JSON.parse(block.split('\n')[1])
const extra = { imageUrl: 'https://x.test/a.webp', favorites: 3 }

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
      value: { ...facts, ...extra, counts: {} },
    })
    expect(read(await staffByIdTool.call({ id: 2 }))).toEqual(facts)
    expect(service.person).toHaveBeenCalledWith(2)
  })
})
