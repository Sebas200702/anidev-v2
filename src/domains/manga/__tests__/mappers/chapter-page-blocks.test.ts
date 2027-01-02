/**
 * Unit tests for the chapter page blocks mapper.
 *
 * @module domains/manga/__tests__/mappers/chapter-page-blocks
 */
import { chapterCoverUrl } from '@manga/utils/manga-chapter-cover'
import {
  formatMangaStatus,
  mapChapterPageBlocks,
} from '@manga/mappers/chapter-page-blocks'
import type { MangaFullDetails } from '@manga/types'
import { describe, expect, it } from 'vitest'

const chapter = (id: number, number: number, title: string | null) => ({
  id,
  number,
  language: 'en',
  title,
  pageCount: id === 2 ? 19 : null,
  providers: [],
})

const manga = {
  malId: 2,
  slug: 'berserk',
  title: 'Berserk',
  titleEnglish: 'Berserk',
  titleJapanese: 'ベルセルク',
  type: 'Manga',
  status: 'Publishing',
  year: 1989,
  chapters: null,
  volumes: 42,
  score: 9.47,
  serialization: 'Young Animal',
  synopsis: 'Guts, a former mercenary…',
  imageUrl: '/media/manga/2/cover',
  genres: [{ malId: 1, name: 'Action' }],
  themes: [{ malId: 58, name: 'Gore' }],
  staff: [
    {
      staffId: 1868,
      name: 'Miura, Kentarou',
      role: 'Story & Art',
      imageUrl: '',
    },
  ],
} as unknown as MangaFullDetails

const input = {
  malId: 2,
  chapterId: 2,
  number: 118,
  language: 'en',
  chapters: [
    { ...chapter(3, 119, ''), volume: 12 },
    chapter(2, 118, 'Inhumane'),
    chapter(1, 117, 'Fate'),
  ],
  manga,
  hrefFor: (id: number | string) => `/manga/2/chapter/${id}`,
}

describe('mapChapterPageBlocks', () => {
  it('describes the chapter with its neighbours', () => {
    const { context } = mapChapterPageBlocks(input)
    expect(context).toMatchObject({
      kind: 'chapter',
      aspect: 'page',
      code: 'Ch. 118',
      title: 'Inhumane',
      description: null,
    })
    expect(context.meta).toEqual([
      { icon: 'language', label: 'EN' },
      { icon: 'book', label: '19 pages' },
    ])
    expect(context.nav).toEqual({
      previous: {
        label: 'Ch. 117',
        title: 'Fate',
        href: '/manga/2/chapter/1',
        imageUrl: chapterCoverUrl(2, null),
      },
      next: {
        label: 'Ch. 119 · Next',
        title: 'Chapter 119',
        href: '/manga/2/chapter/3',
        imageUrl: chapterCoverUrl(2, 12),
      },
    })
  })

  it('describes the manga in the entity card', () => {
    const { entity } = mapChapterPageBlocks(input)
    expect(entity).toMatchObject({
      kind: 'manga',
      title: 'Berserk',
      titleEnglish: 'Berserk',
      titleJapanese: 'ベルセルク',
      href: '/manga/2/berserk',
      altTitle: undefined,
      imageUrl: '/media/manga/2/cover',
      genres: ['Action', 'Gore'],
      synopsis: 'Guts, a former mercenary…',
    })
    expect(entity?.meta).toEqual([
      { icon: 'star', label: '9.47', tone: 'accent' },
      { icon: 'artist', label: 'Miura, Kentarou' },
      { icon: 'book', label: 'Manga · 42 vol' },
      { icon: 'calendar', label: 'Publishing · 1989' },
      { icon: 'magazine', label: 'Young Animal' },
    ])
  })

  it('falls back to a bare title without the manga record', () => {
    const { context, entity } = mapChapterPageBlocks({ ...input, manga: null })
    expect(entity).toBeUndefined()
    expect(context.imageUrl).toBeUndefined()
  })

  it.each([
    ['CURRENTLY_PUBLISHING', 'Publishing'],
    ['FINISHED', 'Finished'],
    ['Publishing', 'Publishing'],
    ['on_hiatus', 'On hiatus'],
  ])('reads the status %s as %s', (status, label) => {
    expect(formatMangaStatus(status)).toBe(label)
  })
})
