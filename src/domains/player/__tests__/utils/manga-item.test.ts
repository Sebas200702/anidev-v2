/**
 * Unit tests for the manga queue item builder.
 *
 * @module domains/player/__tests__/utils/manga-item
 */
import { createMangaItem, getChapterHref } from '@player/utils/manga-item'
import { describe, expect, it } from 'vitest'

describe('createMangaItem', () => {
  it('builds a manual-advance chapter item keyed by the chapter', () => {
    const item = createMangaItem({
      malId: 2,
      chapterId: '118',
      chapterNumber: 118,
      language: 'es',
      title: 'Frieren',
      artworkUrl: '/media/manga/2/cover',
      mangaType: 'manga',
    })
    expect(item).toMatchObject({
      kind: 'manga',
      resourceId: 'manga:118',
      title: 'Frieren',
      subtitle: 'Cap. 118',
      transition: { crossfadeSeconds: 0, autoAdvance: false },
      payload: {
        sourceId: 'api',
        mangaId: '2',
        chapterId: '118',
        language: 'es',
        mangaType: 'manga',
      },
    })
    expect(item.uid).toBeTruthy()
  })
})

describe('getChapterHref', () => {
  it('points at the chapter route of the manga', () => {
    expect(getChapterHref('2', '118')).toBe('/manga/2/chapter/118')
  })
})
