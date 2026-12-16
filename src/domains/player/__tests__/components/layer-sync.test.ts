// @vitest-environment happy-dom
/**
 * Unit tests for the media layer geometry.
 *
 * @module domains/player/__tests__/components/layer-sync
 */
import {
  computeLayerBox,
  configureLayer,
  freezeLayer,
  stopLayer,
  unfreezeLayer,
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

describe('freezeLayer during a page swap', () => {
  afterEach(() => {
    unfreezeLayer()
    stopLayer()
    vi.unstubAllGlobals()
  })

  it('pins the scroll-linked layer at its on-screen rect', () => {
    vi.stubGlobal('requestAnimationFrame', () => 1)
    vi.stubGlobal('cancelAnimationFrame', () => {})
    const layer = document.createElement('div')
    layer.dataset.scrollLinked = ''
    layer.getBoundingClientRect = () =>
      ({ left: 128, top: 222, width: 1268, height: 713 }) as DOMRect
    configureLayer(layer, () => null)
    freezeLayer()
    // The old `#app` (the scroll timeline) is about to be replaced: the
    // animation would drop and leave the layer at 0,0 for a frame.
    expect(layer.dataset.scrollLinked).toBeUndefined()
    expect(layer.style.transform).toBe('translate3d(128px, 222px, 0)')
    expect(layer.style.width).toBe('1268px')
    expect(layer.style.height).toBe('713px')
  })
})

describe('anchored docked layer', () => {
  afterEach(() => {
    stopLayer()
    vi.unstubAllGlobals()
  })

  const frames: FrameRequestCallback[] = []
  const setup = (isDocked: boolean) => {
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('CSS', { supports: () => true })
    const layer = document.createElement('div')
    layer.style.transform = 'translate3d(1px, 2px, 0)'
    layer.style.width = '10px'
    const target = document.createElement('div')
    target.getBoundingClientRect = () =>
      ({ left: 5, top: 6, width: 700, height: 400 }) as DOMRect
    configureLayer(
      layer,
      () => target,
      () => isDocked
    )
    frames.splice(0).forEach((cb) => {
      cb(0)
    })
    return layer
  }

  it('hands the box to CSS anchor positioning and drops JS geometry', () => {
    const layer = setup(true)
    expect(layer.dataset.anchored).toBe('')
    expect(layer.style.transform).toBe('')
    expect(layer.style.width).toBe('')
  })

  it('keeps JS placement for targets that are not the dock', () => {
    const layer = setup(false)
    expect(layer.dataset.anchored).toBeUndefined()
    expect(layer.style.transform).toBe('translate3d(5px, 6px, 0)')
  })
})
