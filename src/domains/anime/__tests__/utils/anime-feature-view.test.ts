/**
 * Tests for the copy shared by the home spotlight and banner.
 *
 * @module domains/anime/__tests__/utils/anime-feature-view
 */
import {
  buildAnimeFeatureView,
  SYNOPSIS_CREDIT_PATTERN,
} from '@anime/utils/anime-feature-view'
import type { AnimeFeature } from '@anime/types'
import { describe, expect, it } from 'vitest'

const feature = {
  title: 'Shingeki no Kyojin',
  description: 'Humanity lives behind walls.\n\n[Written by MAL Rewrite]',
  season: 'spring',
  year: 2013,
  type: 'TV',
  episodes: 25,
  members: 4_051_000,
  genres: [{ malId: 1, name: 'Action', url: '/search/anime/genre-action' }],
} as AnimeFeature

describe('buildAnimeFeatureView', () => {
  it('formats the facts and cleans the synopsis', () => {
    expect(buildAnimeFeatureView(feature)).toEqual({
      seasonLabel: 'Spring 2013',
      formatLabel: 'TV · 25 eps',
      membersLabel: '4.1M',
      synopsis: 'Humanity lives behind walls.',
      genreLabel: 'Action',
    })
  })

  it('tolerates missing facts', () => {
    const view = buildAnimeFeatureView({
      ...feature,
      season: 'Unknown',
      year: 0,
      type: null,
      episodes: null,
      members: null,
    })

    expect(view).toMatchObject({
      seasonLabel: undefined,
      formatLabel: undefined,
      membersLabel: undefined,
    })
  })
})

describe('SYNOPSIS_CREDIT_PATTERN', () => {
  const strip = (text: string) => text.replace(SYNOPSIS_CREDIT_PATTERN, '')

  it('drops MAL credit lines with their leading whitespace', () => {
    expect(strip('Body.\n\n[Written by MAL Rewrite]')).toBe('Body.')
    expect(strip('Body. (Source: ANN) More.')).toBe('Body. More.')
    expect(strip('[Written by MAL Rewrite]')).toBe('')
    expect(strip('a (Source: x) b [Written by MAL Rewrite]')).toBe('a b')
  })

  it('leaves text without credits untouched', () => {
    expect(strip('Plain  text (not a source).')).toBe(
      'Plain  text (not a source).'
    )
  })

  it('stays fast on a long whitespace run that never matches', () => {
    const input = `${' '.repeat(100_000)}x`
    const start = performance.now()
    expect(strip(input)).toBe(input)
    expect(performance.now() - start).toBeLessThan(500)
  })
})
