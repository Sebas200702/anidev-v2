/**
 * Unit tests for the React Picture: same markup contract as the Astro one.
 *
 * @module shared/__tests__/components/picture-react
 */
import { Picture } from '@components/picture/Picture'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

const html = (props: Partial<Parameters<typeof Picture>[0]> = {}) =>
  renderToStaticMarkup(
    <Picture imageUrl="/media/anime/1/poster" alt="a" {...props} />
  )

describe('React Picture', () => {
  it('renders a figure with the plate class and a data-picture image', () => {
    const out = html({ imageStyles: 'size-10' })

    expect(out).toContain('<figure')
    expect(out).toContain('size-10')
    expect(out).toContain('media-plate')
    expect(out).toContain('data-picture')
    expect(out).toContain('src="/media/anime/1/poster"')
    expect(out).toContain('loading="lazy"')
    expect(out).toContain('decoding="async"')
  })

  it('renders the same /media srcset as the shared builder', () => {
    const out = html({ sizes: '200px', widths: [160] })

    expect(out).toContain('srcSet="/media/anime/1/poster?w=160&amp;q=70 160w"')
    expect(out).toContain('sizes="200px"')
  })

  it('optimize:false keeps the URL untouched', () => {
    const out = html({
      imageUrl: 'https://x.test/a.png',
      optimize: false,
      referrerPolicy: 'no-referrer',
    })

    expect(out).toContain('src="https://x.test/a.png"')
    expect(out).not.toContain('srcSet')
    expect(out).not.toContain('media-plate')
    expect(out).toContain('referrerPolicy="no-referrer"')
  })

  it('passes imgAttrs through to the image', () => {
    const out = html({ imgAttrs: { 'data-x': '1', id: 'k' } })

    expect(out).toContain('data-x="1"')
    expect(out).toContain('id="k"')
  })

  it('supports natural sizing', () => {
    expect(html({ sizing: 'natural' })).toContain('h-full w-auto')
  })
})
