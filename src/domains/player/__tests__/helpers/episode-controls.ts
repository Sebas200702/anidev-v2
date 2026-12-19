import type { EpisodeContext } from '@player/engines/episode/context'
import { createEpisodeControls } from '@player/engines/episode/episode-controls'
import { resetSession } from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store/store'
import { beforeEach, vi } from 'vitest'
import { FakeVideo } from './video'

export { m } from './episode-controls-mocks'

/** Builds episode controls over a fake video and a fresh store. */
export const setup = () => {
  const video = new FakeVideo()
  video.play = vi.fn().mockResolvedValue(undefined)
  const ctx = {
    video,
    failover: { select: vi.fn() },
    createTrack: vi.fn(),
    watchCues: vi.fn(),
  } as unknown as EpisodeContext
  const store = createPlayerStore()
  const bundle = createEpisodeControls(ctx, store)
  return { video, ctx, store, ...bundle }
}

/** Resets the spies and the episode session before each test. */
export const resetEpisodeControlsEachTest = () =>
  beforeEach(() => {
    vi.resetAllMocks()
    resetSession()
  })
