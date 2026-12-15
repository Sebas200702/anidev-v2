/**
 * A wheel over the fixed player layer scrolls the page (`#app`), unless the
 * player used it (manga pan, Ctrl zoom).
 *
 * @module domains/player/__tests__/components/wheel-forward
 */
import { forwardWheel } from '@player/components/MediaShell/wheel-forward'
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
