/**
 * Shell browser helpers: media layer lookup, fullscreen and navigation.
 *
 * @module domains/player/__tests__/components/shell-browser
 */
import {
  getMediaLayer,
  isLayerFullscreen,
  navigateTo,
  toggleFullscreen,
} from '@player/components/MediaShell/browser'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The happy-dom environment cannot resolve `astro:transitions/client`; install
// its globals on the node environment instead.
const { window: win } = await vi.hoisted(async () => {
  const { Window } = await import('happy-dom')
  const window = new Window({ url: 'http://localhost/' })
  vi.stubGlobal('document', window.document)
  vi.stubGlobal('window', window)
  return { window }
})

const navigate = vi.hoisted(() => vi.fn())
vi.mock('astro:transitions/client', () => ({ navigate }))

const setFullscreen = (element: Element | null) =>
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => element,
  })

afterEach(() => {
  document.body.innerHTML = ''
  setFullscreen(null)
  vi.restoreAllMocks()
  navigate.mockReset()
})

const addLayer = () => {
  const layer = document.createElement('div')
  layer.dataset.mediaLayer = ''
  document.body.append(layer)
  return layer
}

describe('getMediaLayer', () => {
  it('finds the layer or returns null', () => {
    expect(getMediaLayer()).toBeNull()
    const layer = addLayer()
    expect(getMediaLayer()).toBe(layer)
  })
})

describe('isLayerFullscreen', () => {
  it('is true only when the layer is the fullscreen element', () => {
    const layer = addLayer()
    expect(isLayerFullscreen()).toBe(false)
    setFullscreen(document.body)
    expect(isLayerFullscreen()).toBe(false)
    setFullscreen(layer)
    expect(isLayerFullscreen()).toBe(true)
  })
})

describe('toggleFullscreen', () => {
  it('requests fullscreen on the layer', () => {
    const layer = addLayer()
    layer.requestFullscreen = vi.fn().mockResolvedValue(undefined)
    toggleFullscreen()
    expect(layer.requestFullscreen).toHaveBeenCalledOnce()
  })

  it('exits fullscreen when something is already fullscreen', () => {
    const layer = addLayer()
    layer.requestFullscreen = vi.fn()
    document.exitFullscreen = vi.fn().mockResolvedValue(undefined)
    setFullscreen(layer)
    toggleFullscreen()
    expect(document.exitFullscreen).toHaveBeenCalledOnce()
    expect(layer.requestFullscreen).not.toHaveBeenCalled()
  })

  it('swallows a rejected request', async () => {
    const layer = addLayer()
    layer.requestFullscreen = vi.fn().mockRejectedValue(new Error('denied'))
    expect(() => toggleFullscreen()).not.toThrow()
    await Promise.resolve()
  })

  it('does nothing without a layer', () => {
    expect(() => toggleFullscreen()).not.toThrow()
  })
})

describe('navigateTo', () => {
  it('uses the Astro router', async () => {
    await navigateTo('/anime/1')
    expect(navigate).toHaveBeenCalledWith('/anime/1')
  })

  it('falls back to a plain assignment when the router fails', async () => {
    navigate.mockRejectedValue(new Error('no router'))
    const assign = vi.fn()
    vi.stubGlobal('window', { location: { assign } })
    await navigateTo('/manga/2')
    expect(assign).toHaveBeenCalledWith('/manga/2')
    vi.stubGlobal('window', win)
  })
})
