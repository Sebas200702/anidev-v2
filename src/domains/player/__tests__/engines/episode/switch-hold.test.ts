/**
 * While a source opens, the player keeps showing the viewer's position,
 * duration and play state: the released element reads 0:00 with no duration,
 * which made the timeline unseekable and dropped a click on it.
 *
 * @module domains/player/__tests__/engines/episode/switch-hold
 */
import { createEpisodeEngine } from '@player/engines/episode'
import { episodeControls } from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store'
import { episodeItem } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { data, second, settle } from './switch-burst-kit'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})

/** A player whose next source stays closed until the test opens it. */
const start = async (stallMs = 5000) => {
  const video = new FakeVideo()
  let isHeld = false
  const release = () => {
    video.paused = true
    video.currentTime = 0
    video.duration = Number.NaN
  }
  const open = (position: number) => {
    video.currentTime = position
    video.ready()
  }
  const hls = createFakeHls(undefined, (instance) => {
    const { config } = instance as unknown as {
      config?: { startPosition?: number }
    }
    if (!isHeld) return open(config?.startPosition ?? 0)
  })
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    chain: {
      route: async () => ({ setVolume: vi.fn(), normalize: vi.fn() }),
    } as never,
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(data),
    fetchSegments: async () => [],
  })
  await engine.load(episodeItem(), { signal: new AbortController().signal })
  await engine.play()
  video.currentTime = 42
  const switchServer = async () => {
    for (const instance of hls.instances)
      vi.mocked(instance.destroy as () => void).mockImplementation(release)
    isHeld = true
    episodeControls.selectServer(second.id)
    await vi.waitFor(() => expect(hls.instances).toHaveLength(2))
    return () => {
      const { config } = hls.instances[1] as unknown as {
        config?: { startPosition?: number }
      }
      open(config?.startPosition ?? 0)
    }
  }
  const hold = (value: boolean) => {
    isHeld = value
  }
  return { engine, video, hls, hold, release, switchServer }
}

describe('snapshot while a source opens', () => {
  it('keeps the position, duration and play state of the viewer', async () => {
    const { engine, video, switchServer } = await start()
    await switchServer()
    expect(video.paused).toBe(true)
    expect(engine.getSnapshot()).toMatchObject({
      position: 42,
      duration: 1440,
      status: 'playing',
    })
  })

  it('shows a seek made meanwhile and opens there, still playing', async () => {
    const { engine, video, switchServer } = await start()
    const open = await switchServer()
    engine.seek(1000)
    expect(engine.getSnapshot().position).toBe(1000)
    open()
    await settle()
    expect(video.currentTime).toBe(1000)
    expect(video.paused).toBe(false)
    expect(engine.getSnapshot().position).toBe(1000)
  })

  it('reads the element again once the switch is over', async () => {
    const { engine, video, switchServer } = await start()
    const open = await switchServer()
    open()
    await settle()
    video.currentTime = 7
    expect(engine.getSnapshot().position).toBe(7)
  })
})

describe('a source that is slow to open', () => {
  it('goes back to the previous source and keeps playing', async () => {
    const { video, hls, hold, release } = await start(30)
    for (const instance of hls.instances)
      vi.mocked(instance.destroy as () => void).mockImplementation(release)
    hold(true)
    episodeControls.selectLanguage('dub:es')
    await vi.waitFor(() => expect(hls.instances.length).toBeGreaterThan(1))
    // The new source never opens; the one it falls back to does.
    hold(false)
    await settle()
    expect(video.currentTime).toBe(42)
    expect(video.paused).toBe(false)
  })
})
