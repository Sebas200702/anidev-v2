/**
 * Tests for media request width bounds.
 *
 * @module domains/media/__tests__/schemas/media-request-schema
 */
import { describe, expect, it } from 'vitest'
import { mediaRequestSchema } from '@media/schemas/media-schema'

const parse = (query: Record<string, unknown>) =>
  mediaRequestSchema.safeParse({
    params: { path: 'anime/5114/poster/large' },
    query,
  })

describe('mediaRequestSchema — width bound', () => {
  it('rejects w below 16 and above 2048', () => {
    expect(parse({ w: '8' }).success).toBe(false)
    expect(parse({ w: '4096' }).success).toBe(false)
  })

  it('accepts w within bounds', () => {
    expect(parse({ w: '400' }).success).toBe(true)
    expect(parse({}).success).toBe(true)
  })
})

describe('mediaRequestSchema version/resolution limits', () => {
  const parse = (query: Record<string, string>) =>
    mediaRequestSchema.safeParse({ params: { path: 'music/1/audio' }, query })

  it('accepts labels up to 32 characters', () => {
    expect(
      parse({ version: 'a'.repeat(32), resolution: 'b'.repeat(32) }).success
    ).toBe(true)
  })

  it('rejects labels longer than 32 characters', () => {
    expect(parse({ version: 'a'.repeat(33) }).success).toBe(false)
    expect(parse({ resolution: 'b'.repeat(33) }).success).toBe(false)
  })
})

describe('mediaRequestSchema — source', () => {
  it('accepts every upstream source the media URLs carry, tmdb included', () => {
    for (const source of ['myanimelist', 'anilist', 'kitsu', 'thetvdb', 'tmdb'])
      expect(parse({ source }).success).toBe(true)
  })

  it('rejects an unknown source', () => {
    expect(parse({ source: 'imgur' }).success).toBe(false)
  })
})
