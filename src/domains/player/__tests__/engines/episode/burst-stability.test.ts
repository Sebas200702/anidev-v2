import { createEpisodeEngine } from '@player/engines/episode'
import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import type { EpisodeItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  episodeItem,
  hlsSource,
  playbackData,
} from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const one = { ...hlsSource, id: '1.one.sub', priority: 1, url: '/s/one' }
const two = { ...hlsSource, id: '1.two.sub', priority: 2, url: '/s/two' }
const three = { ...hlsSource, id: '1.three.sub', priority: 3, url: '/s/three' }
const servers: PlaybackData = playbackData([one, two, three])
const episode2 = (): EpisodeItem =>
  episodeItem({
    uid: 'ep2',
    resourceId: 'episode:52991:2',
    payload: { malId: 52991, episodeId: '9000', number: 2 },
  })

const setup = (fetchImpl?: unknown) => {
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, () => video.ready())
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    chain: {
      route: async () => ({ setVolume: vi.fn(), normalize: vi.fn() }),
    } as never,
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (fetchImpl ??
      (async () => new Response('{}', { status: 401 }))) as never,
    poll: async ({ onData }) => onData(servers),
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

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('rapid episode change', () => {
  it('never lets a superseded load open a source after the newer one', async () => {
    let answerFirst: (() => void) | undefined
    let calls = 0
    const { engine, hls, video } = setup(() =>
      ++calls === 1
        ? new Promise<Response>((resolve) => {
            answerFirst = () => resolve(new Response('{}', { status: 401 }))
          })
        : Promise.resolve(new Response('{}', { status: 401 }))
    )
    const signal = new AbortController().signal
    const first = engine.load(episodeItem(), { signal }).catch((e) => e)
    const second = engine.load(episode2(), { signal })
    await second
    answerFirst?.()
    const outcome = await first
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(outcome).toBeInstanceOf(DOMException)
    expect(hls.instances).toHaveLength(1)
    await engine.play()
    expect(video.paused).toBe(false)
  })
})

describe('rapid server switch', () => {
  const burst = async (isPlaying: boolean, clicks: string[]) => {
    const { engine, video, hls, instrument } = setup()
    await engine.load(episodeItem(), {
      signal: new AbortController().signal,
    })
    if (isPlaying) await engine.play()
    video.currentTime = 42
    instrument()
    for (const id of clicks) {
      episodeControls.selectServer(id)
      instrument()
    }
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
    await new Promise((resolve) => setTimeout(resolve, 0))
    return { video, hls }
  }
  it('keeps playing at the same position after three quick picks', async () => {
    const { video, hls } = await burst(true, [two.id, one.id, two.id])
    expect(hls.instances.at(-1)?.url).toBe('/s/two')
    expect(video.paused).toBe(false)
    expect(video.currentTime).toBe(42)
  })

  it('keeps position and play state for a single pick', async () => {
    const { video, hls } = await burst(true, [two.id])
    expect(hls.instances.at(-1)?.url).toBe('/s/two')
    expect(video.paused).toBe(false)
    expect(video.currentTime).toBe(42)
  })

  it('stays paused after a burst that started paused', async () => {
    const { video } = await burst(false, [two.id, one.id, two.id])
    expect(video.paused).toBe(true)
  })
})

describe('overlapping failovers', () => {
  const overlap = async (isPlaying: boolean) => {
    const { engine, video, hls, instrument } = setup()
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    if (isPlaying) await engine.play()
    video.currentTime = 42
    instrument()
    const [dying] = hls.instances
    dying?.emit('error', { fatal: true, type: 'network' })
    // The first reopen already released the element when the second error hits.
    await vi.waitFor(() => expect(video.currentTime).toBe(0))
    dying?.emit('error', { fatal: true, type: 'network' })
    await vi.waitFor(() => expect(hls.instances.length).toBeGreaterThan(1))
    await new Promise((resolve) => setTimeout(resolve, 20))
    return video
  }

  it('keeps playing at the original position after two quick fatal errors', async () => {
    const video = await overlap(true)
    expect(video.paused).toBe(false)
    expect(video.currentTime).toBe(42)
  })

  it('stays paused after two quick fatal errors that began paused', async () => {
    const video = await overlap(false)
    expect(video.paused).toBe(true)
  })
})
