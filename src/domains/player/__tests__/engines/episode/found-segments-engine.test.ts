/**
 * Switching away and back after the list shrank keeps the skip chapters.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createEpisodeEngine } from '@player/engines/episode'
import {
  episodeControls,
  episodeSessionStore,
  resetSession,
} from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import { episodeItem, playbackData } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { toVtt } from '@player/__tests__/support/cue-lists'
import {
  shortCut,
  skips,
  source,
  theirs,
} from '@player/__tests__/support/moved-segments-rig'
import { track } from '@player/__tests__/support/playback-update-rig'
import { reference, settle } from '@player/__tests__/support/subtitle-sync-rig'

const files: Record<string, string> = {
  'sun.es': toVtt(reference),
  'bee.en': toVtt(shortCut),
}
const sun = source('sun')
const hop = source('hop', { priority: 20 })
const bee = source('bee', { skipTimes: theirs, priority: 30 })

beforeEach(() => resetSession())

describe('a source opened again after the list shrank', () => {
  it('still has its opening and ending', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls(undefined, () => video.ready())
    let publish: (data: PlaybackData) => void = () => undefined
    const engine = createEpisodeEngine({
      createVideo: () => video as unknown as HTMLVideoElement,
      createTrack: () => ({ dataset: {} }) as never,
      store: createPlayerStore(),
      report: vi.fn(),
      driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
      fetchImpl: (async (url: string) => {
        const file = files[url.split('/vtt/').at(-1) as string]
        return new Response(file ?? '{}', { status: file ? 200 : 401 })
      }) as never,
      poll: ({ onData }) =>
        new Promise<void>(() => {
          publish = onData
          onData({
            ...playbackData([sun, hop, bee]),
            subtitles: [track(1, 'sun', 'es'), track(2, 'bee', 'en')],
          })
        }),
      fetchSegments: async () => [],
    })
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    await settle()
    const found = skips()
    expect(found).toHaveLength(2)
    const shrunk = playbackData([sun, hop])
    publish({ ...shrunk, subtitles: [track(1, 'sun', 'es')] })
    const switched = () =>
      vi.waitFor(() =>
        expect(episodeSessionStore.getState().isSwitching).toBe(false)
      )

    episodeControls.selectServer(hop.id)
    await switched()
    await settle()
    episodeControls.selectServer(sun.id)
    await switched()
    await settle()

    expect(episodeSessionStore.getState().activeServerId).toBe(sun.id)
    expect(skips()).toEqual(found)
  })
})
