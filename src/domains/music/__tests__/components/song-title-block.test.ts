/**
 * Unit tests for the song title block helpers.
 *
 * @module domains/music/__tests__/components/song-title-block
 */
import { buildSongEyebrow } from '@music/components/song-title-block/helpers'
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
