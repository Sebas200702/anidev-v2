/**
 * Unit tests for the add-to-queue request of a search row.
 *
 * @module domains/search/__tests__/utils/row-queue-request
 */
import type { SearchResultRow } from '@search/mappers/search-result-row'
import { getRowQueueRequest } from '@search/utils/row-queue-request'
import { describe, expect, it } from 'vitest'

const row = (over: Partial<SearchResultRow>): SearchResultRow => ({
  id: 'r',
  key: 'r',
  type: 'anime',
  title: 'Frieren',
  meta: '',
  thumb: 'poster',
  ...over,
})

describe('getRowQueueRequest', () => {
  it('reads anime and manga ids from their links', () => {
    expect(
      getRowQueueRequest(row({ href: '/anime/52991', imageUrl: '/p.webp' }))
    ).toEqual({
      kind: 'anime',
      malId: 52991,
      title: 'Frieren',
      artworkUrl: '/p.webp',
    })
    expect(
      getRowQueueRequest(row({ type: 'manga', href: '/manga/2/berserk' }))
    ).toEqual({ kind: 'manga', malId: 2, title: 'Frieren' })
  })

  it('adds a song by its audio URL', () => {
    expect(
      getRowQueueRequest(
        row({
          type: 'music',
          title: 'Idol',
          subtitle: 'YOASOBI',
          audioUrl: '/media/music/7/audio',
        })
      )
    ).toEqual({
      kind: 'music',
      audioUrl: '/media/music/7/audio',
      title: 'Idol',
      artist: 'YOASOBI',
    })
  })

  it('has nothing to add for other catalogs or rows without ids', () => {
    expect(
      getRowQueueRequest(row({ type: 'studios', href: '/studio/1' }))
    ).toBeUndefined()
    expect(getRowQueueRequest(row({ href: '/search?q=x' }))).toBeUndefined()
    expect(getRowQueueRequest(row({ type: 'music' }))).toBeUndefined()
  })
})
