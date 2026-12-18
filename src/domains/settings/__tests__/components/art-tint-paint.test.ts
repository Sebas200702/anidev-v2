// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  getArtColor: vi.fn(),
  buildTintCss: vi.fn(
    (color: string, scheme: string) => `tint:${color}:${scheme}`
  ),
}))
vi.mock('@settings/utils/art-tint', () => m)

import { mountArtTint, updateTint } from '@settings/components/art-tint/script'

const style = () => document.getElementById('art-tint')
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

const art = (complete: boolean, width = 10) => {
  const image = document.querySelector('img') as HTMLImageElement
  Object.defineProperty(image, 'complete', { value: complete })
  Object.defineProperty(image, 'naturalWidth', { value: width })
  return image
}
const mockContext = (ctx: object | null) =>
  vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue(ctx as never)
const goodContext = {
  drawImage: vi.fn(),
  getImageData: () => ({ data: [1, 2, 3, 255] }),
}

beforeEach(() => {
  vi.clearAllMocks()
  document.head.innerHTML = ''
  document.documentElement.dataset.tint = ''
  document.documentElement.style.colorScheme = 'dark'
  document.body.innerHTML =
    '<div data-tint-art><img data-picture src="x.png"></div>'
  mockContext(goodContext)
  m.getArtColor.mockReturnValue('#336699')
})
afterEach(() => {
  vi.restoreAllMocks()
  delete document.documentElement.dataset.tint
})

describe('updateTint', () => {
  it('paints the page with the colour of the artwork', async () => {
    art(true)
    updateTint()
    await flush()
    expect(style()?.textContent).toBe('tint:#336699:dark')
  })

  it('reuses the same style element on a second paint', async () => {
    art(true)
    updateTint()
    await flush()
    updateTint()
    await flush()
    expect(document.querySelectorAll('#art-tint')).toHaveLength(1)
  })

  it('uses the light scheme when the page is light', async () => {
    document.documentElement.style.colorScheme = 'light'
    art(true)
    updateTint()
    await flush()
    expect(style()?.textContent).toBe('tint:#336699:light')
  })

  it('takes the tint off when the choice is off', async () => {
    art(true)
    updateTint()
    await flush()
    delete document.documentElement.dataset.tint
    updateTint()
    expect(style()).toBeNull()
  })

  it('takes the tint off on a page without artwork', async () => {
    document.head.innerHTML = '<style id="art-tint">old</style>'
    document.body.innerHTML = '<img data-picture>'
    updateTint()
    expect(style()).toBeNull()
  })

  it('removes the tint when the image never loads', async () => {
    document.head.innerHTML = '<style id="art-tint">old</style>'
    art(true, 0)
    updateTint()
    await flush()
    expect(style()).toBeNull()
  })

  it('waits for an image that is still loading', async () => {
    const image = art(false)
    updateTint()
    await flush()
    expect(style()).toBeNull()
    image.dispatchEvent(new Event('load'))
    await flush()
    expect(style()?.textContent).toBe('tint:#336699:dark')
  })

  it('gives up on an image that fails to load', async () => {
    const image = art(false)
    updateTint()
    await flush()
    image.dispatchEvent(new Event('error'))
    await flush()
    expect(style()).toBeNull()
  })

  it('leaves the theme when the canvas is not available', async () => {
    mockContext(null)
    art(true)
    updateTint()
    await flush()
    expect(style()).toBeNull()
  })

  it('leaves the theme when the picture cannot be read', async () => {
    mockContext({
      drawImage: () => {
        throw new Error('tainted')
      },
    })
    art(true)
    updateTint()
    await flush()
    expect(style()).toBeNull()
  })

  it('tries the fallback backdrop when the artwork has no colour', async () => {
    document.body.innerHTML = `<div data-tint-art><img id="a" data-picture></div>
      <div data-tint-art="fallback"><img id="b" data-picture></div>`
    for (const image of document.querySelectorAll('img')) {
      Object.defineProperty(image, 'complete', { value: true })
      Object.defineProperty(image, 'naturalWidth', { value: 5 })
    }
    m.getArtColor.mockReturnValueOnce(undefined).mockReturnValueOnce('#abcdef')
    updateTint()
    await flush()
    expect(m.getArtColor).toHaveBeenCalledTimes(2)
    expect(style()?.textContent).toBe('tint:#abcdef:dark')
  })
})

describe('mountArtTint', () => {
  it('paints now and again on each page load and applied settings', async () => {
    art(true)
    mountArtTint()
    await flush()
    expect(style()).not.toBeNull()
    style()?.remove()
    document.dispatchEvent(new Event('astro:page-load'))
    await flush()
    expect(style()).not.toBeNull()
    style()?.remove()
    document.dispatchEvent(new Event('settings:applied'))
    await flush()
    expect(style()).not.toBeNull()
  })
})
