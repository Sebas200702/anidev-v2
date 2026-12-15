import { describe, expect, it, vi } from 'vitest'

vi.mock('@anime/components/anime-info-aside/helpers', () => ({
  formatAiredRange: (from: string | null, to: string | null) =>
    from ? `Aug 1989 – ${to ? 'Feb 2021' : '?'}` : undefined,
}))

import {
  buildMangaInfoRows,
  buildMangaKicker,
  buildMangaStat,
  buildMangaTags,
  formatMangaType,
  formatPublished,
} from '@manga/utils/manga-page/helpers'
import type { MangaFullDetails } from '@manga/types'

const full = (over: Partial<MangaFullDetails> = {}) =>
  ({
    type: 'light_novel',
    year: 1989,
    status: 'currently_publishing',
    publishedFrom: '1989-08-25',
    publishedTo: null,
    serialization: 'Young Animal',
    publishers: [
      { producerId: 2, name: 'Young Animal', role: 'serialization' },
    ],
    demographics: [{ malId: 41, name: 'Seinen' }],
    chapters: null,
    volumes: 0,
    source: null,
    members: 816511,
    favorites: null,
    ...over,
  }) as MangaFullDetails

describe('manga page helpers', () => {
  it('formats the type, kicker and open publication range', () => {
    expect(formatMangaType('light_novel')).toBe('Light novel')
    expect(buildMangaKicker(full())).toBe('Light novel · 1989 · Publishing')
    expect(formatPublished(full())).toBe('Aug 1989 – present')
    expect(formatPublished(full({ status: 'finished' }))).toBe('Aug 1989')
  })

  it('shows the score box only for scored works, with known notes', () => {
    expect(buildMangaStat(full({ score: null }))).toBeUndefined()
    expect(
      buildMangaStat(
        full({ score: 9.464, scoredBy: 408387, popularityRank: 1 })
      )
    ).toEqual({
      label: 'Score',
      value: '9.46',
      isScore: true,
      note: '408,387 votes · Popularity #1',
    })
  })

  it('links the magazine and demographic, leaving unknown rows empty', () => {
    const rows = Object.fromEntries(
      buildMangaInfoRows(full()).map(({ label, ...rest }) => [label, rest])
    )
    expect(rows.Serialization).toEqual({
      value: 'Young Animal',
      href: '/magazine/2/young-animal',
    })
    expect(rows.Demographic).toEqual({
      value: 'Seinen',
      href: '/search/manga/demo-seinen',
    })
    expect(rows.Members.value).toBe('816,511')
    expect(rows.Chapters.value).toBe('')
    expect(rows.Volumes.value).toBe('')
    expect(rows.Source.value).toBe('')
  })

  it('builds search tag links', () => {
    expect(buildMangaTags([{ name: 'Slice of Life' }], 'genre')).toEqual([
      { name: 'Slice of Life', href: '/search/manga/genre-slice-of-life' },
    ])
  })
})
