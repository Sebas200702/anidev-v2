/**
 * Unit tests for the song eyebrow label.
 *
 * @module domains/music/__tests__/mappers/song-eyebrow
 */
import { buildSongEyebrow } from '@music/mappers/song-page-blocks'
import { describe, expect, it } from 'vitest'

describe('buildSongEyebrow', () => {
  it.each([
    ['OP', 'Sousou no Frieren', 'Opening · Sousou no Frieren'],
    ['ED', undefined, 'Ending'],
    ['UNK', 'X', 'Song · X'],
    ['???', undefined, 'Song'],
  ])('%s with %s reads "%s"', (code, anime, expected) => {
    expect(buildSongEyebrow(code, anime)).toBe(expected)
  })
})
