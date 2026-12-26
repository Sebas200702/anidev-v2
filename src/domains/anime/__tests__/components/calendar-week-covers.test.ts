// @vitest-environment happy-dom
/**
 * Unit tests for the sized calendar covers, on the server and in the browser.
 *
 * @module domains/anime/__tests__/components/calendar-week-covers
 */
import {
  paintDayTabs,
  paintKindLinks,
} from '@anime/components/calendar-week/client/tabs'
import {
  dayCoverUrl,
  nextPosterUrl,
} from '@anime/components/calendar-week/cover-url'
import type { AgendaDay } from '@anime/utils/calendar-agenda'
import { beforeEach, describe, expect, it } from 'vitest'

const poster = '/media/anime/1/poster/large'
const day = (cover: string): AgendaDay => ({
  date: '2026-01-05',
  episodes: 1,
  chapters: 0,
  covers: [cover],
})
const image = () => document.querySelector('img') as HTMLImageElement
const paint = (cover: string) =>
  paintDayTabs(document.body, [day(cover)], '2026-01-05', '2026-01-05')

describe('calendar cover urls', () => {
  it('asks only for the pixels each slot draws', () => {
    expect(dayCoverUrl(poster)).toBe(`${poster}?w=96`)
    expect(nextPosterUrl(poster)).toBe(`${poster}?w=240`)
    expect(dayCoverUrl('')).toBe('')
  })
})

describe('paintDayTabs covers', () => {
  beforeEach(() => {
    document.body.innerHTML = `<a data-day-tab="2026-01-05"><span data-day-cover>
      <figure class="is-loaded"><img data-picture src="${poster}?w=96"></figure>
    </span></a>`
  })

  it('leaves an unchanged cover alone', () => {
    paint(poster)
    expect(image().getAttribute('src')).toBe(`${poster}?w=96`)
    expect(document.querySelector('figure.is-loaded')).not.toBeNull()
  })

  it('swaps a changed cover to its sized url', () => {
    paint('/media/anime/2/poster/large')
    expect(image().getAttribute('src')).toBe('/media/anime/2/poster/large?w=96')
  })
})

describe('paintDayTabs counts', () => {
  it('leaves the chapter total the server wrote', () => {
    document.body.innerHTML =
      '<a data-day-tab="2026-01-05"><em data-day-chapters>117 chapters</em></a>'
    paint(poster)
    expect(document.querySelector('em')?.textContent).toBe('117 chapters')
  })
})

describe('paintKindLinks', () => {
  it('keeps both kind links on the selected day', () => {
    document.body.innerHTML =
      '<a data-kind-tab="anime"></a><a data-kind-tab="manga"></a>'
    paintKindLinks(document.body, '2026-01-05', '2026-01-07')
    const hrefs = [...document.querySelectorAll('a')].map((a) =>
      a.getAttribute('href')
    )
    expect(hrefs).toEqual([
      '/calendar?week=2026-01-05&day=2026-01-07',
      '/calendar?week=2026-01-05&day=2026-01-07&kind=manga',
    ])
  })
})
