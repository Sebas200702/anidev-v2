/**
 * One cut per room: which sources open, which are off, and what happens when
 * none matches. Drives the real engine over a fake element.
 *
 * @module domains/player/__tests__/engines/episode/room-version
 */
import { createEpisodeEngine } from '@player/engines/episode'
import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { NO_ROOM, roomSessionStore } from '@player/services/room-state'
import { createPlayerStore } from '@player/stores/use-player-store'
import { episodeItem } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { data, dubEn, dubEs, second, settle, subEn } from './switch-burst-kit'

const LENGTHS = {
  [subEn.id]: 1402,
  [second.id]: 1409,
  [dubEn.id]: 1402.9,
  [dubEs.id]: 1423,
}
const session = () => episodeSessionStore.getState()
const fixVersion = (key: string, seconds: number) =>
  roomSessionStore.setState({ version: { uid: 'ep-uid', key, seconds } })

/** `durations: null` is a server that could not say how long they last. */
const open = async ({
  broken = [] as string[],
  durations = LENGTHS as Record<string, number> | null,
  playback = data as PlaybackData,
  report = vi.fn(),
} = {}) => {
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, ({ url }) => {
    const id = String(url).replace('/s/', '')
    if (broken.includes(id)) video.dispatchEvent(new Event('error'))
    else video.ready(LENGTHS[id])
  })
  const engine = createEpisodeEngine({
    createVideo: () => video as unknown as HTMLVideoElement,
    createTrack: () => ({ dataset: {} }) as never,
    store: createPlayerStore(),
    chain: {
      route: async () => ({ setVolume: vi.fn(), normalize: vi.fn() }),
    } as never,
    report,
    driver: { loadHls: async () => hls.Hls, stallMs: 1000 },
    fetchImpl: (async (url: string) =>
      String(url).endsWith('/durations') && durations
        ? Response.json({ data: durations })
        : new Response('{}', { status: 401 })) as never,
    poll: async ({ onData }) => onData(playback),
    fetchSegments: async () => [],
  })
  await engine.load(episodeItem(), { signal: new AbortController().signal })
  await vi.waitFor(() => expect(session().cut).not.toBeNull())
  await settle()
  return { report, urls: () => hls.instances.map(({ url }) => url) }
}

const prefer = (preferred: string, audio: string) =>
  localStorage.setItem(
    'anidev:player:prefs',
    JSON.stringify({ language: { preferred, fallback: 'en', audio } })
  )

beforeEach(() => {
  const stored = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  })
  prefer('en', 'sub')
  roomSessionStore.setState({ ...NO_ROOM, room: {} as never })
})
afterEach(() => {
  roomSessionStore.setState(NO_ROOM)
  vi.unstubAllGlobals()
})

describe('alone', () => {
  it('never asks for lengths nor switches anything off', async () => {
    roomSessionStore.setState(NO_ROOM)
    await open()
    expect(session().offKeys).toEqual([])
    expect(session().servers.some(({ isOff }) => isOff)).toBe(false)
  })
})

describe('in a room', () => {
  it('says which version it opened', async () => {
    await open()
    expect(session().cut).toEqual({
      uid: 'ep-uid',
      key: 'sub:en',
      seconds: 1402,
      isApart: false,
    })
  })

  it('switches off the languages and servers with another length', async () => {
    fixVersion('sub:en', 1402)
    await open()
    expect(session().offKeys).toEqual(['dub:es'])
    expect(session().servers.map(({ id, isOff }) => [id, isOff])).toEqual([
      [subEn.id, false],
      [second.id, true],
    ])
    episodeControls.selectLanguage('dub:es')
    episodeControls.selectServer(second.id)
    await settle()
    expect(session().activeServerId).toBe(subEn.id)
    episodeControls.selectLanguage('dub:en')
    await settle()
    expect(session().activeServerId).toBe(dubEn.id)
  })

  it("enters with the host's when the preferred one is off", async () => {
    prefer('es', 'dub')
    fixVersion('dub:en', 1402.9)
    const { urls } = await open()
    expect(session().selectedKey).toBe('dub:en')
    expect(urls()).toEqual(['/s/dub-en'])
  })

  it('changes to it when the version comes after opening', async () => {
    prefer('es', 'dub')
    await open()
    expect(session().selectedKey).toBe('dub:es')
    fixVersion('sub:en', 1402)
    await settle()
    expect(session().selectedKey).toBe('sub:en')
    expect(session().cut?.seconds).toBe(1402)
  })

  it('checks a source nobody measured when it opens', async () => {
    prefer('es', 'dub')
    fixVersion('sub:en', 1402)
    const { report } = await open({ durations: null })
    expect(session().cut?.seconds).toBe(1402)
    expect(session().offKeys).toEqual(['dub:es'])
    expect(report).not.toHaveBeenCalled()
  })

  it('moves to another language of the same cut when its servers fail', async () => {
    fixVersion('sub:en', 1402)
    const { report } = await open({ broken: [subEn.id] })
    expect(session().selectedKey).toBe('dub:en')
    expect(report).toHaveBeenCalledTimes(1)
    expect(session().cut?.isApart).toBe(false)
  })

  it('plays another cut only when nothing else is left, and says so', async () => {
    fixVersion('sub:en', 1402)
    await open({ broken: [subEn.id, dubEn.id] })
    expect(session().cut).toMatchObject({ seconds: 1409, isApart: true })
    expect(session().notice).toMatch(/cut differently/)
    expect(session().offKeys).toEqual([])
    // The host moved the room to what does play.
    fixVersion('sub:en', 1409)
    await settle()
    expect(session().cut).toMatchObject({ seconds: 1409, isApart: false })
  })
})
