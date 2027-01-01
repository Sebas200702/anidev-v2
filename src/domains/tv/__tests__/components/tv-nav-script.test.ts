// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { bindFullscreen } from '@tv/components/tv-nav/script'

const request = vi.fn(async () => undefined)
const root = document.documentElement

describe('full screen button', () => {
  beforeEach(() => {
    request.mockClear()
    Object.defineProperty(document, 'fullscreenEnabled', {
      value: true,
      configurable: true,
    })
    Object.defineProperty(document, 'fullscreenElement', {
      value: null,
      configurable: true,
      writable: true,
    })
    root.requestFullscreen = request
    document.body.innerHTML =
      '<button data-tv-fullscreen hidden>Full</button><a id="other">Other</a>'
    bindFullscreen()
    document.dispatchEvent(new Event('astro:page-load'))
  })

  it('shows the button and never touches the page itself', () => {
    expect(document.querySelector('button')?.hidden).toBe(false)
    Object.assign(document, { fullscreenElement: root })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(document.querySelector('button')?.hidden).toBe(true)
    expect(root.hidden).toBe(false)
  })

  it('goes full screen only from its button', () => {
    document.querySelector<HTMLElement>('#other')?.click()
    expect(request).not.toHaveBeenCalled()
    document.querySelector('button')?.click()
    expect(request).toHaveBeenCalledOnce()
  })
})
