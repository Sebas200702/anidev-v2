// @vitest-environment happy-dom
/**
 * Dragging the timeline previews locally and seeks once, on release.
 *
 * @module domains/player/__tests__/components/timeline-drag
 */
import { Timeline } from '@player/components/Timeline'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

const mount = (onSeek: (seconds: number) => void) => {
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  act(() =>
    root?.render(<Timeline position={0} duration={100} onSeek={onSeek} />)
  )
  const slider = host.querySelector('[role="slider"]') as HTMLElement
  const track = slider.firstElementChild as HTMLElement
  track.getBoundingClientRect = () =>
    ({ left: 0, width: 200 }) as unknown as DOMRect
  slider.setPointerCapture = vi.fn()
  return slider
}

const fire = (el: HTMLElement, type: string, init: PointerEventInit = {}) =>
  act(() => {
    el.dispatchEvent(
      new PointerEvent(type, { bubbles: true, pointerId: 1, ...init })
    )
  })

afterEach(() => {
  act(() => root?.unmount())
  document.body.innerHTML = ''
})

describe('Timeline drag', () => {
  it('seeks once on release, not on every move', () => {
    const onSeek = vi.fn()
    const slider = mount(onSeek)
    fire(slider, 'pointerdown', { clientX: 20, buttons: 1 })
    for (const x of [40, 80, 120, 160])
      fire(slider, 'pointermove', { clientX: x, buttons: 1 })
    expect(onSeek).not.toHaveBeenCalled()
    fire(slider, 'pointerup', { clientX: 160 })
    expect(onSeek).toHaveBeenCalledTimes(1)
    expect(onSeek).toHaveBeenCalledWith(80)
  })

  it('moves the playhead while dragging', () => {
    const slider = mount(vi.fn())
    fire(slider, 'pointerdown', { clientX: 20, buttons: 1 })
    fire(slider, 'pointermove', { clientX: 100, buttons: 1 })
    const thumb = slider.querySelector('i[aria-hidden="true"]') as HTMLElement
    expect(thumb.style.getPropertyValue('--ratio')).toBe('50%')
  })

  it('seeks on release after a click without movement', () => {
    const onSeek = vi.fn()
    const slider = mount(onSeek)
    fire(slider, 'pointerdown', { clientX: 50, buttons: 1 })
    fire(slider, 'pointerup', { clientX: 50 })
    expect(onSeek).toHaveBeenCalledTimes(1)
    expect(onSeek).toHaveBeenCalledWith(25)
  })

  it('reverts without seeking when the gesture is cancelled', () => {
    const onSeek = vi.fn()
    const slider = mount(onSeek)
    fire(slider, 'pointerdown', { clientX: 50, buttons: 1 })
    fire(slider, 'pointermove', { clientX: 150, buttons: 1 })
    fire(slider, 'pointercancel')
    fire(slider, 'pointerup', { clientX: 150 })
    expect(onSeek).not.toHaveBeenCalled()
  })

  it('keeps keyboard seeks immediate', () => {
    const onSeek = vi.fn()
    const slider = mount(onSeek)
    act(() => {
      slider.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'End', bubbles: true })
      )
    })
    expect(onSeek).toHaveBeenCalledWith(100)
  })
})
