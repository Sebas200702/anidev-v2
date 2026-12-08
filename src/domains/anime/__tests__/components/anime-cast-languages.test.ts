import { describe, expect, it } from 'vitest'
import {
  getCastLanguages,
  pickVoiceActor,
  toCastLanguageId,
} from '@anime/components/anime-cast/helpers'
import type { AnimeCharacter } from '@anime/types'

const person = (malId: number, name: string) => ({
  malId,
  url: `/people/${malId}`,
  name,
  imageUrl: null,
})

const character = (
  voices: Array<[language: string, name: string]>
): AnimeCharacter =>
  ({
    voiceActors: voices.map(([language, name], index) => ({
      language,
      person: person(index + 1, name),
    })),
  }) as AnimeCharacter

const cast = [
  character([
    ['English', 'Vic'],
    ['Japanese', 'Romi'],
    ['Portuguese (BR)', 'Luiz'],
  ]),
  character([
    ['English', 'Aaron'],
    ['Japanese', 'Rie'],
  ]),
  character([['English', 'Laura']]),
  character([]),
]

describe('toCastLanguageId', () => {
  it('slugs a language name', () => {
    expect(toCastLanguageId('Japanese')).toBe('japanese')
    expect(toCastLanguageId('Portuguese (BR)')).toBe('portuguese-br')
  })
})

describe('getCastLanguages', () => {
  it('lists Japanese first, then the rest by characters voiced', () => {
    expect(getCastLanguages(cast)).toEqual([
      { id: 'japanese', label: 'Japanese', count: 2 },
      { id: 'english', label: 'English', count: 3 },
      { id: 'portuguese-br', label: 'Portuguese (BR)', count: 1 },
    ])
  })

  it('returns nothing for a cast without voices', () => {
    expect(getCastLanguages([character([])])).toEqual([])
  })
})

describe('pickVoiceActor', () => {
  it('picks the voice of the given language id', () => {
    expect(pickVoiceActor(cast[0].voiceActors, 'portuguese-br')?.name).toBe(
      'Luiz'
    )
    expect(pickVoiceActor(cast[2].voiceActors, 'japanese')).toBeUndefined()
    expect(pickVoiceActor(null, 'english')).toBeUndefined()
  })
})
