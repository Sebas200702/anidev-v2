/**
 * Unit tests for the All-tab ranking of the quick-search modal.
 *
 * @module shared/__tests__/components/quick-search-ranking
 */
import { describe, expect, it } from 'vitest'
import {
  getMatchScore,
  rankGroups,
} from '@components/quick-search/rows/ranking'
import type {
  QuickSearchGroup,
  QuickSearchRow,
} from '@components/quick-search/types'

const row = (type: QuickSearchRow['type'], title: string, subtitle?: string) =>
  ({
    id: `${type}-${title}`,
    type,
    title,
    subtitle,
    meta: '',
    thumb: 'poster',
    href: '/',
  }) as QuickSearchRow

const group = (type: QuickSearchGroup['type'], ...titles: string[]) =>
  ({
    type,
    label: type,
    rows: titles.map((title) => row(type, title)),
  }) as QuickSearchGroup

describe('getMatchScore', () => {
  it('ranks exact > prefix > word start > contains > none', () => {
    const scores = [
      'YOASOBI',
      'Yoasobi Live',
      'Say You to Yoasobi',
      'xyoasobix',
      'Nope',
    ].map((title) => getMatchScore('yoasobi', row('anime', title)))
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
    expect(new Set(scores).size).toBe(5)
  })

  it('ignores case, accents and punctuation, and reads the subtitle', () => {
    expect(getMatchScore('pokemon', row('anime', 'Pokémon'))).toBe(
      getMatchScore('pokemon', row('anime', 'Pokemon'))
    )
    expect(
      getMatchScore(
        'sousou no frieren',
        row('anime', "Frieren: Beyond Journey's End", 'Sousou no Frieren')
      )
    ).toBe(
      getMatchScore('sousou no frieren', row('anime', 'Sousou no Frieren'))
    )
  })
})

describe('rankGroups', () => {
  it('moves the section with the best match first', () => {
    const ranked = rankGroups('yoasobi', [
      group('anime', 'Say You to Yoasobi Animation'),
      group('characters', 'Eisen'),
      group('artists', 'YOASOBI'),
    ])
    expect(ranked.map(({ type }) => type)).toEqual([
      'artists',
      'anime',
      'characters',
    ])
  })

  it('orders rows inside a section by match, keeping ties stable', () => {
    const [ranked] = rankGroups('madhouse', [
      group('studios', 'Mad Box', 'Madhouse', 'Mad Cat'),
    ])
    expect(ranked.rows.map(({ title }) => title)).toEqual([
      'Madhouse',
      'Mad Box',
      'Mad Cat',
    ])
  })

  it('keeps the catalog order when every section matches equally', () => {
    const ranked = rankGroups('frieren', [
      group('anime', 'Frieren'),
      group('manga', 'Frieren'),
    ])
    expect(ranked.map(({ type }) => type)).toEqual(['anime', 'manga'])
  })
})
