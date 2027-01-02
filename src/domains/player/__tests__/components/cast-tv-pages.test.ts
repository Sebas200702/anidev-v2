// @vitest-environment happy-dom
import { drawPages } from '@player/components/cast-tv/reader-pages'
import { describe, expect, it, vi } from 'vitest'

const chapter = (pageUrl: string) => ({
  title: 'Berserk',
  isRtl: false,
  page: 1,
  total: 20,
  pageUrl,
})

const page = () => document.querySelector<HTMLImageElement>('[data-tv-page]')!

describe('the pages of a chapter on the TV', () => {
  it('stays on the new page when an older load answers', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    document.body.innerHTML = `<div data-tv-pages><figure>
      <img data-tv-page data-picture></figure></div>
      <div data-tv-page-wait></div>`
    let isComplete = false
    Object.defineProperty(page(), 'complete', { get: () => isComplete })

    drawPages(chapter('/p/1'), false, false)
    isComplete = true
    drawPages(chapter('/p/2'), false, false)
    page().onload?.(new Event('load'))

    expect(page().getAttribute('src')).toBe('/p/2')
  })
})
