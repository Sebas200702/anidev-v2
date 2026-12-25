/**
 * Skip chapters follow every opened source, not only the first load.
 *
 * @module domains/player/__tests__/engines/episode
 */
import type { SkipSegment } from '@anime/services/skip-times'
import { createEpisodeEngine } from '@player/engines/episode'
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
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'

const sources = [
  { ...hlsSource, id: '1.a.sub', priority: 1, url: '/s/1' },
  { ...hlsSource, id: '1.b.sub', priority: 2, url: '/s/2' },
]
const durations: Record<string, number> = { '/s/1': 1440, '/s/2': 1420 }

/** An opening that starts at `start` seconds. */
const opening = (start: number) =>
  [
    { kind: 'op', startSeconds: start, endSeconds: start + 90 },
  ] as unknown as SkipSegment[]

const setup = (
  fetchSegments = vi.fn(
    async (_mal: number, _number: number, duration: number) =>
      opening(duration === 1440 ? 100 : 200)
  )
) => {
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, (instance) => {
    // Detaching the media forgets its duration, as a real element does.
    instance.destroy = vi.fn(() => {
      video.duration = Number.NaN
    })
    video.ready(durations[instance.url ?? ''])
  })
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(playbackData(sources)),
    fetchSegments,
  })
  const load = () =>
    engine.load(episodeItem(), { signal: new AbortController().signal })
  return { engine, video, load, fetchSegments }
}

const openingStart = () =>
  episodeSessionStore.getState().chapters.find((c) => c.title === 'op')?.start

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('skip chapters across source opens', () => {
  it('fetches them again for the duration of a switched source', async () => {
    const { load, fetchSegments } = setup()
    await load()
    await vi.waitFor(() => expect(openingStart()).toBe(100))
    episodeControls.selectServer('1.b.sub')
    await vi.waitFor(() => expect(openingStart()).toBe(200))
    expect(fetchSegments.mock.calls.map((call) => call[2])).toEqual([
      1440, 1420,
    ])
  })

  it('loads them when a switch releases the element as the load ends', async () => {
    const { engine, video, load } = setup()
    let durationAfterSwitch: number | undefined
    engine.subscribe((event) => {
      if (event.type !== 'ready' || durationAfterSwitch !== undefined) return
      episodeControls.selectServer('1.b.sub')
      durationAfterSwitch = video.duration
    })
    await load()
    expect(durationAfterSwitch).toBeNaN()
    await vi.waitFor(() => expect(openingStart()).toBe(200))
  })

  it('drops an answer for a source that was replaced meanwhile', async () => {
    const answers: Array<(segments: SkipSegment[]) => void> = []
    const { load } = setup(
      vi.fn(() => new Promise<SkipSegment[]>((done) => answers.push(done)))
    )
    await load()
    episodeControls.selectServer('1.b.sub')
    await vi.waitFor(() => expect(answers).toHaveLength(2))
    answers[1]?.(opening(200))
    await vi.waitFor(() => expect(openingStart()).toBe(200))
    answers[0]?.(opening(100))
    await Promise.resolve()
    await Promise.resolve()
    expect(openingStart()).toBe(200)
  })
})
