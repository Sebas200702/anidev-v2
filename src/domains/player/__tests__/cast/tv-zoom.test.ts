import {
  createTvModel,
  holdsBack,
  reduceTv,
  tvView,
  type TvModel,
} from '@player/cast/tv-screen'
import { tvPages } from '@player/services/manga-session/tv-pages'
import type { MangaSessionState } from '@player/services/manga-session/types'
import { describe, expect, it } from 'vitest'

const reading: TvModel = {
  ...createTvModel(),
  chapter: {
    title: 'Manga',
    number: 1,
    page: 2,
    total: 10,
    isRtl: false,
    languages: [],
    pageUrl: '/p/2',
  },
}

const press = (model: TvModel, key: string) =>
  reduceTv(model, { type: 'key', key, now: 1000 })

describe('zoom on a page of the TV', () => {
  const zoomed = press(reading, 'Enter').model

  it('goes in and out with OK', () => {
    expect(zoomed.isZoomed).toBe(true)
    expect(press(zoomed, 'Enter').model.isZoomed).toBe(false)
  })

  it('scrolls the zoomed page with up and down', () => {
    expect(press(zoomed, 'ArrowDown').command).toEqual({
      type: 'scroll',
      to: 'down',
    })
  })

  it('leaves the zoom with Back', () => {
    const left = press(zoomed, 'BrowserBack').model

    expect(left.isZoomed).toBe(false)
    expect(left.isLeaving).toBeFalsy()
    expect(holdsBack(zoomed, 1_000_000)).toBe(true)
    expect(tvView(zoomed, 1000).isLeaving).toBeFalsy()
  })
})

describe('a vertical chapter', () => {
  it('is one by its layout too, not only by its direction', () => {
    const state = {
      position: 0,
      pages: [{ index: 0, url: '/p/1' }],
      reading: { mode: 'vertical', direction: 'rtl' },
      isNarrow: false,
    } as unknown as MangaSessionState

    expect(tvPages(state).isVertical).toBe(true)
  })
})
