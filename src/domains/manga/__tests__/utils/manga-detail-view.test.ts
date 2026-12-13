/**
 * Unit tests for the manga detail view mappers.
 *
 * @module domains/manga/__tests__/utils/manga-detail-view
 */
import { describe, expect, it } from 'vitest'
import type { MangaFullDetails } from '@manga/types'
import {
  buildMangaInfoRows,
  getMangaTagLinks,
  toCastCharacters,
  toRelatedRows,
  toStaffCredits,
} from '@manga/utils/manga-detail-view'
import { buildMangaIdHref } from '@manga/utils/manga-chapter-href'

describe('manga detail view', () => {
  it('builds the short and the reader links', () => {
    expect(buildMangaIdHref(2)).toBe('/manga/2')
  })

  it('maps cast to anime cast characters with their voices', () => {
    const [character] = toCastCharacters([
      {
        characterId: 422,
        name: 'Guts',
        role: 'Main',
        imageUrl: '/c.jpg',
        voiceActors: [
          {
            staffId: 9,
            name: 'Nakata, Jouji',
            language: 'Japanese',
            imageUrl: '',
          },
        ],
      },
    ])
    expect(character).toMatchObject({ malId: 422, name: 'Guts', role: 'Main' })
    expect(character?.voiceActors?.[0]).toMatchObject({
      language: 'Japanese',
      person: { malId: 9, name: 'Nakata, Jouji' },
    })
  })

  it('groups staff credits by person', () => {
    const credits = toStaffCredits([
      { staffId: 1, name: 'Miura, Kentarou', role: 'Story', imageUrl: '' },
      { staffId: 1, name: 'Miura, Kentarou', role: 'Art', imageUrl: '' },
      { staffId: 1, name: 'Miura, Kentarou', role: 'Art', imageUrl: '' },
    ])
    expect(credits).toHaveLength(1)
    expect(credits[0]?.positions).toEqual(['Story', 'Art'])
  })

  it('links serialization to the magazine catalog view', () => {
    const rows = buildMangaInfoRows({
      type: 'Manga',
      status: 'Publishing',
      volumes: 42,
      chapters: null,
      serialization: 'Young Animal',
      publishedFrom: '1989-08-25T00:00:00Z',
      publishers: [
        { producerId: 83, name: 'Young Animal', role: 'serialization' },
        { producerId: 5, name: 'Hakusensha', role: 'publisher' },
      ],
    } as unknown as MangaFullDetails)
    expect(rows.map(({ label }) => label)).toEqual([
      'Type',
      'Status',
      'Volumes',
      'Serialization',
      'Published',
    ])
    expect(rows.find(({ label }) => label === 'Serialization')?.links).toEqual([
      { name: 'Young Animal', href: '/search/manga/magazine-83' },
    ])
  })

  it('links genres, demographics and themes to catalog views, once each', () => {
    const links = getMangaTagLinks({
      genres: [{ malId: 1, name: 'Action' }],
      themes: [
        { malId: 2, name: 'Gore' },
        { malId: 1, name: 'Action' },
      ],
      demographics: [{ malId: 3, name: 'Seinen' }],
    })
    expect(links).toEqual([
      { name: 'Action', href: '/search/manga/genre-action' },
      { name: 'Gore', href: '/search/manga/q-gore' },
      { name: 'Seinen', href: '/search/manga/demo-seinen' },
    ])
  })

  it('turns related works into book rows linked to their page', () => {
    const rows = toRelatedRows([
      {
        relation: 'Sequel',
        entry: [
          { mangaId: 7, title: 'Berserk Gaiden', url: 'https://x.test/7' },
        ],
      },
      {
        relation: 'Other',
        entry: [
          { mangaId: 7, title: 'Berserk Gaiden', url: 'https://x.test/7' },
        ],
      },
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      href: '/manga/7',
      meta: 'SEQUEL',
      thumb: 'book',
    })
  })
})
