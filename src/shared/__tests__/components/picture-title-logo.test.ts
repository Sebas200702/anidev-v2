/**
 * Title-logo client-swap attributes of the Picture view model.
 *
 * @module shared/__tests__/components/picture-title-logo
 */
import { resolvePicture } from '@components/picture/model'
import { describe, expect, it } from 'vitest'

const logo = { imageUrl: '/media/anime/1/logo', alt: '', isTitleLogo: true }

describe('Picture title logo client-swap attributes', () => {
  it('emits data-title-logo with dark and light src when isTitleLogo is true', () => {
    const { attrs } = resolvePicture(logo)

    expect(attrs['data-title-logo']).toBe('')
    expect(attrs['data-dark-src']).toBe('/media/anime/1/logo')
    expect(attrs['data-light-src']).toBe('/media/anime/1/logo?on=light')
  })

  it('emits dark and light srcset when the responsive srcset is present', () => {
    const { attrs } = resolvePicture({ ...logo, sizes: '200px', widths: [160] })

    expect(attrs['data-dark-srcset']).toContain('160w')
    expect(attrs['data-light-srcset']).toContain('on=light')
  })

  it('emits no srcset hooks without sizes, nor any hook for a plain image', () => {
    expect(resolvePicture(logo).attrs['data-dark-srcset']).toBeUndefined()
    expect(resolvePicture({ imageUrl: '/media/a', alt: '' }).attrs).toEqual({})
  })

  it('requests the light variant for the light theme only on a title logo', () => {
    expect(resolvePicture(logo, 'light').src).toBe(
      '/media/anime/1/logo?on=light'
    )
    expect(resolvePicture({ imageUrl: '/media/a', alt: '' }, 'light').src).toBe(
      '/media/a'
    )
  })
})
