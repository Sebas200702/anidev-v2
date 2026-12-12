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
      <img class="js-placeholder" src="/media/a?w=16&q=1" />
      <img data-picture src="/media/a" />
    </figure>`
  const figure = document.querySelector('figure') as HTMLElement
  const [blur, image] = figure.querySelectorAll('img')
  return { figure, blur, image }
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
  it('hides the blur and the plate once the image loads', () => {
    const { figure, blur, image } = render()

    fire(image, 'load')

    expect(blur.classList.contains('invisible')).toBe(true)
    expect(figure.classList.contains('is-loaded')).toBe(true)
    expect(image.style.visibility).toBe('')
  })

  it('hides a broken image and keeps the plate', () => {
    const { figure, blur, image } = render()

    fire(image, 'error')

    expect(image.style.visibility).toBe('hidden')
    expect(blur.classList.contains('invisible')).toBe(true)
    expect(figure.classList.contains('is-loaded')).toBe(false)
  })

  it('collapses a hide-on-error figure when its image fails', () => {
    const { figure, image } = render()
    figure.setAttribute('data-hide-on-error', '')

    fire(image, 'error')

    expect(figure.hidden).toBe(true)
  })

  it('hides the plate once the blur layer has loaded', () => {
    const { figure, blur } = render()

    fire(blur, 'load')

    expect(figure.classList.contains('is-blurred')).toBe(true)
  })

  it('brings the plate back when the image fails after its blur', () => {
    const { figure, blur, image } = render()

    fire(blur, 'load')
    fire(image, 'error')

    expect(figure.classList.contains('is-blurred')).toBe(false)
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

  it('hides the plate under a blur that loaded before the script ran', () => {
    const { figure, blur, image } = render()
    Object.defineProperty(image, 'complete', { value: false })
    Object.defineProperty(blur, 'complete', { value: true })
    Object.defineProperty(blur, 'naturalWidth', { value: 16 })

    settlePictures()

    expect(figure.classList.contains('is-blurred')).toBe(true)
  })
})
