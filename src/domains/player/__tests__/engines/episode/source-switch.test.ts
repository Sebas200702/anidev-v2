import { createEpisodeEngine } from '@player/engines/episode'
import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { createPlayerStore } from '@player/stores/use-player-store'
import type { EngineEvent } from '@player/types'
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

const setup = (broken: string[] = []) => {
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, (instance) => {
    if (broken.includes(instance.url ?? ''))
      instance.emit('error', { fatal: true, type: 'network' })
    else video.ready()
  })
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    report: vi.fn(),
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async () => new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(data),
    fetchSegments: async () => [],
  })
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  const switching = () =>
    events.filter((event) => event.type === 'switching') as Array<{
      isSwitching: boolean
    }>
  return { engine, video, hls, events, switching }
}

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

const load = (engine: ReturnType<typeof setup>['engine']) =>
  engine.load(episodeItem(), { signal: new AbortController().signal })

describe('episode source switch', () => {
  it('shows the loading state and the picked value synchronously', async () => {
    const { engine, switching } = setup()
    await load(engine)
    episodeControls.selectLanguage('dub:en')
    expect(switching()).toEqual([{ type: 'switching', isSwitching: true }])
    expect(episodeSessionStore.getState().isSwitching).toBe(true)
    expect(episodeSessionStore.getState().selectedKey).toBe('dub:en')
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
    expect(switching().map((event) => event.isSwitching)).toEqual([true, false])
  })

  it('keeps the position and resumes playing without another click', async () => {
    const { engine, video, hls } = setup()
    await load(engine)
    await engine.play()
    video.currentTime = 300
    video.play.mockClear()
    episodeControls.selectLanguage('dub:en')
    await vi.waitFor(() => expect(video.play).toHaveBeenCalledTimes(1))
    expect(hls.instances.at(-1)?.url).toBe('/s/dub')
    expect(hls.instances.at(-1)?.config).toMatchObject({ startPosition: 300 })
  })

  it('stays paused when it was paused, but still ends the loading state', async () => {
    const { engine, video } = setup()
    await load(engine)
    video.play.mockClear()
    episodeControls.selectLanguage('dub:en')
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
    expect(video.play).not.toHaveBeenCalled()
  })

  it('reverts to the previous variant with a notice when the new one fails', async () => {
    const { engine, hls, events } = setup(['/s/dub'])
    await load(engine)
    episodeControls.selectLanguage('dub:en')
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
    const session = episodeSessionStore.getState()
    expect(session.selectedKey).toBe('sub:en')
    expect(session.notice).toBe('Could not switch to DUB')
    expect(hls.instances.at(-1)?.url).toBe('/s/sub')
    expect(events.some((event) => event.type === 'error')).toBe(false)
  })

  it('treats a server pick as a source change', async () => {
    const { engine, switching } = setup()
    await load(engine)
    episodeControls.selectServer('1.sub')
    expect(switching()[0]?.isSwitching).toBe(true)
    await vi.waitFor(() =>
      expect(episodeSessionStore.getState().isSwitching).toBe(false)
    )
  })

  it('does not treat a speed change as a source change', async () => {
    const { engine, switching } = setup()
    await load(engine)
    episodeControls.setRate(1.5)
    expect(switching()).toEqual([])
    expect(episodeSessionStore.getState().isSwitching).toBe(false)
  })
})
