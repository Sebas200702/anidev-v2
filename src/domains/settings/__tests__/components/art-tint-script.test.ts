// @vitest-environment happy-dom
/**
 * @module domains/settings/__tests__/components/art-tint-script
 */
import { findArtImages } from '@settings/components/art-tint/script'
import { beforeEach, describe, expect, it } from 'vitest'

const page = (html: string) => {
  document.body.innerHTML = html
  return findArtImages(document).map((image) => image.id)
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('findArtImages', () => {
  it('finds nothing on a page that marks no artwork', () => {
    expect(page('<img id="a" data-picture>')).toEqual([])
  })

  it('puts the artwork before the fallback backdrop, whatever the DOM order', () => {
    expect(
      page(`
        <div data-tint-art="fallback"><img id="banner" data-picture></div>
        <div data-tint-art><img id="portrait" data-picture></div>`)
    ).toEqual(['portrait', 'banner'])
  })

  it('keeps the fallback when there is no artwork of its own', () => {
    expect(
      page('<div data-tint-art="fallback"><img id="banner" data-picture></div>')
    ).toEqual(['banner'])
  })

  it('ignores the blurred placeholder', () => {
    expect(
      page(
        '<div data-tint-art><img id="lqip"><img id="art" data-picture></div>'
      )
    ).toEqual(['art'])
  })
})
