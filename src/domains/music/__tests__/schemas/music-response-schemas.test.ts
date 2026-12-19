/**
 * Direct tests for the music response-envelope schemas.
 *
 * @module domains/music/__tests__/schemas/music-response-schemas
 */
import { describe, expect, it } from 'vitest'
import { musicDetailsResponseSchema } from '@music/schemas/api-schema'
import { musicListResponseSchema } from '@music/schemas/music-list-schema'
import {
  musicCardFixture,
  musicDetailsFixture,
} from '@music/__tests__/fixtures/music-response-fixtures'

const envelope = (data: unknown) => ({ data, status: 200 })

describe('musicDetailsResponseSchema', () => {
  it('accepts a complete payload', () => {
    expect(
      musicDetailsResponseSchema.safeParse(envelope(musicDetailsFixture))
        .success
    ).toBe(true)
  })

  it('rejects an unknown type code', () => {
    const payload = { ...musicDetailsFixture, typeCode: 'XX' }
    expect(
      musicDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects a stream without a provider', () => {
    const payload = {
      ...musicDetailsFixture,
      streams: [{ url: 'https://x.test', externalId: null, country: null }],
    }
    expect(
      musicDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects versions that are not an array', () => {
    const payload = { ...musicDetailsFixture, versions: {} }
    expect(
      musicDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })
})

describe('musicListResponseSchema', () => {
  it('accepts a list of cards', () => {
    expect(
      musicListResponseSchema.safeParse(envelope([musicCardFixture])).success
    ).toBe(true)
  })

  it('accepts an empty list', () => {
    expect(musicListResponseSchema.safeParse(envelope([])).success).toBe(true)
  })

  it('rejects a card with a string id', () => {
    const payload = { ...musicCardFixture, id: '7' }
    expect(musicListResponseSchema.safeParse(envelope([payload])).success).toBe(
      false
    )
  })

  it('rejects a card with an unknown type', () => {
    const payload = { ...musicCardFixture, type: 'insert' }
    expect(musicListResponseSchema.safeParse(envelope([payload])).success).toBe(
      false
    )
  })
})
