import { createTvModel, reduceTv, type TvModel } from '@player/cast/tv-screen'
import { toTvFacts } from '@player/services/manga-session/tv'
import { describe, expect, it } from 'vitest'

const pages = [0, 1, 2, 3, 4, 5, 6].map((index) => ({
  index,
  url: `/p/${index}`,
}))

const state = (over: object) =>
  ({
    status: 'ready',
    position: 1,
    total: pages.length,
    pages,
    reading: { direction: 'rtl', mode: 'double' },
    isNarrow: false,
    animation: 'slide',
    lastStep: 'next',
    chapters: [],
    languages: [],
    ...over,
  }) as unknown as Parameters<typeof toTvFacts>[0]

const reading = (over: object): TvModel => ({
  ...createTvModel(),
  chapter: { title: 'B', isRtl: false, page: 2, total: 7, ...over },
})

const press = (model: TvModel, key: string) =>
  reduceTv(model, { type: 'key', key, now: 0 })

describe('the reading mode of the page, on the TV', () => {
  it('shows the same pair of pages and the ones after', () => {
    expect(toTvFacts(state({}))).toMatchObject({
      isDouble: true,
      pageUrl: '/p/1',
      spreadUrl: '/p/2',
      ahead: ['/p/3', '/p/4', '/p/5'],
      animation: 'slide',
      step: 'next',
    })
    expect(toTvFacts(state({ position: 0 })).spreadUrl).toBeUndefined()
  })

  it('shows one page on a narrow screen', () => {
    expect(toTvFacts(state({ isNarrow: true })).isDouble).toBe(false)
  })

  it('answers a page turn before the page arrives', () => {
    expect(press(reading({}), 'ArrowRight').model.isTurning).toBe(true)
    expect(press(reading({ page: 1 }), 'ArrowLeft').model.isTurning).not.toBe(
      true
    )
  })

  it('scrolls a vertical chapter with up and down', () => {
    const strip = reading({ isVertical: true })

    expect(press(strip, 'ArrowDown').command).toEqual({
      type: 'scroll',
      to: 'down',
    })
  })
})
