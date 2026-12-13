// @vitest-environment happy-dom
/**
 * Unit tests for the media layer geometry.
 *
 * @module domains/player/__tests__/components/layer-sync
 */
import {
  computeLayerBox,
  configureLayer,
  stopLayer,
} from '@player/components/MediaShell/layer-sync'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('computeLayerBox', () => {
  it('moves by transform and sizes in pixels', () => {
    expect(
      computeLayerBox({ left: 24, top: 96.5, width: 800, height: 450 })
    ).toEqual({
      transform: 'translate3d(24px, 96.5px, 0)',
      width: '800px',
      height: '450px',
    })
  })
})

describe('layer follows its target without events', () => {
  afterEach(() => {
    stopLayer()
    vi.unstubAllGlobals()
  })

  it('re-reads the target every frame, so a layout shift moves the layer', () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const layer = document.createElement('div')
    const target = document.createElement('div')
    let top = 133
    target.getBoundingClientRect = () =>
      ({ left: 32, top, width: 910, height: 512 }) as DOMRect
    configureLayer(layer, () => target)
    const runFrame = () =>
      frames.splice(0).forEach((cb) => {
        cb(0)
      })
    runFrame()
    expect(layer.style.transform).toBe('translate3d(32px, 133px, 0)')
    top = 218
    runFrame()
    expect(layer.style.transform).toBe('translate3d(32px, 218px, 0)')
  })
})
