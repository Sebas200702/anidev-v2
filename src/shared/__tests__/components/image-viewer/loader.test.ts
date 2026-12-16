// @vitest-environment happy-dom
/**
 * The viewer shows the page's loaded copy first, then the full image.
 *
 * @module shared/__tests__/components/image-viewer/loader
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createImageLoader } from '@components/image-viewer/loader'

const item = {
  src: '/full',
  previewSrc: '/thumb',
  title: 'A',
  downloadName: '',
}
let decode: PromiseWithResolvers<void>

const setup = () => {
  const image = document.createElement('img')
  const setState = vi.fn()
  const onError = vi.fn()
  const loader = createImageLoader({
    image,
    setState,
    onError,
    onResize: vi.fn(),
  })
  return { image, setState, onError, loader }
}
const shown = (image: HTMLImageElement) => image.getAttribute('src')
const settle = () => new Promise((done) => setTimeout(done))

beforeEach(() => {
  decode = Promise.withResolvers<void>()
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(
    () => decode.promise
  )
})

describe('createImageLoader', () => {
  it('shows the preview at once and swaps in the full image', async () => {
    const { image, setState, loader } = setup()
    loader.load(item)
    expect(shown(image)).toBe('/thumb')
    image.onload?.(new Event('load'))
    expect(setState).toHaveBeenLastCalledWith('ready')
    decode.resolve()
    await settle()
    expect(shown(image)).toBe('/full')
    expect(image.hasAttribute('data-preview')).toBe(false)
    image.onload?.(new Event('load'))
    loader.load(item)
    expect(shown(image)).toBe('/full')
  })

  it('keeps the preview when the full image fails', async () => {
    const { image, onError, loader } = setup()
    loader.load(item)
    decode.reject(new Error('gone'))
    await settle()
    expect(shown(image)).toBe('/thumb')
    expect(onError).not.toHaveBeenCalled()
  })

  it('ignores a full image that arrives after moving on', async () => {
    const { image, loader } = setup()
    loader.load(item)
    loader.load({ ...item, src: '/other', previewSrc: undefined })
    decode.resolve()
    await settle()
    expect(shown(image)).toBe('/other')
  })
})
