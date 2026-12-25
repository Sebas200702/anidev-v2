/**
 * Unit tests for the Picture view model shared by the Astro and React renders.
 *
 * @module shared/__tests__/components/picture-model
 */
import { resolvePicture } from '@components/picture/model'
import { describe, expect, it } from 'vitest'

const base = { imageUrl: '/media/anime/1/poster', alt: 'x' }

describe('resolvePicture', () => {
  it('derives the plate, lazy loading and fill classes for a /media image', () => {
    const view = resolvePicture(base)

    expect(view.figureClass).toContain('media-plate')
    expect(view.imgClass).toContain('h-full w-full')
    expect(view.loading).toBe('lazy')
    expect(view.src).toBe(base.imageUrl)
  })

  it('builds a srcset only when `sizes` is given', () => {
    expect(resolvePicture(base).srcset).toBeUndefined()
    const view = resolvePicture({ ...base, sizes: '200px', widths: [160, 320] })

    expect(view.srcset).toContain('/media/anime/1/poster?w=160&q=70 160w')
    expect(view.sizes).toBe('200px')
  })

  it('optimize:false keeps the URL as is: no srcset, plate or light source', () => {
    const view = resolvePicture(
      { ...base, sizes: '200px', optimize: false },
      'system'
    )

    expect(view.src).toBe(base.imageUrl)
    expect(view.srcset).toBeUndefined()
    expect(view.lightSrcset).toBeUndefined()
    expect(view.figureClass).not.toContain('media-plate')
  })

  it('optimize:false still accepts an explicit placeholder', () => {
    const view = resolvePicture({
      imageUrl: '/avatars/a.png',
      alt: '',
      optimize: false,
      placeholder: '/placeholders/anime-poster.svg',
    })

    expect(view.figureClass).toContain('media-plate')
  })

  it('sizing natural uses the natural width at the figure height', () => {
    const view = resolvePicture({ ...base, sizing: 'natural' })

    expect(view.imgClass).toContain('h-full w-auto')
    expect(view.imgClass).not.toContain('w-full')
  })

  it('leaves `relative` out when the caller positions the figure absolute', () => {
    const view = resolvePicture({ ...base, imageStyles: 'absolute inset-0' })
    const tokens = view.figureClass.split(' ')

    expect(tokens).toContain('absolute')
    expect(tokens).toContain('overflow-hidden')
    expect(tokens).not.toContain('relative')
  })

  it.each([undefined, 'size-full'])(
    'keeps the figure relative with imageStyles %s',
    (imageStyles) => {
      const view = resolvePicture({ ...base, imageStyles })
      const tokens = view.figureClass.split(' ')

      expect(tokens).toContain('relative')
      expect(tokens).toContain('overflow-hidden')
    }
  )

  it('appends imgStyles and passes referrerPolicy through', () => {
    const view = resolvePicture({
      ...base,
      imgStyles: 'opacity-0',
      referrerPolicy: 'no-referrer',
    })

    expect(view.imgClass).toContain('opacity-0')
    expect(view.referrerPolicy).toBe('no-referrer')
  })

  it('normalizes imgAttrs: true is an empty attribute, false and undefined drop', () => {
    const view = resolvePicture({
      ...base,
      imgAttrs: {
        'data-a': true,
        'data-b': false,
        'data-c': undefined,
        id: 'k',
      },
    })

    expect(view.attrs).toEqual({ 'data-a': '', id: 'k' })
  })

  it('treats an empty imageUrl as no src', () => {
    expect(resolvePicture({ ...base, imageUrl: '' }).src).toBeUndefined()
  })

  it('emits the title-logo hooks and the light source for the system theme', () => {
    const view = resolvePicture(
      { ...base, isTitleLogo: true, sizes: '100px' },
      'system'
    )

    expect(view.attrs['data-title-logo']).toBe('')
    expect(view.attrs['data-light-src']).toContain('on=light')
    expect(view.lightSrcset).toContain('on=light')
  })
})
