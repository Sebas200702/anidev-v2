/**
 * Every `:malId`-style path param must reject ids a Postgres `integer`
 * cannot hold (otherwise they surface as `503 DB_ERROR`).
 *
 * @module shared/__tests__/schemas/int32-ids
 */
import { describe, expect, it } from 'vitest'
import { getAnimeCharacterSchema } from '@anime/schemas/anime-character-schema'
import { getAnimeDetailsSchema } from '@anime/schemas/anime-details-schema'
import { getAnimeFullSchema } from '@anime/schemas/anime-full-schema'
import {
  getAnimeMediaItemSchema,
  getAnimeMediaListSchema,
} from '@anime/schemas/anime-media-schema'
import {
  getAnimeMusicItemSchema,
  getAnimeMusicListSchema,
} from '@anime/schemas/anime-music-schema'
import { getAnimeStaffSchema } from '@anime/schemas/anime-staff-schema'
import { getMangaDetailsSchema } from '@manga/schemas/manga-details-schema'
import { malIdParamsSchema } from '@people/schemas/people-common-schema'
import {
  getProducerSchema,
  producerAnimeRequestSchema,
  producerMangaRequestSchema,
} from '@producer/schemas/producer-schema'

const OVERFLOW = '2147483648'
const MAX = '2147483647'

const malIdSchemas = {
  details: getAnimeDetailsSchema,
  full: getAnimeFullSchema,
  character: getAnimeCharacterSchema,
  staff: getAnimeStaffSchema,
  mediaList: getAnimeMediaListSchema,
  musicList: getAnimeMusicListSchema,
  manga: getMangaDetailsSchema,
  producer: getProducerSchema,
  producerAnime: producerAnimeRequestSchema,
  producerManga: producerMangaRequestSchema,
}

describe.each(Object.entries(malIdSchemas))('%s malId', (_name, schema) => {
  const parse = (malId: string) =>
    schema.safeParse({ params: { malId }, query: {} }).success

  it('accepts the int32 max and rejects overflow', () => {
    expect(parse(MAX)).toBe(true)
    expect(parse(OVERFLOW)).toBe(false)
    expect(parse('9999999999')).toBe(false)
  })
})

describe('people malId', () => {
  it('rejects overflow', () => {
    expect(malIdParamsSchema.safeParse({ malId: MAX }).success).toBe(true)
    expect(malIdParamsSchema.safeParse({ malId: OVERFLOW }).success).toBe(false)
  })
})

describe('media/music item ids', () => {
  it('rejects overflow in the item id', () => {
    expect(
      getAnimeMediaItemSchema.safeParse({
        params: { malId: '1', mediaId: OVERFLOW },
      }).success
    ).toBe(false)
    expect(
      getAnimeMusicItemSchema.safeParse({
        params: { malId: '1', musicId: OVERFLOW },
      }).success
    ).toBe(false)
  })
})
