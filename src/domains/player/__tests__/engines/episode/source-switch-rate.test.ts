/**
 * The viewer's speed survives a source switch (S14): loading a new source
 * resets `playbackRate` to `defaultPlaybackRate`, as a real element does.
 *
 * @module domains/player/__tests__/engines/episode/source-switch-rate
 */
import { createEpisodeEngine } from '@player/engines/episode'
import { episodeControls } from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { episodeItem, hlsSource } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const sub = { ...hlsSource, id: '1.sub', priority: 1, url: '/s/sub' }
const dub = { ...hlsSource, id: '1.dub', priority: 1, url: '/s/dub' }
const data: PlaybackData = {
  sources: { sub: [sub], dub: [dub] },
  subtitles: [],
  languages: [
    { kind: 'sub', language: 'en', label: 'English', sources: [sub.id] },
    { kind: 'dub', language: 'en', label: 'English', sources: [dub.id] },
  ],
}

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('episode speed across a source switch', () => {
  it('keeps 1.5x on the element and in the store after a server switch', async () => {
    const video = new FakeVideo()
    const hls = createFakeHls(undefined, () => {
      video.playbackRate = video.defaultPlaybackRate
      video.dispatchEvent(new Event('ratechange'))
      video.ready()
    })
    const store = createPlayerStore()
    const engine = createEpisodeEngine({
      createVideo: () => video as unknown as HTMLVideoElement,
      createTrack: () => ({ dataset: {} }) as never,
      store,
      report: vi.fn(),
      driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
      fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
      poll: async ({ onData }) => onData(data),
      fetchSegments: async () => [],
    })
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    episodeControls.setRate(1.5)
    episodeControls.selectLanguage('dub:en')
    await vi.waitFor(() => expect(hls.instances.length).toBeGreaterThan(1))
    await vi.waitFor(() => expect(video.playbackRate).toBe(1.5))
    expect(store.getState().playback.rate).toBe(1.5)
  })
})
