// @vitest-environment happy-dom
/**
 * A wheel over the fixed player layer scrolls the page (`#app`), unless the
 * player used it (manga pan, Ctrl zoom).
 *
 * @module domains/player/__tests__/components/wheel-forward
 */
import {
  canScrollWithin,
  forwardWheel,
} from '@player/components/MediaShell/wheel-forward'
import { describe, expect, it, vi } from 'vitest'

const wheel = (init: Partial<WheelEvent> = {}) =>
  ({
    deltaX: 0,
    deltaY: 120,
    deltaMode: 0,
    ctrlKey: false,
    defaultPrevented: false,
    ...init,
  }) as WheelEvent

describe('forwardWheel', () => {
  it('scrolls the page by the wheel delta', () => {
    const scroller = { scrollBy: vi.fn() }
    forwardWheel(wheel(), scroller)
    expect(scroller.scrollBy).toHaveBeenCalledWith({ left: 0, top: 120 })
  })

  it('turns a line-mode wheel (Firefox) into pixels', () => {
    const scroller = { scrollBy: vi.fn() }
    forwardWheel(wheel({ deltaY: 3, deltaMode: 1 }), scroller)
    expect(scroller.scrollBy).toHaveBeenCalledWith({ left: 0, top: 48 })
  })

  it.each([
    ['handled by the player', { defaultPrevented: true }],
    ['a Ctrl zoom', { ctrlKey: true }],
  ])('leaves a wheel %s alone', (_, init) => {
    const scroller = { scrollBy: vi.fn() }
    forwardWheel(wheel(init), scroller)
    expect(scroller.scrollBy).not.toHaveBeenCalled()
  })
})

describe('canScrollWithin', () => {
  /** A scroll box inside the layer, its content taller than itself. */
  const setup = (scrollTop: number) => {
    const layer = document.createElement('div')
    const box = document.createElement('div')
    box.style.overflowY = 'auto'
    const line = document.createElement('p')
    box.append(line)
    layer.append(box)
    document.body.append(layer)
    Object.defineProperties(box, {
      scrollHeight: { value: 1000 },
      clientHeight: { value: 400 },
      scrollTop: { value: scrollTop, writable: true },
    })
    return { layer, line }
  }

  it('keeps a wheel the lyrics can still scroll in that direction', () => {
    const { layer, line } = setup(200)
    expect(canScrollWithin(line, layer, 120)).toBe(true)
    expect(canScrollWithin(line, layer, -120)).toBe(true)
  })

  it('lets the wheel go to the page at the ends', () => {
    expect(canScrollWithin(setup(0).line, setup(0).layer, -120)).toBe(false)
    const end = setup(600)
    expect(canScrollWithin(end.line, end.layer, 120)).toBe(false)
  })
})
