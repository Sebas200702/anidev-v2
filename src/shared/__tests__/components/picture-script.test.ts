// @vitest-environment happy-dom
/**
 * Unit tests for the shared Picture client script: one delegated listener
 * settles every blur-up image instead of an inline handler per `<img>`.
 *
 * @module shared/__tests__/components/picture-script
 */
import { initPictures, settlePictures } from '@components/picture/script'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

const render = () => {
  document.body.innerHTML = `
    <figure class="media-plate">
      <img data-picture src="/media/a" />
    </figure>`
  const figure = document.querySelector('figure') as HTMLElement
  const image = figure.querySelector('img') as HTMLImageElement
  return { figure, image }
}

const fire = (target: Element, type: 'load' | 'error') =>
  target.dispatchEvent(new Event(type))

beforeAll(() => {
  initPictures()
})

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('Picture script', () => {
  it('marks the figure loaded once the image loads', () => {
    const { figure, image } = render()

    fire(image, 'load')

    expect(figure.classList.contains('is-loaded')).toBe(true)
    expect(image.style.visibility).toBe('')
  })

  it('marks a freshly loaded image for the blur-in', () => {
    const { figure, image } = render()

    fire(image, 'load')

    expect(figure.classList.contains('is-fresh')).toBe(true)
  })

  it('skips the blur-in for high priority images', () => {
    const { figure, image } = render()
    image.setAttribute('fetchpriority', 'high')

    fire(image, 'load')

    expect(figure.classList.contains('is-loaded')).toBe(true)
    expect(figure.classList.contains('is-fresh')).toBe(false)
  })

  it('skips the blur-in for title logos', () => {
    const { figure, image } = render()
    image.setAttribute('data-title-logo', '')

    fire(image, 'load')

    expect(figure.classList.contains('is-fresh')).toBe(false)
  })

  it('does not blur images already complete when the script runs', () => {
    const { figure, image } = render()
    Object.defineProperty(image, 'complete', { value: true })
    Object.defineProperty(image, 'naturalWidth', { value: 10 })

    settlePictures()

    expect(figure.classList.contains('is-loaded')).toBe(true)
    expect(figure.classList.contains('is-fresh')).toBe(false)
  })

  it('hides a broken image and keeps the plate', () => {
    const { figure, image } = render()

    fire(image, 'error')

    expect(image.style.visibility).toBe('hidden')
    expect(figure.classList.contains('is-loaded')).toBe(false)
  })

  it('collapses a hide-on-error figure when its image fails', () => {
    const { figure, image } = render()
    figure.setAttribute('data-hide-on-error', '')

    fire(image, 'error')

    expect(figure.hidden).toBe(true)
  })

  it('ignores images that are not Pictures', () => {
    document.body.innerHTML = '<figure><img src="/x.png" /></figure>'
    const figure = document.querySelector('figure') as HTMLElement

    fire(figure.querySelector('img') as Element, 'load')

    expect(figure.classList.contains('is-loaded')).toBe(false)
  })

  it('settles images that finished before the script ran', () => {
    const { figure, image } = render()
    Object.defineProperty(image, 'complete', { value: true })
    Object.defineProperty(image, 'naturalWidth', { value: 240 })

    settlePictures()

    expect(figure.classList.contains('is-loaded')).toBe(true)
  })

  it('shows an image again when a retry loads after a failure', () => {
    const { figure, image } = render()

    fire(image, 'error')
    expect(image.style.visibility).toBe('hidden')
    fire(image, 'load')

    expect(image.style.visibility).toBe('')
    expect(figure.classList.contains('is-loaded')).toBe(true)
  })

  it('skips the blur-in for images marked data-no-blur', () => {
    const { figure, image } = render()
    image.setAttribute('data-no-blur', '')

    fire(image, 'load')

    expect(figure.classList.contains('is-fresh')).toBe(false)
  })
})
