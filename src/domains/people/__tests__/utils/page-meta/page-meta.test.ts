import { describe, expect, it } from 'vitest'
import {
  buildCharacterPageMeta,
  buildPersonPageMeta,
} from '@people/utils/page-meta'

describe('people page meta', () => {
  it('character with no about uses the fallback and profile type', () => {
    const meta = buildCharacterPageMeta(
      { malId: 422, name: 'Guts', about: null },
      'voices'
    )
    expect(meta.title).toBe('Guts Voice Actors - AniDev')
    expect(meta.url).toBe('/character/422/guts/voices')
    expect(meta.ogType).toBe('profile')
    expect(meta.description).toContain('Guts')
  })

  it('staff overview formats the name and trims about', () => {
    const meta = buildPersonPageMeta(
      { malId: 65, name: 'Miyano, Mamoru', about: 'Voice actor. '.repeat(30) },
      'overview'
    )
    expect(meta.title).toBe('Mamoru Miyano - Anime Staff - AniDev')
    expect(meta.url).toBe('/staff/65/mamoru-miyano')
    expect(meta.description.length).toBeLessThanOrEqual(155)
  })
})
