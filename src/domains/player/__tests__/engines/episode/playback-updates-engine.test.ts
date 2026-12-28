/**
 * A later poll reaches the skip times of the source on screen through the
 * engine, with no viewer action.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEpisodeEngine } from '@player/engines/episode'
import {
  episodeSessionStore,
  resetSession,
} from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import { episodeItem, playbackData } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { source, theirs } from '@player/__tests__/support/moved-segments-rig'
import {
  playlistsOf,
  settle,
} from '@player/__tests__/support/subtitle-sync-rig'

beforeEach(() => resetSession())

describe('a poll that brings a donor', () => {
  it('adds the opening and ending without fetching them again', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls(undefined, () => video.ready())
    // `FakeVideo` lasts 1440 s once ready: the donor's file is as long.
    const files: Record<string, string> = playlistsOf('bee', 1440)
    const fetchSegments = vi.fn(async () => [])
    let publish: (data: PlaybackData) => void = () => undefined
    const engine = createEpisodeEngine({
      createVideo: () => video as unknown as HTMLVideoElement,
      createTrack: () => ({ dataset: {} }) as never,
      store: createPlayerStore(),
      report: vi.fn(),
      driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
      fetchImpl: (async (url: string) => {
        const file = files[new URL(url, 'http://localhost').pathname]
        return new Response(file ?? '{}', { status: file ? 200 : 401 })
      }) as never,
      poll: ({ onData }) =>
        new Promise<void>(() => {
          publish = onData
          onData(playbackData([source('sun')]))
        }),
      fetchSegments,
    })
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    await settle()

    publish(playbackData([source('sun'), source('bee', { skipTimes: theirs })]))
    await settle()

    const titles = episodeSessionStore
      .getState()
      .chapters.map(({ title }) => title)
    expect(titles).toContain('Opening')
    expect(titles).toContain('Ending')
    expect(fetchSegments).toHaveBeenCalledTimes(1)
  })
})
