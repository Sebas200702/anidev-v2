// @vitest-environment happy-dom
/**
 * Music shortcuts: Alt+[ / Alt+] set the A-B loop points of a music item.
 *
 * @module domains/player/__tests__/components/use-music-shortcuts
 */
import { useMusicShortcuts } from '@player/components/MediaShell/use-music-shortcuts'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '../helpers/render-hook'

const m = vi.hoisted(() => ({
  setLoopPoint: vi.fn(),
  current: { kind: 'music' } as { kind: string } | undefined,
}))
vi.mock('@player/services/music-extras', () => ({
  musicExtrasControls: { setLoopPoint: m.setLoopPoint },
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.current,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: { getState: () => ({}) },
}))

const press = (init: KeyboardEventInit, target: EventTarget = document) => {
  const event = new KeyboardEvent('keydown', {
    bubbles: true,
    cancelable: true,
    altKey: true,
    ...init,
  })
  target.dispatchEvent(event)
  return event
}

beforeEach(() => {
  vi.clearAllMocks()
  m.current = { kind: 'music' }
})

describe('useMusicShortcuts', () => {
  it('Alt+[ and Alt+] mark loop points A and B', () => {
    const { unmount } = renderHook(useMusicShortcuts)
    const a = press({ code: 'BracketLeft' })
    press({ code: 'BracketRight' })
    expect(m.setLoopPoint.mock.calls).toEqual([['a'], ['b']])
    expect(a.defaultPrevented).toBe(true)
    unmount()
  })

  it.each([
    ['without Alt', { code: 'BracketLeft', altKey: false }],
    ['with Ctrl', { code: 'BracketLeft', ctrlKey: true }],
    ['with Meta', { code: 'BracketLeft', metaKey: true }],
    ['on another key', { code: 'KeyA' }],
  ])('ignores the chord %s', (_name, init) => {
    const { unmount } = renderHook(useMusicShortcuts)
    press(init)
    expect(m.setLoopPoint).not.toHaveBeenCalled()
    unmount()
  })

  it('ignores the chord while typing in a field', () => {
    const { unmount } = renderHook(useMusicShortcuts)
    const input = document.createElement('input')
    document.body.append(input)
    press({ code: 'BracketLeft' }, input)
    expect(m.setLoopPoint).not.toHaveBeenCalled()
    input.remove()
    unmount()
  })

  it('does nothing unless the current item is music', () => {
    m.current = { kind: 'episode' }
    const { unmount } = renderHook(useMusicShortcuts)
    const event = press({ code: 'BracketLeft' })
    expect(m.setLoopPoint).not.toHaveBeenCalled()
    expect(event.defaultPrevented).toBe(false)
    unmount()
  })

  it('stops listening after unmount', () => {
    const { unmount } = renderHook(useMusicShortcuts)
    unmount()
    press({ code: 'BracketLeft' })
    expect(m.setLoopPoint).not.toHaveBeenCalled()
  })
})
