/**
 * A failed progress sync never becomes an unhandled rejection.
 *
 * @module domains/player/__tests__/engines/episode/video-events-sync-failure
 */
import type { EpisodeContext } from '@player/engines/episode/context'
import { resetSession } from '@player/engines/episode/session'
import { bindVideoEvents } from '@player/engines/episode/video-events'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeVideo } from '@player/__tests__/helpers/video'

const unhandled = vi.fn()

beforeEach(() => {
  resetSession()
  process.on('unhandledRejection', unhandled)
})

afterEach(() => {
  process.off('unhandledRejection', unhandled)
  unhandled.mockClear()
})

describe('bindVideoEvents progress sync', () => {
  it('swallows a rejected recorder call from every event', async () => {
    const video = new FakeVideo()
    const failure = () => Promise.reject(new Error('network down'))
    const recorder = {
      onTimeUpdate: vi.fn(failure),
      onEnded: vi.fn(failure),
      onPause: vi.fn(failure),
      flush: vi.fn(),
    }
    const ctx = { video, recorder } as unknown as EpisodeContext
    bindVideoEvents(ctx, vi.fn(), createPlayerStore())
    for (const type of ['timeupdate', 'ended', 'pause'])
      video.dispatchEvent(new Event(type))
    await new Promise((resolve) => setTimeout(resolve, 10))
    expect(recorder.onTimeUpdate).toHaveBeenCalledOnce()
    expect(recorder.onEnded).toHaveBeenCalledOnce()
    expect(recorder.onPause).toHaveBeenCalledOnce()
    expect(unhandled).not.toHaveBeenCalled()
  })
})
