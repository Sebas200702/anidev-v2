import { describe, expect, it } from 'vitest'
import {
  getItemShare,
  isFinished,
  mergeContinueItems,
} from '@search/components/continue-shelf/merge'
import { toCardView } from '@search/components/continue-shelf/view-model'
import { anime, manga } from './support'

describe('mergeContinueItems', () => {
  it('keeps the newest entry per title', () => {
    const older = anime(1, { updatedAt: '2026-12-01T10:00:00.000Z' })
    const newer = anime(1, {
      episodeNumber: 5,
      updatedAt: '2026-12-02T10:00:00.000Z',
    })
    expect(mergeContinueItems([newer, older], 20)).toEqual([newer])
    expect(mergeContinueItems([older, newer], 20)).toEqual([newer])
  })

  it('prefers the first listed on a tie and handles bad dates', () => {
    const account = anime(1, { title: 'account' })
    const device = anime(1, { title: 'device' })
    expect(mergeContinueItems([account, device], 20)[0].title).toBe('account')
    const bad = anime(2, { updatedAt: 'nope' })
    expect(mergeContinueItems([bad], 20)).toEqual([bad])
  })

  it('drops a title whose newest entry is finished', () => {
    const done = anime(1, { progressSeconds: 1400 })
    const readDone = manga(2, { page: 19 })
    expect(mergeContinueItems([done, readDone, anime(3)], 20)).toEqual([
      anime(3),
    ])
  })

  it('sorts newest first and caps the list', () => {
    const items = Array.from({ length: 25 }, (_, index) =>
      anime(index + 1, {
        updatedAt: new Date(Date.UTC(2026, 11, 1, 0, index)).toISOString(),
      })
    )
    const merged = mergeContinueItems(items, 20)
    expect(merged).toHaveLength(20)
    expect(merged[0].kind === 'anime' && merged[0].animeId).toBe(25)
  })

  it('mixes anime and manga with the same id as separate titles', () => {
    expect(mergeContinueItems([anime(1), manga(1)], 20)).toHaveLength(2)
  })
})

describe('progress share', () => {
  it('is 0 without a duration or page count', () => {
    expect(getItemShare(anime(1, { durationSeconds: null }))).toBe(0)
    expect(getItemShare(manga(1, { pageCount: 0 }))).toBe(0)
    expect(isFinished(anime(1, { durationSeconds: null }))).toBe(false)
  })
})

describe('toCardView', () => {
  it('prints an anime episode with the time left', () => {
    expect(toCardView(anime(1))).toEqual({
      kind: 'anime',
      id: 1,
      href: '/anime/1/episode/4',
      title: 'Anime 1',
      titleEnglish: null,
      titleJapanese: null,
      imageUrl: '/thumb/1',
      fallbackUrl: '/poster/1',
      label: 'Episode 4',
      detail: '14 min left',
      duration: '24 min',
      percent: 42,
    })
  })

  it('falls back to the poster, then to no image, and no time left', () => {
    const view = toCardView(
      anime(1, { thumbnailUrl: null, durationSeconds: null })
    )
    expect(view).toMatchObject({
      imageUrl: '/poster/1',
      detail: '',
      duration: '',
      percent: 0,
    })
    expect(
      toCardView(anime(1, { thumbnailUrl: null, posterUrl: null })).imageUrl
    ).toBe('')
    expect(toCardView(anime(1, { progressSeconds: 1439 })).detail).toBe(
      '1 min left'
    )
  })

  it('prints a manga chapter with its page', () => {
    expect(toCardView(manga(2))).toEqual({
      kind: 'manga',
      id: 2,
      href: '/manga/2/chapter/42',
      title: 'Manga 2',
      titleEnglish: null,
      titleJapanese: null,
      imageUrl: '/cover/2',
      fallbackUrl: '/cover/2',
      label: 'Chapter 12',
      detail: 'Page 7 of 20',
      duration: '',
      percent: 35,
    })
  })

  it('falls back to the cover and a bare chapter label', () => {
    const view = toCardView(
      manga(2, { pageImageUrl: null, chapterNumber: null, pageCount: 0 })
    )
    expect(view).toMatchObject({
      imageUrl: '/cover/2',
      label: 'Chapter',
      detail: '',
    })
    expect(
      toCardView(manga(2, { pageImageUrl: null, coverUrl: null })).imageUrl
    ).toBe('/media/manga/2/cover/large?r=2')
  })
})
