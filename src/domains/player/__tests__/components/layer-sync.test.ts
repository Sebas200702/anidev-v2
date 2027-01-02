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
import { DRIFT_FRAMES } from '@player/components/MediaShell/layer-drift'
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
  let target: HTMLElement
  const setup = (isDocked: boolean, layerTop = 6) => {
    frames.length = 0
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal('CSS', { supports: () => true })
    const layer = document.createElement('div')
    layer.style.transform = 'translate3d(1px, 2px, 0)'
    layer.style.width = '10px'
    // Where the browser actually drew the layer (the dock sits at 5,6).
    layer.getBoundingClientRect = () =>
      ({ left: 5, top: layerTop, width: 700, height: 400 }) as DOMRect
    target = document.createElement('div')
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

  const runFrames = (count: number) => {
    for (let i = 0; i < count; i++) {
      frames.splice(0).forEach((cb) => {
        cb(0)
      })
    }
  }

  it('stays on the anchor while the layer is drawn over the dock', () => {
    const layer = setup(true)
    runFrames(DRIFT_FRAMES + 2)
    expect(layer.dataset.anchored).toBe('')
    expect(layer.style.transform).toBe('')
  })

  it('falls back to JS placement when the anchor keeps the layer offset', () => {
    const layer = setup(true, 300)
    runFrames(DRIFT_FRAMES + 1)
    expect(layer.dataset.anchored).toBeUndefined()
    expect(layer.style.transform).toBe('translate3d(5px, 6px, 0)')
    expect(layer.style.width).toBe('700px')
  })

  it('keeps the anchor while a scroll makes its measured rect run late', () => {
    const layer = setup(true)
    let top = 6
    // Mid-scroll the anchored rect read in a frame is the previous frame's.
    target.getBoundingClientRect = () =>
      ({ left: 5, top, width: 700, height: 400 }) as DOMRect
    layer.getBoundingClientRect = () =>
      ({ left: 5, top: top + 40, width: 700, height: 400 }) as DOMRect
    for (let i = 0; i < DRIFT_FRAMES * 3; i++) {
      top -= 40
      runFrames(1)
    }
    expect(layer.dataset.anchored).toBe('')
    expect(layer.style.transform).toBe('')
  })

  it('does not latch on a drift shorter than the frame limit', () => {
    const layer = setup(true, 300)
    runFrames(DRIFT_FRAMES - 2)
    expect(layer.dataset.anchored).toBe('')
  })
})
