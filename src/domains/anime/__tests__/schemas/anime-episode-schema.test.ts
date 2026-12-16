/**
 * Unit tests for the anime episode request/response schemas.
 *
 * @module domains/anime/__tests__/schemas/anime-episode-schema
 * @remarks
 * Pins the pagination bounds and defaults of the list route, the episode-number coercion of the
 * detail route, and the item/detail payload shapes (list items omit the synopsis).
 */
import { describe, expect, it } from 'vitest'
import {
  animeEpisodeDetailSchema,
  animeEpisodeItemSchema,
  getAnimeEpisodeSchema,
  getAnimeEpisodesSchema,
} from '@anime/schemas/anime-episode-schema'

const list = (query: Record<string, unknown>) =>
  getAnimeEpisodesSchema.safeParse({ params: { malId: '1' }, query })

describe('getAnimeEpisodesSchema', () => {
  it('defaults page to 1 and limit to 24, coercing malId', () => {
    const parsed = getAnimeEpisodesSchema.parse({ params: { malId: '1' } })
    expect(parsed.params.malId).toBe(1)
    expect(parsed.query).toEqual({ page: 1, limit: 24 })
  })

  it('coerces numeric page and limit strings', () => {
    const parsed = list({ page: '3', limit: '50' })
    expect(parsed.success && parsed.data.query).toEqual({ page: 3, limit: 50 })
  })

  it.each([
    { page: '0' },
    { page: '10001' },
    { page: '1.5' },
    { limit: '0' },
    { limit: '101' },
    { limit: 'abc' },
  ])('rejects out-of-range pagination %o', (query) => {
    expect(list(query).success).toBe(false)
  })

  it('rejects a non-positive malId', () => {
    const parsed = getAnimeEpisodesSchema.safeParse({ params: { malId: '0' } })
    expect(parsed.success).toBe(false)
  })
})

describe('getAnimeEpisodeSchema', () => {
  it('coerces malId and episode number and defaults refresh to false', () => {
    const parsed = getAnimeEpisodeSchema.parse({
      params: { malId: '1', number: '12' },
    })
    expect(parsed.params).toEqual({ malId: 1, number: 12 })
    expect(parsed.query).toEqual({ refresh: false })
  })

  it('parses refresh query values into booleans', () => {
    expect(
      getAnimeEpisodeSchema.parse({
        params: { malId: '1', number: '12' },
        query: { refresh: '1' },
      }).query.refresh
    ).toBe(true)
    expect(
      getAnimeEpisodeSchema.parse({
        params: { malId: '1', number: '12' },
        query: { refresh: 'true' },
      }).query.refresh
    ).toBe(true)
    expect(
      getAnimeEpisodeSchema.parse({
        params: { malId: '1', number: '12' },
        query: { refresh: '0' },
      }).query.refresh
    ).toBe(false)
    expect(
      getAnimeEpisodeSchema.parse({
        params: { malId: '1', number: '12' },
        query: { refresh: 'false' },
      }).query.refresh
    ).toBe(false)
  })

  it('rejects an invalid refresh query value', () => {
    const parsed = getAnimeEpisodeSchema.safeParse({
      params: { malId: '1', number: '12' },
      query: { refresh: 'yes' },
    })
    expect(parsed.success).toBe(false)
  })

  it('rejects a non-integer episode number', () => {
    const parsed = getAnimeEpisodeSchema.safeParse({
      params: { malId: '1', number: 'abc' },
    })
    expect(parsed.success).toBe(false)
  })
})

describe('episode payload schemas', () => {
  const base = {
    id: 10,
    number: 1,
    title: 'Asteroid Blues',
    duration: '25 min',
    aired: '1998-10-23',
    imageUrl: 'http://localhost:4321/media/episode/10/thumbnail',
    altImageText: 'Image for Episode 1: Asteroid Blues',
  }

  const emptyPlayback = { sub: [], dub: [], subtitles: [], languages: [] }
  const validHmac = 'a'.repeat(64)
  const validPlayback = {
    sub: [
      {
        id: '42.sun.sub',
        provider: 'sun',
        serverName: 'VidSrc',
        format: 'hls',
        quality: '1080p',
        priority: 10,
        url: `/api/stream/42.sun.sub/1700086400/${validHmac}`,
        audioLanguage: 'ja',
        subtitleType: 'softsub',
        hardsubLanguage: null,
        hasSubtitles: true,
      },
    ],
    dub: [],
    subtitles: [
      {
        id: 7,
        language: 'en',
        label: 'English',
        url: `/api/stream/42.sun.sub/1700086400/${validHmac}/vtt/zTlM7GtoUrCgk4IJEESVkQ`,
      },
    ],
    languages: [
      {
        kind: 'sub',
        language: 'en',
        label: 'English',
        sources: ['42.sun.sub'],
      },
    ],
  }

  it('requires the image URL and its alt text', () => {
    const { imageUrl: _image, ...withoutImage } = base
    const { altImageText: _alt, ...withoutAlt } = base
    expect(animeEpisodeItemSchema.safeParse(withoutImage).success).toBe(false)
    expect(animeEpisodeItemSchema.safeParse(withoutAlt).success).toBe(false)
  })

  it('accepts a list item with nullable duration/aired', () => {
    const parsed = animeEpisodeItemSchema.parse({
      ...base,
      duration: null,
      aired: null,
    })
    expect(parsed.duration).toBeNull()
  })

  it('strips the synopsis from list items', () => {
    const parsed = animeEpisodeItemSchema.parse({ ...base, synopsis: 'x' })
    expect(parsed).not.toHaveProperty('synopsis')
  })

  it('requires the synopsis and playback keys on the detail payload', () => {
    expect(animeEpisodeDetailSchema.safeParse(base).success).toBe(false)
    expect(
      animeEpisodeDetailSchema.safeParse({ ...base, synopsis: null }).success
    ).toBe(false)
    expect(
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: null,
        playback: emptyPlayback,
      }).success
    ).toBe(true)
    expect(
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: 'Tijuana.',
        playback: validPlayback,
      }).success
    ).toBe(true)
  })

  it('validates playback language options (kind, label, candidate ids)', () => {
    const parse = (languages: unknown) =>
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: null,
        playback: { ...emptyPlayback, languages },
      }).success
    const valid = {
      kind: 'dub',
      language: 'es-419',
      label: 'Español',
      sources: ['1.sun.sub'],
    }

    expect(parse([valid])).toBe(true)
    expect(parse([{ ...valid, kind: 'hardsub' }])).toBe(true)
    expect(parse([{ ...valid, kind: 'sub' }])).toBe(true)
    expect(parse([{ ...valid, kind: 'raw' }])).toBe(false)
    expect(parse([{ ...valid, sources: [''] }])).toBe(false)
    expect(parse([{ ...valid, label: '' }])).toBe(false)
  })

  it('accepts only a signed same-origin storyboard URL on a source', () => {
    const parse = (thumbnailsUrl: string) =>
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: null,
        playback: {
          ...emptyPlayback,
          sub: [{ ...validPlayback.sub[0], thumbnailsUrl }],
        },
      }).success
    expect(
      parse(
        `/api/stream/42.sun.sub/1700086400/${validHmac}/sb/zTlM7GtoUrCgk4IJEESVkQ`
      )
    ).toBe(true)
    expect(parse('https://echomeadow.glowmoon.top/a/x.jpeg')).toBe(false)
  })

  it('rejects raw upstream URLs in playback sources and subtitles', () => {
    expect(
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: null,
        playback: {
          ...emptyPlayback,
          sub: [
            {
              ...validPlayback.sub[0],
              url: 'https://echomeadow.glowmoon.top/master.m3u8',
            },
          ],
        },
      }).success
    ).toBe(false)

    expect(
      animeEpisodeDetailSchema.safeParse({
        ...base,
        synopsis: null,
        playback: {
          ...emptyPlayback,
          subtitles: [
            {
              id: 7,
              language: 'en',
              label: 'English',
              url: 'https://echomeadow.glowmoon.top/en.jpeg',
            },
          ],
        },
      }).success
    ).toBe(false)
  })
})

describe('episode schemas — int32 bounds (#150)', () => {
  it('treats blank page/limit as defaults', () => {
    const parsed = list({ page: '', limit: '' })
    expect(parsed.success && parsed.data.query).toEqual({ page: 1, limit: 24 })
  })

  it.each(['0', '2147483648', '9999999999'])('rejects malId %s', (malId) => {
    expect(
      getAnimeEpisodesSchema.safeParse({ params: { malId } }).success
    ).toBe(false)
  })

  it('bounds the episode number to int32 but keeps sentinels', () => {
    const detail = (number: string) =>
      getAnimeEpisodeSchema.safeParse({ params: { malId: '1', number } })
    expect(detail('-1').success).toBe(true)
    expect(detail('2147483647').success).toBe(true)
    expect(detail('2147483648').success).toBe(false)
    expect(detail('-2147483649').success).toBe(false)
  })
})
