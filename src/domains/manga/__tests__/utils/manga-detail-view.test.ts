/**
 * Unit tests for the manga detail view mappers.
 *
 * @module domains/manga/__tests__/utils/manga-detail-view
 */
import { describe, expect, it } from 'vitest'
import type { MangaFullDetails } from '@manga/types'
import { buildMangaInfoRows } from '@manga/utils/manga-detail-view'

describe('manga detail view', () => {
  it('links serialization to the magazine catalog view', () => {
    const rows = buildMangaInfoRows({
      type: 'manga',
      status: 'publishing',
      volumes: 42,
      chapters: null,
      serialization: 'Young Animal',
      publishedFrom: '1989-08-25T00:00:00Z',
      publishedTo: null,
      demographics: [],
      staff: [],
      publishers: [
        { producerId: 83, name: 'Young Animal', role: 'serialization' },
        { producerId: 5, name: 'Hakusensha', role: 'publisher' },
      ],
    } as unknown as MangaFullDetails)
    expect(rows.map(({ label }) => label)).toEqual([
      'Type',
      'Volumes',
      'Status',
      'Published',
      'Serialization',
    ])
    expect(rows.find(({ label }) => label === 'Serialization')?.links).toEqual([
      { name: 'Young Animal', href: '/search/manga/magazine-83' },
    ])
  })

  it('formats values like the mockup information card', () => {
    const rows = buildMangaInfoRows({
      type: 'manga',
      status: 'finished',
      volumes: 20,
      chapters: 181,
      serialization: null,
      publishedFrom: '2016-08-01T00:00:00Z',
      publishedTo: '2020-06-15T00:00:00Z',
      demographics: [{ name: 'Shounen' }],
      staff: [
        { staffId: 1, name: 'Shirai, Kaiu', role: 'Story' },
        { staffId: 2, name: 'Demizu, Posuka', role: 'Art' },
        { staffId: 3, name: 'Editor, Some', role: 'Editor' },
      ],
      publishers: [],
    } as unknown as MangaFullDetails)
    const byLabel = Object.fromEntries(rows.map((r) => [r.label, r.value]))
    expect(byLabel).toEqual({
      Type: 'Manga',
      Chapters: '181 · 20 volumes',
      Status: 'Finished',
      Published: 'Aug 2016 – Jun 2020',
      Authors: 'Shirai, Kaiu (Story), Demizu, Posuka (Art)',
      Audience: 'Shounen',
    })
  })

  it('shows an open-ended range for a publishing manga', () => {
    const rows = buildMangaInfoRows({
      type: 'manga',
      status: 'publishing',
      volumes: null,
      chapters: null,
      publishedFrom: '2020-04-01T00:00:00Z',
      publishedTo: null,
      demographics: [],
      staff: [],
      publishers: [],
    } as unknown as MangaFullDetails)
    expect(rows.find(({ label }) => label === 'Published')?.value).toBe(
      'Apr 2020 – Present'
    )
  })
})
