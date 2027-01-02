/**
 * Continue list mapper: rows to cards, merged newest first.
 *
 * @module domains/user/__tests__/mappers/continue
 */
import { describe, expect, it } from 'vitest'
import {
  CONTINUE_LIMIT,
  mapContinueAnime,
  mapContinueManga,
  shownChapterOf,
  mergeContinue,
} from '@user/mappers/continue'

const animeRow = (over = {}) => ({
  animeId: 20,
  title: 'Naruto',
  titleEnglish: 'Naruto' as string | null,
  titleJapanese: 'ナルト' as string | null,
  episodeId: 900,
  episodeNumber: 4,
  episodeTitle: 'Sasuke and Sakura' as string | null,
  progressSeconds: 600,
  durationSeconds: 1440 as number | null,
  finished: false,
  nextEpisodeId: null as number | null,
  nextEpisodeNumber: null as number | null,
  nextEpisodeTitle: null as string | null,
  updatedAt: new Date('2026-12-01T10:00:00Z'),
  ...over,
})

const mangaRow = (over = {}) => ({
  mangaId: 13,
  title: 'One Piece',
  titleEnglish: 'One Piece' as string | null,
  titleJapanese: 'ワンピース' as string | null,
  source: 'mangadex',
  chapterId: '1234',
  chapterNumber: 12.5 as number | null,
  page: 3,
  pageCount: 20,
  finished: false,
  nextChapterId: null as number | null,
  nextChapterNumber: null as number | null,
  nextMissingNumber: null as number | null,
  updatedAt: new Date('2026-12-02T10:00:00Z'),
  ...over,
})

describe('mapContinueAnime', () => {
  it('builds the episode card with thumbnail, poster and resume link', () => {
    expect(mapContinueAnime(animeRow())).toEqual({
      kind: 'anime',
      animeId: 20,
      title: 'Naruto',
      titleEnglish: 'Naruto',
      titleJapanese: 'ナルト',
      posterUrl: '/media/anime/20/poster/large?source=myanimelist&r=2',
      episodeId: 900,
      episodeNumber: 4,
      episodeTitle: 'Sasuke and Sakura',
      thumbnailUrl: '/media/episode/900/thumbnail?r=2',
      progressSeconds: 600,
      durationSeconds: 1440,
      href: '/anime/20/episode/4',
      updatedAt: '2026-12-01T10:00:00.000Z',
    })
  })

  it('keeps an unknown duration as null', () => {
    expect(
      mapContinueAnime(animeRow({ durationSeconds: null })).durationSeconds
    ).toBeNull()
  })
})

describe('mapContinueManga', () => {
  it('builds the page card with the page-thumb image and chapter link', () => {
    const item = mapContinueManga(mangaRow())
    expect(item).toMatchObject({
      kind: 'manga',
      mangaId: 13,
      title: 'One Piece',
      titleEnglish: 'One Piece',
      titleJapanese: 'ワンピース',
      coverUrl: expect.stringContaining('/media/manga/13/cover/large?r=2'),
      source: 'mangadex',
      chapterId: '1234',
      chapterNumber: 12.5,
      page: 3,
      pageCount: 20,
      href: '/manga/13/chapter/1234',
      updatedAt: '2026-12-02T10:00:00.000Z',
    })
    const thumb = new URL(item.pageImageUrl, 'http://x')
    expect(thumb.pathname).toBe('/api/manga/13/page-thumb')
    expect(Object.fromEntries(thumb.searchParams)).toEqual({
      source: 'mangadex',
      chapter: '1234',
      page: '3',
    })
  })

  it('encodes a numbered chapter id and keeps a null chapter number', () => {
    const item = mapContinueManga(
      mangaRow({ chapterId: 'n10.5', chapterNumber: null })
    )
    expect(item.chapterNumber).toBeNull()
    expect(item.href).toBe('/manga/13/chapter/n10.5')
    expect(
      new URL(item.pageImageUrl, 'http://x').searchParams.get('chapter')
    ).toBe('n10.5')
  })
})

describe('mergeContinue', () => {
  it('orders anime and manga together, newest first', () => {
    const merged = mergeContinue(
      [
        mapContinueAnime(animeRow({ animeId: 1, updatedAt: new Date(3000) })),
        mapContinueAnime(animeRow({ animeId: 2, updatedAt: new Date(1000) })),
      ],
      [mapContinueManga(mangaRow({ mangaId: 9, updatedAt: new Date(2000) }))]
    )
    expect(merged.map((item) => item.kind)).toEqual(['anime', 'manga', 'anime'])
  })

  it('caps the list', () => {
    const many = Array.from({ length: 15 }, (_, index) =>
      mapContinueAnime(animeRow({ animeId: index, updatedAt: new Date(index) }))
    )
    const more = Array.from({ length: 15 }, (_, index) =>
      mapContinueManga(mangaRow({ mangaId: index, updatedAt: new Date(index) }))
    )
    expect(mergeContinue(many, more)).toHaveLength(CONTINUE_LIMIT)
    expect(CONTINUE_LIMIT).toBe(20)
  })
})

describe('mapContinueAnime after a finished episode', () => {
  it('offers the next episode from the start', () => {
    const item = mapContinueAnime(
      animeRow({
        progressSeconds: 1440,
        finished: true,
        nextEpisodeId: 901,
        nextEpisodeNumber: 5,
        nextEpisodeTitle: 'Next one',
      })
    )
    expect(item).toMatchObject({
      episodeId: 901,
      episodeNumber: 5,
      episodeTitle: 'Next one',
      thumbnailUrl: '/media/episode/901/thumbnail?r=2',
      progressSeconds: 0,
      durationSeconds: null,
      href: '/anime/20/episode/5',
      updatedAt: '2026-12-01T10:00:00.000Z',
    })
  })

  it('keeps the stopped episode while it is unfinished', () => {
    expect(
      mapContinueAnime(animeRow({ finished: false, nextEpisodeId: 901 }))
    ).toMatchObject({ episodeNumber: 4, progressSeconds: 600 })
  })
})

describe('mapContinueManga after a finished chapter', () => {
  it('offers the next chapter at page 0 with the same source', () => {
    const item = mapContinueManga(
      mangaRow({
        page: 19,
        finished: true,
        nextChapterId: 1300,
        nextChapterNumber: 13,
      })
    )
    expect(item).toMatchObject({
      source: 'mangadex',
      chapterId: '1300',
      chapterNumber: 13,
      page: 0,
      pageCount: 0,
      href: '/manga/13/chapter/1300',
      updatedAt: '2026-12-02T10:00:00.000Z',
    })
    const thumb = new URL(item.pageImageUrl, 'http://x')
    expect(thumb.searchParams.get('chapter')).toBe('1300')
    expect(thumb.searchParams.get('page')).toBe('0')
  })

  it('offers the chapter with no source instead of the one after it', () => {
    const row = {
      finished: true,
      nextChapterId: 1300,
      nextChapterNumber: 14,
      nextMissingNumber: 13,
    }
    expect(mapContinueManga(mangaRow(row))).toMatchObject({
      chapterId: 'n13',
      chapterNumber: 13,
      href: '/manga/13/chapter/n13',
    })
    expect(
      mapContinueManga(mangaRow({ ...row, nextMissingNumber: 15 }))
    ).toMatchObject({ chapterId: '1300', chapterNumber: 14 })
  })

  it('draws the cover of the volume of the chapter it shows', () => {
    const row = mangaRow({
      finished: true,
      nextChapterId: 1300,
      nextChapterNumber: 14,
    })
    expect(shownChapterOf(row)).toEqual({ malId: 13, number: 14 })
    expect(shownChapterOf(mangaRow()).number).toBe(12.5)
    expect(mapContinueManga(row, 3).coverUrl).toContain(
      '/media/manga/13/volume/3'
    )
    expect(mapContinueManga(row, null).coverUrl).toContain(
      '/media/manga/13/cover/large'
    )
  })

  it('keeps the stopped chapter while it is unfinished', () => {
    expect(
      mapContinueManga(mangaRow({ finished: false, nextChapterId: 1300 }))
    ).toMatchObject({ chapterId: '1234', page: 3 })
  })
})
