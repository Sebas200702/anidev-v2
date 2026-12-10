/**
 * Tests for the advanced-search params of the music list (`year`,
 * `provider`, `sort`) and their normalization by {@link mapMusicListFilters}.
 *
 * @module domains/music/__tests__/schemas/music-list-advanced-schema
 */
import { describe, expect, it } from 'vitest'
import { MUSIC_STREAM_PROVIDERS } from '@music/constants'
import { mapMusicListFilters } from '@music/mappers/music-filters'
import { musicListRequestSchema } from '@music/schemas/music-list-schema'
import type { MusicListFiltersParams } from '@music/types'

const parse = (query: Record<string, unknown>) =>
  musicListRequestSchema.safeParse({ query })

const params = (
  over: Partial<MusicListFiltersParams>
): MusicListFiltersParams =>
  ({ page: 1, limit: 10, ...over }) as MusicListFiltersParams

describe('MUSIC_STREAM_PROVIDERS', () => {
  it('lists the stores catalogued in music_stream', () => {
    expect(MUSIC_STREAM_PROVIDERS).toEqual(['spotify', 'apple', 'amazon'])
  })
})

describe('musicListRequestSchema — advanced params', () => {
  it('coerces the year and treats blank as missing', () => {
    const result = parse({ year: '2019' })
    expect(result.success && result.data.query.year).toBe(2019)
    const blank = parse({ year: '' })
    expect(blank.success && blank.data.query.year).toBeUndefined()
  })

  it.each(['1899', '2101', '20.5', 'abc'])('rejects the year %s', (year) => {
    expect(parse({ year }).success).toBe(false)
  })

  it('accepts providers as a csv string or repeated params', () => {
    expect(parse({ provider: 'spotify,Apple' }).success).toBe(true)
    expect(parse({ provider: ['amazon', 'spotify'] }).success).toBe(true)
  })

  it('rejects an unknown provider', () => {
    expect(parse({ provider: 'spotify,tidal' }).success).toBe(false)
  })

  it.each(['relevance', 'year', 'title'])('accepts the sort %s', (sort) => {
    expect(parse({ sort }).success).toBe(true)
  })

  it('rejects an unknown sort', () => {
    expect(parse({ sort: 'popularity' }).success).toBe(false)
  })
})

describe('mapMusicListFilters — advanced params', () => {
  it('passes year and sort through', () => {
    const filters = mapMusicListFilters(params({ year: 2020, sort: 'title' }))
    expect(filters.year).toBe(2020)
    expect(filters.sort).toBe('title')
  })

  it('normalizes providers: split, lowercase, dedupe, catalog order', () => {
    expect(
      mapMusicListFilters(params({ provider: 'amazon, Spotify,spotify' }))
        .provider
    ).toEqual(['spotify', 'amazon'])
    expect(
      mapMusicListFilters(params({ provider: ['apple', 'spotify'] })).provider
    ).toEqual(['spotify', 'apple'])
  })

  it('maps blank providers to undefined', () => {
    expect(
      mapMusicListFilters(params({ provider: ' , ' })).provider
    ).toBeUndefined()
    expect(mapMusicListFilters(params({})).provider).toBeUndefined()
  })
})
