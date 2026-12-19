/**
 * Direct tests for the manga response-envelope schemas.
 *
 * @module domains/manga/__tests__/schemas/manga-response-schemas
 */
import { describe, expect, it } from 'vitest'
import { mangaDetailsResponseSchema } from '@manga/schemas/manga-details-schema'
import { mangaListResponseSchema } from '@manga/schemas/manga-schema'
import {
  mangaCardFixture,
  mangaDetailsFixture,
} from '@manga/__tests__/fixtures/manga-response-fixtures'

const envelope = (data: unknown) => ({ data, status: 200 })

describe('mangaListResponseSchema', () => {
  it('accepts a list of cards', () => {
    expect(
      mangaListResponseSchema.safeParse(envelope([mangaCardFixture])).success
    ).toBe(true)
  })

  it('accepts null score and chapters', () => {
    const card = { ...mangaCardFixture, score: null, chapters: null }
    expect(mangaListResponseSchema.safeParse(envelope([card])).success).toBe(
      true
    )
  })

  it('rejects a card missing its title', () => {
    const { title: _title, ...card } = mangaCardFixture
    expect(mangaListResponseSchema.safeParse(envelope([card])).success).toBe(
      false
    )
  })

  it('rejects a protocol-relative image url', () => {
    const card = { ...mangaCardFixture, imageUrl: '//evil.test/a.png' }
    expect(mangaListResponseSchema.safeParse(envelope([card])).success).toBe(
      false
    )
  })
})

describe('mangaDetailsResponseSchema', () => {
  it('accepts a complete payload', () => {
    expect(
      mangaDetailsResponseSchema.safeParse(envelope(mangaDetailsFixture))
        .success
    ).toBe(true)
  })

  it('accepts nullable metadata', () => {
    const payload = {
      ...mangaDetailsFixture,
      titleEnglish: null,
      chapters: null,
      serialization: null,
      publishedTo: null,
    }
    expect(
      mangaDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(true)
  })

  it('rejects an external link with a non-URL address', () => {
    const payload = {
      ...mangaDetailsFixture,
      externalLinks: [{ site: 'X', url: 'nope', type: null }],
    }
    expect(
      mangaDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects a cast member without a character id', () => {
    const payload = {
      ...mangaDetailsFixture,
      characters: [
        { name: 'X', role: 'Main', imageUrl: '/a', voiceActors: [] },
      ],
    }
    expect(
      mangaDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })

  it('rejects genres that are not strings', () => {
    const payload = { ...mangaDetailsFixture, genres: [1] }
    expect(
      mangaDetailsResponseSchema.safeParse(envelope(payload)).success
    ).toBe(false)
  })
})
