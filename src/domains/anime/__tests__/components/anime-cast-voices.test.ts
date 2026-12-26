import { describe, expect, it } from 'vitest'
import { buildCastVoices } from '@anime/components/anime-cast/helpers'
import type { AnimeCharacter } from '@anime/types'

const languages = [
  { id: 'japanese', label: 'Japanese', count: 1 },
  { id: 'english', label: 'English', count: 0 },
]
const character = {
  malId: 1,
  name: 'Elric, Edward',
  voiceActors: [
    {
      language: 'Japanese',
      person: { malId: 5, name: 'Park, Romi', imageUrl: null },
    },
  ],
} as unknown as AnimeCharacter

describe('buildCastVoices', () => {
  it('gives one voice per language, linking the actor when known', () => {
    const [japanese, english] = buildCastVoices(character, languages)

    expect(japanese.id).toBe('japanese')
    expect(japanese.actorName).toBe('Romi Park')
    expect(japanese.actorHref).toContain('/staff/5')
    expect(english.actor).toBeUndefined()
    expect(english.actorHref).toBeUndefined()
  })
})
