// @vitest-environment happy-dom
/**
 * Touch gestures of the paged manga reader: taps turn immediately, swipes
 * turn, there is no custom double-tap or pinch zoom; mouse keeps its zoom.
 *
 * @module domains/player/__tests__/components/manga-touch-gestures
 */
import { useZoomPan } from '@player/components/MangaReader/use-zoom-pan'
import { act, useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const spies = { onZoom: vi.fn(), onTap: vi.fn(), onSwipe: vi.fn() }
let host: HTMLDivElement
let root: Root

function Harness() {
  const viewportRef = useRef<HTMLDivElement>(null)
  const { handlers } = useZoomPan({
    viewportRef,
    viewport: { width: 400, height: 600 },
    content: { width: 400, height: 600 },
    zoom: 1,
    anchorKey: 'a',
    getZone: (x, width) => (x / width > 0.7 ? 'next' : 'menu'),
    ...spies,
  })
  return <div ref={viewportRef} data-testid="vp" {...handlers} />
}

const fire = (type: string, init: PointerEventInit) => {
  const el = host.querySelector('[data-testid=vp]') as HTMLElement
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerId: 1, ...init })
    )
  })
}
const tap = (pointerType: string, x: number) => {
  fire('pointerdown', { pointerType, clientX: x, clientY: 100 })
  fire('pointerup', { pointerType, clientX: x, clientY: 100 })
}

beforeEach(() => {
  for (const spy of Object.values(spies)) spy.mockClear()
  HTMLElement.prototype.setPointerCapture = vi.fn()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() => root.render(<Harness />))
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

describe('touch gestures', () => {
  it('fires each quick touch tap immediately and never zooms', () => {
    vi.useFakeTimers()
    tap('touch', 380)
    tap('touch', 380)
    expect(spies.onTap).toHaveBeenCalledTimes(2)
    expect(spies.onTap).toHaveBeenCalledWith('next')
    vi.runAllTimers()
    expect(spies.onZoom).not.toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('reports a horizontal swipe instead of a tap', () => {
    fire('pointerdown', { pointerType: 'touch', clientX: 300, clientY: 100 })
    fire('pointermove', { pointerType: 'touch', clientX: 200, clientY: 105 })
    fire('pointerup', { pointerType: 'touch', clientX: 200, clientY: 105 })
    expect(spies.onSwipe).toHaveBeenCalledWith(-100, 5)
    expect(spies.onTap).not.toHaveBeenCalled()
  })

  it('does not swipe or tap during a two-finger gesture', () => {
    fire('pointerdown', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 300,
      clientY: 100,
    })
    fire('pointerdown', {
      pointerId: 2,
      pointerType: 'touch',
      clientX: 100,
      clientY: 100,
    })
    fire('pointermove', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 200,
      clientY: 100,
    })
    fire('pointerup', {
      pointerId: 2,
      pointerType: 'touch',
      clientX: 100,
      clientY: 100,
    })
    fire('pointerup', {
      pointerId: 1,
      pointerType: 'touch',
      clientX: 200,
      clientY: 100,
    })
    expect(spies.onSwipe).not.toHaveBeenCalled()
    expect(spies.onTap).not.toHaveBeenCalled()
    expect(spies.onZoom).not.toHaveBeenCalled()
  })

  it('leaves taps and swipes to the browser while natively zoomed', () => {
    vi.stubGlobal('visualViewport', { scale: 2 })
    tap('touch', 380)
    fire('pointerdown', { pointerType: 'touch', clientX: 300, clientY: 100 })
    fire('pointerup', { pointerType: 'touch', clientX: 100, clientY: 100 })
    expect(spies.onTap).not.toHaveBeenCalled()
    expect(spies.onSwipe).not.toHaveBeenCalled()
  })
})

describe('mouse gestures (unchanged)', () => {
  it('still zooms on a double click', () => {
    tap('mouse', 380)
    tap('mouse', 380)
    expect(spies.onZoom).toHaveBeenCalledTimes(1)
    expect(spies.onZoom.mock.calls[0]?.[0]).toBeGreaterThan(1)
  })
})
