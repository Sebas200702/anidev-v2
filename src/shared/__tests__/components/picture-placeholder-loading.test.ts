import { resolvePicture } from '@components/picture/model'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const source = readFileSync(
  fileURLToPath(
    new URL('../../components/picture/picture.astro', import.meta.url)
  ),
  'utf8'
)

describe('Picture placeholder', () => {
  it('renders no second LQIP <img> (the hatch plate is the placeholder)', () => {
    expect(source).not.toContain('js-placeholder')
    expect(source.match(/<img\s/g)).toHaveLength(1)
  })

  it('keeps the --plate background for the loading state', () => {
    const view = resolvePicture({ imageUrl: '/media/anime/1/poster', alt: '' })

    expect(view.figureStyle).toContain('--plate')
    expect(view.figureClass).toContain('media-plate')
  })

  it('loads lazily unless it is a banner or the caller says otherwise', () => {
    const props = { imageUrl: '/media/a', alt: '' }

    expect(resolvePicture(props).loading).toBe('lazy')
    expect(resolvePicture({ ...props, isBanner: true }).loading).toBe('eager')
    expect(
      resolvePicture({ ...props, isBanner: true, loading: 'lazy' }).loading
    ).toBe('lazy')
  })
})
