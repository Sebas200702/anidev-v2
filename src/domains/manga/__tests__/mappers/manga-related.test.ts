import { describe, expect, it, vi } from 'vitest'

vi.mock('@media/mappers/media-url', () => ({ buildMediaUrl: () => 'url' }))
vi.mock('@config', () => ({ config: { baseUrl: 'http://localhost' } }))

import {
  classifyMangaRelations,
  sharesTitleWord,
} from '@manga/mappers/manga-related'
import type { MangaRelationRow } from '@manga/repositories/manga-related'
import type { MangaDB } from '@manga/types'

const row = (
  malId: number,
  title: string,
  relationType: string,
  animeTitle?: string
): MangaRelationRow => ({
  relationType,
  target: { malId, title, titleEnglish: null, type: 'manga' } as MangaDB,
  isAdult: false,
  anime: animeTitle ? { title: animeTitle, titleEnglish: null } : null,
})

describe('sharesTitleWord', () => {
  it('matches franchise words and ignores short or stop words', () => {
    expect(sharesTitleWord(['Berserk'], ['Kenpuu Denki Berserk'])).toBe(true)
    expect(sharesTitleWord(['Berserk'], ['Pita-Ten'])).toBe(false)
    expect(sharesTitleWord(['One Piece'], ['The Story of Zoro'])).toBe(false)
    expect(sharesTitleWord(['Berserk'], [null, undefined])).toBe(false)
  })
})

describe('classifyMangaRelations', () => {
  const titles = ['Berserk']

  it('files anime ids apart and drops the unmatched collisions', () => {
    const { animeIds, works } = classifyMangaRelations(titles, [
      row(33, 'Pita-Ten', 'Other', 'Kenpuu Denki Berserk'),
      row(
        12115,
        'Under Grand Hotel dj',
        'Other',
        'Berserk: Ougon Jidai-hen III'
      ),
      row(40, 'Unrelated', 'Other', 'Something Else'),
      row(92299, 'Berserk: Shinen no Kami 2', 'Other'),
    ])
    expect(animeIds).toEqual([33, 12115])
    expect(works.map(({ manga }) => manga.malId)).toEqual([92299])
  })

  it('trusts typed manga relations even when an anime shares the id', () => {
    const { animeIds, works } = classifyMangaRelations(titles, [
      row(77, 'Berserk Gaiden', 'Spin-off', 'Other Anime'),
      row(78, 'Different Name', 'Sequel', 'Another Anime'),
    ])
    expect(animeIds).toEqual([])
    expect(works).toHaveLength(2)
  })

  it('orders closest relations first and deduplicates by id', () => {
    const { works } = classifyMangaRelations(titles, [
      row(1, 'Berserk A', 'Other'),
      row(2, 'Berserk B', 'Sequel'),
      row(1, 'Berserk A', 'Prequel'),
    ])
    expect(works.map(({ relation }) => relation)).toEqual(['Prequel', 'Sequel'])
  })

  it('hides adult manga but keeps the anime that shares their id', () => {
    const adult = { ...row(5, 'Berserk Adult', 'Sequel'), isAdult: true }
    const sharedId = {
      ...row(6, 'Adult Doujin', 'Other', 'Berserk Movie'),
      isAdult: true,
    }
    const { animeIds, works } = classifyMangaRelations(titles, [
      adult,
      sharedId,
    ])
    expect(works).toEqual([])
    expect(animeIds).toEqual([6])
  })
})
