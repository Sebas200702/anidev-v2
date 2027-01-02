import { createMoveOn } from '@player/cast/tv-link/move-on'
import { describe, expect, it, vi } from 'vitest'

const setup = (next: { ask?: 'play' } | undefined = {}) => {
  let uid = 'a'
  const play = vi.fn()
  const moveOn = createMoveOn({ uid: () => uid, next: () => next, play })
  return { moveOn, play, change: () => (uid = 'b') }
}

describe('the end told by the TV', () => {
  it('goes to the next one when the page did not', () => {
    vi.useFakeTimers()
    const { moveOn, play } = setup()
    moveOn.ended()
    vi.advanceTimersByTime(400)
    expect(play).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)

    expect(play).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('does nothing when the page moved, was told to stay or must ask', () => {
    vi.useFakeTimers()
    const moved = setup()
    moved.moveOn.ended()
    moved.change()
    const stayed = setup()
    stayed.moveOn.ended()
    stayed.moveOn.cancel()
    const asked = setup({ ask: 'play' })
    asked.moveOn.ended()
    vi.advanceTimersByTime(20_000)

    for (const { play } of [moved, stayed, asked])
      expect(play).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})
