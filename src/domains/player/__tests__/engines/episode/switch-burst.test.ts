import {
  episodeControls,
  episodeSessionStore,
} from '@player/engines/episode/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { settle, start } from './switch-burst-kit'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('burst of audio-language picks', () => {
  const pick = (keys: string[]) => {
    for (const key of keys) episodeControls.selectLanguage(key)
  }

  it('plays the last choice, even one the playing source already serves', async () => {
    const { video, hls, instrument } = await start(true)
    pick(['dub:en', 'dub:es', 'sub:en'])
    instrument()
    await settle()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:en')
    expect(hls.instances.at(-1)?.url).toBe('/s/sub-en')
    expect(video.paused).toBe(false)
    expect(video.currentTime).toBe(42)
  })

  it('keeps the play state after six picks in one tick', async () => {
    const { video, hls, instrument } = await start(true)
    pick(['dub:en', 'dub:es', 'sub:ja', 'dub:en', 'dub:es', 'sub:ja'])
    instrument()
    await settle()
    expect(episodeSessionStore.getState().selectedKey).toBe('sub:ja')
    expect(hls.instances.at(-1)?.url).toMatch(/\/s\/sub-en/)
    expect(video.paused).toBe(false)
    expect(video.currentTime).toBe(42)
  })

  it('a single pick keeps the position', async () => {
    const { video, hls, instrument } = await start(true)
    pick(['dub:es'])
    instrument()
    await settle()
    expect(hls.instances.at(-1)?.url).toBe('/s/dub-es')
    expect(video.currentTime).toBe(42)
    expect(video.paused).toBe(false)
  })
})
