// @vitest-environment happy-dom
/**
 * Unit tests for the overlay countdown (pause on hold, auto-continue at 0).
 *
 * @module domains/player/__tests__/components/use-countdown
 */
import { useCountdown } from '@player/components/EpisodeOverlay/use-countdown'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLElement
let root: Root
const onDone = vi.fn()

function Probe({ isPaused }: { isPaused: boolean }) {
  const { seconds } = useCountdown(6000, true, onDone, isPaused)
  return <span>{seconds}</span>
}
const mount = (isPaused: boolean) =>
  act(() => {
    root.render(<Probe isPaused={isPaused} />)
  })

beforeEach(() => {
  vi.useFakeTimers()
  onDone.mockReset()
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  vi.useRealTimers()
})

describe('useCountdown', () => {
  it('calls onDone once when it reaches zero', () => {
    mount(false)
    act(() => {
      vi.advanceTimersByTime(6200)
    })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('freezes while paused and resumes from where it stopped', () => {
    mount(false)
    act(() => {
      vi.advanceTimersByTime(2000)
    })
    mount(true)
    act(() => {
      vi.advanceTimersByTime(10000)
    })
    expect(onDone).not.toHaveBeenCalled()
    expect(host.textContent).toBe('4')
    mount(false)
    act(() => {
      vi.advanceTimersByTime(4200)
    })
    expect(onDone).toHaveBeenCalledTimes(1)
  })
})
