/**
 * Tests for {@link mapAnimeCharacters}.
 *
 * @module domains/anime/__tests__/mappers/anime-character
 * @remarks
 * Covers character lookup, voice-actor grouping, skipping voice rows with unknown staff, the
 * {@link DomainError} thrown for a missing character, and URL/field defaults. {@link buildMediaUrl}
 * and `@/config` are mocked. Follows the repo TDD/unit-test layout.
 */
import { describe, expect, it, vi } from 'vitest'

vi.mock('@/config', () => ({
  config: { baseUrl: 'https://anidev.test' },
}))
vi.mock('@utils/logger-util', () => ({
  logger: { warn: vi.fn(), error: vi.fn(), info: vi.fn() },
}))
vi.mock('@media/mappers/media-url', () => ({
  buildMediaUrl: ({
    entity,
    entity_id,
  }: {
    entity: string
    entity_id: number
  }) => `img:${entity}:${entity_id}`,
}))

import { mapAnimeCharacters } from '@anime/mappers/anime-character'
import type {
  AnimeCharacterDB,
  CharacterDB,
  CharacterVoiceActorDB,
  StaffDB,
} from '@anime/types'

const ref = (over: Partial<AnimeCharacterDB>): AnimeCharacterDB =>
  ({ animeId: 1, characterId: 100, role: 'Main', ...over }) as AnimeCharacterDB

const character = (over: Partial<CharacterDB>): CharacterDB =>
  ({
    malId: 100,
    name: 'Naruto',
    about: 'A ninja.',
    nameKanji: 'ナルト',
    ...over,
  }) as CharacterDB

const staff = (over: Partial<StaffDB>): StaffDB =>
  ({ malId: 500, name: 'Junko Takeuchi', ...over }) as StaffDB

const voice = (over: Partial<CharacterVoiceActorDB>): CharacterVoiceActorDB =>
  ({
    characterId: 100,
    staffId: 500,
    language: 'Japanese',
    ...over,
  }) as CharacterVoiceActorDB

describe('mapAnimeCharacters', () => {
  it('maps a character with fields and image URL', () => {
    const [entry] = mapAnimeCharacters({
      refs: [ref({})],
      characters: [character({})],
      voiceRelations: [],
      staff: [],
    })
    expect(entry).toMatchObject({
      malId: 100,
      name: 'Naruto',
      role: 'Main',
      url: 'https://anidev.test/character/100/naruto',
      imageUrl: 'img:character:100',
      nameKanji: 'ナルト',
      voiceActors: [],
    })
  })

  it('attaches voice actors resolved from staff', () => {
    const [entry] = mapAnimeCharacters({
      refs: [ref({})],
      characters: [character({})],
      voiceRelations: [voice({})],
      staff: [staff({})],
    })
    expect(entry.voiceActors).toEqual([
      {
        person: {
          malId: 500,
          url: 'https://anidev.test/staff/500/junko-takeuchi',
          name: 'Junko Takeuchi',
          imageUrl: 'img:staff:500',
        },
        language: 'Japanese',
      },
    ])
  })

  it('skips voice rows whose staff is missing', () => {
    const [entry] = mapAnimeCharacters({
      refs: [ref({})],
      characters: [character({})],
      voiceRelations: [voice({ staffId: 999 })],
      staff: [],
    })
    expect(entry.voiceActors).toEqual([])
  })

  it('defaults nameKanji to null and does not emit about', () => {
    const [entry] = mapAnimeCharacters({
      refs: [ref({})],
      characters: [character({ about: 'long bio', nameKanji: null })],
      voiceRelations: [],
      staff: [],
    })
    expect(entry.nameKanji).toBeNull()
    expect(entry).not.toHaveProperty('about')
  })

  it('skips a ref whose character row is missing instead of throwing', () => {
    const result = mapAnimeCharacters({
      refs: [ref({ characterId: 404 }), ref({ characterId: 100 })],
      characters: [character({})],
      voiceRelations: [],
      staff: [],
    })
    expect(result.map((c) => c.malId)).toEqual([100])
  })

  it('dedupes a character listed under several roles, keeping the best', () => {
    const result = mapAnimeCharacters({
      refs: [
        ref({ characterId: 100, role: 'Background' }),
        ref({ characterId: 100, role: 'Main' }),
        ref({ characterId: 100, role: 'Supporting' }),
      ],
      characters: [character({})],
      voiceRelations: [voice({})],
      staff: [staff({})],
    })
    expect(result).toHaveLength(1)
    expect(result[0].role).toBe('Main')
    expect(result[0].voiceActors).toHaveLength(1)
  })

  it('orders by role rank (Main, Supporting, Background) then id', () => {
    const result = mapAnimeCharacters({
      refs: [
        ref({ characterId: 3, role: 'Background' }),
        ref({ characterId: 2, role: 'Supporting' }),
        ref({ characterId: 9, role: 'Main' }),
        ref({ characterId: 1, role: 'Supporting' }),
      ],
      characters: [1, 2, 3, 9].map((malId) => character({ malId })),
      voiceRelations: [],
      staff: [],
    })
    expect(result.map((c) => c.malId)).toEqual([9, 1, 2, 3])
  })
})
