// @vitest-environment happy-dom
/**
 * Unit tests for `setPictureSource`, the helper scripts use to swap the image
 * of a Picture without leaving stale loaded/error state behind.
 *
 * @module shared/__tests__/components/picture-client
 */
import { setPictureSource } from '@components/picture/client'
import { beforeEach, describe, expect, it } from 'vitest'

const render = (withSource = false) => {
  document.body.innerHTML = `
    <figure class="media-plate is-loaded is-fresh" data-hide-on-error hidden>
      ${withSource ? '<picture><source media="(prefers-color-scheme: light)" srcset="/old-light" />' : ''}
      <img data-picture src="/old" srcset="/old 1w" style="visibility: hidden" />
      ${withSource ? '</picture>' : ''}
    </figure>`
  const figure = document.querySelector('figure') as HTMLElement
  const image = figure.querySelector('img') as HTMLImageElement
  return { figure, image }
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('setPictureSource', () => {
  it('updates src and clears srcset when none is given', () => {
    const { image, figure } = render()

    setPictureSource(figure, '/new')

    expect(image.getAttribute('src')).toBe('/new')
    expect(image.hasAttribute('srcset')).toBe(false)
  })

  it('sets srcset when given', () => {
    const { image, figure } = render()

    setPictureSource(figure, '/new', { srcset: '/new?w=1 1w' })

    expect(image.getAttribute('srcset')).toBe('/new?w=1 1w')
  })

  it('resets the loaded, fresh, error and hidden state', () => {
    const { image, figure } = render()

    setPictureSource(figure, '/new')

    expect(figure.classList.contains('is-loaded')).toBe(false)
    expect(figure.classList.contains('is-fresh')).toBe(false)
    expect(image.style.visibility).toBe('')
    expect(figure.hidden).toBe(false)
  })

  it('accepts the image itself as the target', () => {
    const { image } = render()

    setPictureSource(image, '/new')

    expect(image.getAttribute('src')).toBe('/new')
  })

  it('clears the <source> siblings that were not given a srcset', () => {
    const { figure } = render(true)

    setPictureSource(figure, '/new')

    expect(figure.querySelector('source')?.hasAttribute('srcset')).toBe(false)
  })

  it('does nothing when the target holds no Picture image', () => {
    document.body.innerHTML = '<div id="t"></div>'

    expect(() =>
      setPictureSource(document.getElementById('t') as HTMLElement, '/x')
    ).not.toThrow()
  })
})
