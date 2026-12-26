import { createEpisodeEngine } from '@player/engines/episode'
import { readLocalProgress } from '@player/engines/episode/progress'
import { createPlayerStore } from '@player/stores/use-player-store'
import type { EpisodeItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  episodeItem,
  hlsSource,
  playbackData,
} from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const sources = [
  { ...hlsSource, id: '1.a.sub', priority: 1, url: '/s/1' },
  { ...hlsSource, id: '1.b.sub', priority: 2, url: '/s/2' },
]
const episode4 = (): EpisodeItem =>
  episodeItem({
    uid: 'ep4',
    resourceId: 'episode:52991:4',
    payload: { malId: 52991, episodeId: '9002', number: 4 },
  })

type Poll = NonNullable<Parameters<typeof createEpisodeEngine>[0]>['poll']

const setup = (poll?: Poll, pip?: { close: () => void }) => {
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
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: poll ?? (async ({ onData }) => onData(playbackData(sources))),
    fetchSegments: async () => [],
    createPip: pip ? () => pip as never : undefined,
  })
  const load = (item: EpisodeItem = episodeItem()) =>
    engine.load(item, { signal: new AbortController().signal })
  return { engine, video, hls, load }
}

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('episode engine failover keeps the play state', () => {
  const failOver = async (isPlaying: boolean) => {
    const { engine, video, hls, load } = setup()
    await load()
    if (isPlaying) await engine.play()
    // Releasing the old source pauses the element, as the browser does.
    vi.mocked(hls.instances[0]?.destroy as () => void).mockImplementation(
      () => {
        video.paused = true
      }
    )
    video.play.mockClear()
    hls.instances[0]?.emit('error', { fatal: true, type: 'network' })
    await vi.waitFor(() => expect(hls.instances).toHaveLength(2))
    await new Promise((resolve) => setTimeout(resolve, 0))
    return video
  }

  it('resumes playback after a source died while playing', async () => {
    const video = await failOver(true)
    expect(video.play).toHaveBeenCalledTimes(1)
    expect(video.paused).toBe(false)
  })

  it('stays paused after a source died while paused', async () => {
    const video = await failOver(false)
    expect(video.play).not.toHaveBeenCalled()
    expect(video.paused).toBe(true)
  })
})

describe('episode engine load switching', () => {
  it('records progress for the right episode after a normal load', async () => {
    const { video, load } = setup()
    await load()
    video.currentTime = 50
    video.pause()
    expect(readLocalProgress(52991, 3)?.seconds).toBe(50)
  })

  it('never routes the next episode events to the previous recorder', async () => {
    const waiting: Poll = ({ signal }) =>
      new Promise<void>((resolve) =>
        signal.addEventListener('abort', () => resolve(), { once: true })
      )
    let turn = 0
    const { video, load } = setup((args) =>
      turn++ === 0
        ? (async () => args.onData(playbackData(sources)))()
        : waiting(args)
    )
    await load()
    video.currentTime = 100
    void load(episode4()).catch(() => undefined)
    // The new load seeks and pauses at 0 while it is still resolving.
    video.currentTime = 0
    video.pause()
    video.dispatchEvent(new Event('timeupdate'))
    expect(readLocalProgress(52991, 3)?.seconds).toBe(100)
    expect(readLocalProgress(52991, 4)).toBeUndefined()
  })

  it('keeps loading while the latest of two fast loads is pending', async () => {
    let release: (() => void) | undefined
    let turn = 0
    const { engine, load } = setup(({ signal, onData }) => {
      turn += 1
      if (turn === 1)
        return new Promise<void>((resolve) =>
          signal.addEventListener('abort', () => resolve(), { once: true })
        )
      return new Promise<void>((resolve) => {
        release = () => {
          onData(playbackData(sources))
          resolve()
        }
      })
    })
    const first = load().catch(() => undefined)
    const second = load(episode4())
    await first
    expect(engine.getSnapshot().status).toBe('loading')
    await vi.waitFor(() => expect(release).toBeDefined())
    release?.()
    await second
    expect(engine.getSnapshot().status).not.toBe('loading')
  })
})

describe('episode engine destroy', () => {
  it('closes the Picture-in-Picture window', () => {
    const pip = { close: vi.fn() }
    const { engine } = setup(undefined, pip)
    engine.destroy()
    expect(pip.close).toHaveBeenCalledTimes(1)
  })
})
