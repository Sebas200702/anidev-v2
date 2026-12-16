/**
 * The poster stays until the video really plays and paints a frame.
 *
 * @module domains/player/__tests__/utils/first-play
 */
import { watchFirstPlay } from '@player/utils/frame-visibility'
import { describe, expect, it, vi } from 'vitest'

const setup = (overrides: Record<string, unknown> = {}) => {
  const callbacks: Array<() => void> = []
  const video = Object.assign(new EventTarget(), {
    paused: true,
    readyState: 4,
    requestVideoFrameCallback: (callback: () => void) => {
      callbacks.push(callback)
      return 1
    },
    ...overrides,
  })
  // Media events do not bubble; the capture listener on the surface sees the
  // video's events, which the fake models by delegating to the video.
  const surface = {
    addEventListener: video.addEventListener.bind(video),
    removeEventListener: video.removeEventListener.bind(video),
    dispatchEvent: video.dispatchEvent.bind(video),
    querySelector: () => video,
  }
  return { surface, video, callbacks }
}

describe('watchFirstPlay', () => {
  it('ignores a ready, paused element (resume seek, loaded frame)', () => {
    const { surface } = setup()
    const onPlayed = vi.fn()
    watchFirstPlay(surface, onPlayed)
    expect(onPlayed).not.toHaveBeenCalled()
  })

  it('fires only after the playing event and the first painted frame', () => {
    const { surface, video, callbacks } = setup()
    const onPlayed = vi.fn()
    watchFirstPlay(surface, onPlayed)
    video.dispatchEvent(new Event('playing'))
    expect(onPlayed).not.toHaveBeenCalled()
    for (const callback of callbacks) callback()
    expect(onPlayed).toHaveBeenCalledOnce()
  })

  it('fires for an element that is already playing', () => {
    const { surface, callbacks } = setup({ paused: false })
    const onPlayed = vi.fn()
    watchFirstPlay(surface, onPlayed)
    for (const callback of callbacks) callback()
    expect(onPlayed).toHaveBeenCalledOnce()
  })

  it('does nothing after the watcher stops', () => {
    const { surface, video, callbacks } = setup()
    const onPlayed = vi.fn()
    const stop = watchFirstPlay(surface, onPlayed)
    video.dispatchEvent(new Event('playing'))
    stop()
    for (const callback of callbacks) callback()
    expect(onPlayed).not.toHaveBeenCalled()
  })
})
