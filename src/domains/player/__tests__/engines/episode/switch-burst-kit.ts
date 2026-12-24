/** Shared fixtures for the episode source-switch burst tests. */
import { createEpisodeEngine } from '@player/engines/episode'
import { episodeSessionStore } from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import { expect, vi } from 'vitest'
import { episodeItem, hlsSource } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

export const src = (id: string) => ({
  ...hlsSource,
  id,
  priority: 1,
  url: `/s/${id}`,
})
export const [subEn, dubEn, dubEs] = [
  src('sub-en'),
  src('dub-en'),
  src('dub-es'),
]
export const second = { ...src('sub-en-2'), priority: 2 }
export const data: PlaybackData = {
  sources: { sub: [subEn, second], dub: [dubEn, dubEs] },
  subtitles: [],
  languages: [
    {
      kind: 'sub',
      language: 'en',
      label: 'English',
      sources: [subEn.id, second.id],
    },
    { kind: 'dub', language: 'en', label: 'English', sources: [dubEn.id] },
    { kind: 'dub', language: 'es', label: 'Español', sources: [dubEs.id] },
    {
      kind: 'sub',
      language: 'ja',
      label: 'Japanese',
      sources: [subEn.id, second.id],
    },
  ],
}

export const setup = () => {
  const video = new FakeVideo()
  // A new source opens at its `startPosition`, as hls.js does.
  const hls = createFakeHls(undefined, (instance) => {
    const { config } = instance as unknown as {
      config?: { startPosition?: number }
    }
    video.currentTime = config?.startPosition ?? 0
    video.ready()
  })
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    chain: {
      route: async () => ({ setVolume: vi.fn(), normalize: vi.fn() }),
    } as never,
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(data),
    fetchSegments: async () => [],
  })
  // Releasing a source pauses the element and rewinds it, as the browser does.
  const release = () => {
    video.paused = true
    video.currentTime = 0
  }
  const instrument = () => {
    for (const instance of hls.instances)
      vi.mocked(instance.destroy as () => void).mockImplementation(release)
  }
  return { engine, video, hls, instrument }
}

export const settle = async () => {
  await vi.waitFor(() =>
    expect(episodeSessionStore.getState().isSwitching).toBe(false)
  )
  await new Promise((resolve) => setTimeout(resolve, 0))
}

export const start = async (isPlaying: boolean) => {
  const kit = setup()
  await kit.engine.load(episodeItem(), {
    signal: new AbortController().signal,
  })
  if (isPlaying) await kit.engine.play()
  kit.video.currentTime = 42
  kit.instrument()
  return kit
}
