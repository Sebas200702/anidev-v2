/**
 * "Manga pages: Light" on mobile data.
 *
 * @module domains/player/__tests__/utils/manga-page-size
 */
import { sizePageUrl } from '@player/utils/manga-page-size'
import { describe, expect, it } from 'vitest'

const url = '/api/manga/image/abc.def'

describe('sizePageUrl', () => {
  it('asks for the light size on mobile data when Light is chosen', () => {
    expect(sizePageUrl(url, 'light', true)).toBe(`${url}?size=light`)
  })

  it('keeps the original everywhere else', () => {
    expect(sizePageUrl(url, 'light', false)).toBe(url)
    expect(sizePageUrl(url, 'original', true)).toBe(url)
  })

  it('leaves a url that is not a page proxy alone', () => {
    expect(sizePageUrl('/fixtures/p1.png', 'light', true)).toBe(
      '/fixtures/p1.png'
    )
  })
})
