/**
 * Direct tests for the anime response-envelope schemas.
 *
 * @module domains/anime/__tests__/schemas/anime-response-schemas
 * @remarks
 * Route tests exercise the real schemas, but a regression in the output
 * contract must also fail here — otherwise it surfaces as a production
 * `500 RESPONSE_VALIDATION_ERROR`.
 */
import { describe, expect, it } from 'vitest'
import { animeCharacterResponseSchema } from '@anime/schemas/anime-character-schema'
import { animeDetailsResponseSchema } from '@anime/schemas/anime-details-schema'
import { animeFullDetailsResponseSchema } from '@anime/schemas/anime-full-schema'
import { animeStaffResponseSchema } from '@anime/schemas/anime-staff-schema'
import {
  animeCharacterFixture,
  animeDetailsFixture,
  animeFullFixture,
  animeStaffFixture,
} from '@anime/__tests__/fixtures/anime-response-fixtures'

const envelope = (data: unknown) => ({ data, status: 200 })

describe('animeFullDetailsResponseSchema', () => {
  it('accepts a complete payload', () => {
    expect(
      animeFullDetailsResponseSchema.safeParse(envelope(animeFullFixture))
        .success
    ).toBe(true)
  })

  it('rejects a missing required field', () => {
    const { title: _title, ...rest } = animeFullFixture
    expect(
      animeFullDetailsResponseSchema.safeParse(envelope(rest)).success
    ).toBe(false)
  })

  it('rejects an unknown alternate-title type', () => {
    const payload = {
      ...animeFullFixture,
      titles: [{ title: 'X', type: 'romaji' }],
    }
    expect(
      animeFullDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects a relation with a non-URL link', () => {
    const payload = {
      ...animeFullFixture,
      relations: [
        {
          relation: 'Sequel',
          entry: [{ relatedId: 1, title: 'X', url: 'not-a-url' }],
        },
      ],
    }
    expect(
      animeFullDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects a 200 null data envelope and accepts a 4xx null error envelope', () => {
    expect(
      animeFullDetailsResponseSchema.safeParse(envelope(null)).success
    ).toBe(false)
    expect(
      animeFullDetailsResponseSchema.safeParse({
        data: null,
        status: 404,
        error: 'Not found',
        code: 'ANIME_NOT_FOUND',
      }).success
    ).toBe(true)
  })
})

describe('animeDetailsResponseSchema', () => {
  it('accepts a complete payload', () => {
    expect(
      animeDetailsResponseSchema.safeParse(envelope(animeDetailsFixture))
        .success
    ).toBe(true)
  })

  it('rejects a protocol-relative image url', () => {
    const payload = { ...animeDetailsFixture, imageUrl: '//evil.test/a.png' }
    expect(
      animeDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects genres that are not plain strings', () => {
    const payload = { ...animeDetailsFixture, genres: [{ name: 'Action' }] }
    expect(
      animeDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects a non-numeric year', () => {
    const payload = { ...animeDetailsFixture, year: '1998' }
    expect(
      animeDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })
})

describe('animeCharacterResponseSchema', () => {
  it('accepts a list with voice actors', () => {
    expect(
      animeCharacterResponseSchema.safeParse(envelope([animeCharacterFixture]))
        .success
    ).toBe(true)
  })

  it('accepts nullable optional fields', () => {
    const sparse = {
      malId: 2,
      url: null,
      name: null,
      role: null,
      imageUrl: null,
      about: null,
    }
    expect(
      animeCharacterResponseSchema.safeParse(envelope([sparse])).success
    ).toBe(true)
  })

  it('rejects a payload that is not an array', () => {
    expect(
      animeCharacterResponseSchema.safeParse(envelope(animeCharacterFixture))
        .success
    ).toBe(false)
  })

  it('rejects a voice actor without a language', () => {
    const payload = {
      ...animeCharacterFixture,
      voiceActors: [{ person: animeCharacterFixture.voiceActors[0].person }],
    }
    expect(
      animeCharacterResponseSchema.safeParse(envelope([payload])).success
    ).toBe(false)
  })
})

describe('animeStaffResponseSchema', () => {
  it('accepts a staff list', () => {
    expect(
      animeStaffResponseSchema.safeParse(envelope([animeStaffFixture])).success
    ).toBe(true)
  })

  it('rejects a person with a non-URL profile link', () => {
    const payload = {
      ...animeStaffFixture,
      person: { ...animeStaffFixture.person, url: 'nope' },
    }
    expect(
      animeStaffResponseSchema.safeParse(envelope([payload])).success
    ).toBe(false)
  })

  it('rejects positions that are not strings', () => {
    const payload = { ...animeStaffFixture, positions: [1] }
    expect(
      animeStaffResponseSchema.safeParse(envelope([payload])).success
    ).toBe(false)
  })
})
