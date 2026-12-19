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
})
