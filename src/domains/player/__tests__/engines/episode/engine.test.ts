import { createEpisodeEngine } from '@player/engines/episode'
import { writeLocalProgress } from '@player/engines/episode/progress'
import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import { createPlayerStore } from '@player/stores/use-player-store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  episodeItem,
  hlsSource,
  playbackData,
} from '@player/__tests__/helpers/episode'
import {
  createFakeHls,
  FakeVideo,
  killByNetwork,
} from '@player/__tests__/helpers/video'

const sources = [
  { ...hlsSource, id: '1.a.sub', priority: 1, url: '/s/1' },
  { ...hlsSource, id: '1.b.sub', priority: 2, url: '/s/2' },
]

interface SetupOptions {
  broken?: string[]
  levels?: number[]
  quality?: { mode: 'auto' | 'max' | 'fixed'; height: number }
  resume?: 'auto' | 'start' | 'ask'
  chain?: unknown
}

const setup = ({
  broken = [],
  levels,
  quality,
  resume,
  chain,
}: SetupOptions = {}) => {
  const video = new FakeVideo()
  const hls = createFakeHls(levels, (instance) => {
    if (broken.includes(instance.url ?? ''))
      instance.emit('error', { fatal: true, type: 'network' })
    else video.ready()
  })
  const store = createPlayerStore()
  store.setState((state) => ({
    prefs: {
      ...state.prefs,
      video: {
        ...state.prefs.video,
        quality: quality ?? state.prefs.video.quality,
        resume: resume ?? 'auto',
      },
    },
  }))
  const report = vi.fn()
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store,
    chain: chain as never,
    report,
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(playbackData(sources)),
    fetchSegments: async () => [],
  })
  const load = (startAt?: number) =>
    engine.load(episodeItem(), {
      startAt,
      signal: new AbortController().signal,
    })
  return { engine, video, hls, report, load, store }
}

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('episode engine', () => {
  it('sends the sound through the chain when it plays, and the volume with it', async () => {
    const route = { setVolume: vi.fn(), normalize: vi.fn() }
    const chain = { route: vi.fn(async () => route) }
    const { engine, video, load } = setup({ chain })
    await load()
    engine.setVolume(0.6)
    expect(video.volume).toBe(0.6)
    await engine.play()
    expect(chain.route).toHaveBeenCalledWith(video, 'anime')
    engine.setVolume(0.2)
    expect(route.setVolume).toHaveBeenCalledWith(0.2)
    expect(video.play).toHaveBeenCalled()
  })

  it('loads the first source and publishes the languages', async () => {
    const { engine, hls, load } = setup()
    await load()
    expect(hls.instances[0]?.url).toBe('/s/1')
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:es')
    expect(engine.getSnapshot().duration).toBe(1440)
  })

  it('resumes from the local progress and offers the short ticket', async () => {
    writeLocalProgress(52991, 3, 242, 1440)
    const { hls, load } = setup()
    await load()
    expect(hls.instances[0]?.config).toMatchObject({ startPosition: 242 })
    expect(episodeSessionStore.getState().resume).toEqual({
      prompt: 'ticket',
      savedAt: 242,
    })
  })

  it('asks before resuming: the first play waits for the card and Continue plays', async () => {
    writeLocalProgress(52991, 3, 242, 1440)
    const { engine, video, load } = setup({ resume: 'ask' })
    await load()
    expect(episodeSessionStore.getState().resume).toEqual({
      prompt: 'ask',
      savedAt: 242,
    })
    await engine.play()
    expect(video.play).not.toHaveBeenCalled()
    episodeControls.dismissResume()
    expect(video.play).toHaveBeenCalledTimes(1)
    expect(episodeSessionStore.getState().resume.prompt).toBe('none')
  })

  it('asks: From the start rewinds and plays, and a later play is not held', async () => {
    writeLocalProgress(52991, 3, 242, 1440)
    const { engine, video, load } = setup({ resume: 'ask' })
    await load()
    await engine.play()
    video.currentTime = 242
    episodeControls.restartFromStart()
    expect(video.currentTime).toBe(0)
    expect(video.play).toHaveBeenCalledTimes(1)
    await engine.play()
    expect(video.play).toHaveBeenCalledTimes(2)
  })

  it('the automatic ticket never pauses or restarts playback by itself', async () => {
    writeLocalProgress(52991, 3, 242, 1440)
    const { engine, video, load } = setup()
    await load()
    await engine.play()
    expect(video.play).toHaveBeenCalledTimes(1)
    episodeControls.dismissResume()
    expect(video.play).toHaveBeenCalledTimes(1)
  })

  it('starts over when the preference says so, and ignores resume on a restored start', async () => {
    writeLocalProgress(52991, 3, 242, 1440)
    const first = setup({ resume: 'start' })
    await first.load()
    expect(first.hls.instances[0]?.config).toMatchObject({ startPosition: -1 })
    const restored = setup()
    await restored.load(90)
    expect(restored.hls.instances[0]?.config).toMatchObject({
      startPosition: 90,
    })
    expect(episodeSessionStore.getState().resume.prompt).toBe('none')
  })

  it('fails over silently to the next server, keeping the position', async () => {
    const { hls, report, load } = setup({ broken: ['/s/1'] })
    await load(120)
    expect(hls.instances.map((i) => i.url)).toEqual(['/s/1', '/s/2'])
    expect(hls.instances[1]?.config).toMatchObject({ startPosition: 120 })
    expect(report).toHaveBeenCalledTimes(1)
    expect(episodeSessionStore.getState().activeServerId).toBe('1.b.sub')
  })

  it('rejects once every server failed', async () => {
    const { load } = setup({ broken: ['/s/1', '/s/2'] })
    await expect(load()).rejects.toMatchObject({
      code: 'PLAYER_SOURCES_EXHAUSTED',
    })
  })

  it('recovers a source that dies while playing, from the same position', async () => {
    const { video, hls, engine, load } = setup()
    await load()
    video.currentTime = 600
    const events: string[] = []
    engine.subscribe((event) => events.push(event.type))
    killByNetwork(hls.instances[0])
    await vi.waitFor(() => expect(hls.instances).toHaveLength(2))
    expect(hls.instances[1]?.url).toBe('/s/2')
    expect(hls.instances[1]?.config).toMatchObject({ startPosition: 600 })
  })

  it('applies the quality preference after load', async () => {
    const fixed = setup({ quality: { mode: 'fixed', height: 720 } })
    await fixed.load()
    expect(fixed.hls.instances[0]?.currentLevel).toBe(1)
    const max = setup({ quality: { mode: 'max', height: 720 } })
    await max.load()
    expect(max.hls.instances[0]?.currentLevel).toBe(2)
    expect(
      episodeSessionStore.getState().qualityOptions.map((o) => o.height)
    ).toEqual([1080, 720, 360])
  })

  it('sets the playback speed on the element and the store', async () => {
    const { engine, video, store } = setup()
    await engine.load(episodeItem(), { signal: new AbortController().signal })
    engine.setRate(1.5)
    expect(video.playbackRate).toBe(1.5)
    expect(store.getState().playback.rate).toBe(1.5)
  })
})
