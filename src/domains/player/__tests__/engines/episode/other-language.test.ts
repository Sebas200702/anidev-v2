/**
 * A language with no server left: another one plays instead.
 *
 * @module domains/player/__tests__/engines/episode/other-language
 */
import { createEpisodeEngine } from '@player/engines/episode'
import { episodeSessionStore } from '@player/engines/episode/session'
import type { PlaybackData } from '@player/engines/episode/types'
import { episodeItem } from '@player/__tests__/helpers/episode'
import { createFakeHls, FakeVideo } from '@player/__tests__/helpers/video'
import { createPlayerStore } from '@player/stores/use-player-store'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { data, dubEn, dubEs, second, settle, subEn } from './switch-burst-kit'

const session = () => episodeSessionStore.getState()
const onlySpanish: PlaybackData = {
  ...data,
  languages: data.languages.filter(({ language }) => language === 'es'),
}

const open = async (
  broken: string[],
  poll: (onData: (value: PlaybackData) => void) => Promise<void> | void = (
    onData
  ) => onData(data)
) => {
  const video = new FakeVideo()
  const hls = createFakeHls(undefined, ({ url }) => {
    if (broken.includes(String(url).replace('/s/', '')))
      video.dispatchEvent(new Event('error'))
    else video.ready()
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
    poll: async ({ onData }) => poll(onData),
    fetchSegments: async () => [],
  })
  await engine.load(episodeItem(), { signal: new AbortController().signal })
  await settle()
  return hls.instances.map(({ url }) => url)
}

beforeEach(() => {
  const stored = new Map([
    [
      'anidev:player:prefs',
      JSON.stringify({
        language: { preferred: 'es', fallback: 'en', audio: 'dub' },
      }),
    ],
  ])
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('when the wanted language has no server left', () => {
  it('plays the next best one and says so', async () => {
    await open([dubEs.id])
    expect(session().selectedKey).toBe('dub:en')
    expect(session().activeServerId).toBe(dubEn.id)
    expect(session().languages).toHaveLength(4)
    expect(session().notice).toMatch(/Español is not answering.*English/)
  })

  it('keeps going until one plays, never the same server twice', async () => {
    const urls = await open([dubEs.id, dubEn.id, subEn.id])
    expect(session().activeServerId).toBe(second.id)
    expect(urls).toEqual(['/s/dub-es', '/s/dub-en', '/s/sub-en', '/s/sub-en-2'])
  })

  it('waits for the languages still being looked for', async () => {
    await open([dubEs.id], async (onData) => {
      onData(onlySpanish)
      await new Promise((resolve) => setTimeout(resolve, 300))
      onData(data)
    })
    expect(session().selectedKey).toBe('dub:en')
  })

  it('fails when nothing plays at all', async () => {
    await expect(
      open([dubEs.id, dubEn.id, subEn.id, second.id])
    ).rejects.toThrow()
  })
})
