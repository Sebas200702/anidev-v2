// @vitest-environment happy-dom
/**
 * Dragging the mini player with a pointer that leaves the card at once.
 *
 * @module domains/player/__tests__/components/mini-drag
 */
import { useMiniDrag } from '@player/components/MiniPlayer/use-mini-drag'
import { playerStore } from '@player/stores/use-player-store/store'
import { act, useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@player/components/MediaShell/layer-sync', () => ({
  requestLayerSync: vi.fn(),
}))

function Card() {
  const ref = useRef<HTMLDivElement>(null)
  useMiniDrag(ref, true)
  return (
    <div ref={ref} data-card>
      <span data-mini-drag />
    </div>
  )
}

let root: Root
const query = (selector: string) =>
  document.querySelector<HTMLElement>(selector) as HTMLElement
const fire = (target: EventTarget, type: string, x: number, y: number) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: x,
      clientY: y,
    })
  )

beforeEach(async () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  const host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  await act(async () => root.render(<Card />))
  query('[data-card]').setPointerCapture = vi.fn()
})
afterEach(async () => {
  await act(async () => root.unmount())
  document.body.innerHTML = ''
})

describe('useMiniDrag', () => {
  it('follows a pointer whose first move is already outside the card', () => {
    playerStore.setState((state) => ({
      prefs: {
        ...state.prefs,
        mini: { ...state.prefs.mini, place: 'bottom-right' },
      },
    }))
    fire(query('[data-mini-drag]'), 'pointerdown', 950, 740)
    fire(document.body, 'pointermove', 40, 90)
    fire(document.body, 'pointerup', 40, 90)
    expect(playerStore.getState().prefs.mini.place).toBe('top-left')
  })

  it('does not select the text of the page while it is pressed', () => {
    const select = () => {
      const event = new Event('selectstart', {
        bubbles: true,
        cancelable: true,
      })
      query('[data-mini-drag]').dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(select()).toBe(true)
  })

  it('lets go of the page once released', () => {
    fire(query('[data-mini-drag]'), 'pointerdown', 950, 740)
    fire(document.body, 'pointerup', 950, 740)
    const before = query('[data-card]').style.transform
    fire(document.body, 'pointermove', 40, 90)
    fire(document.body, 'pointerup', 40, 90)
    expect(query('[data-card]').style.transform).toBe(before)
  })
})
