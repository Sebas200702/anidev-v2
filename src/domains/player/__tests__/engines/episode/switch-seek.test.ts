import { episodeControls } from '@player/engines/episode/session'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { second, settle, start, subEn } from './switch-burst-kit'

beforeEach(() => {
  const store = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('seek during a source switch', () => {
  it('the latest seek becomes the position of the switch', async () => {
    const { engine, video, instrument } = await start(true)
    episodeControls.selectServer(second.id)
    instrument()
    engine.seek(500)
    await settle()
    expect(video.currentTime).toBe(500)
    expect(video.paused).toBe(false)
  })

  it('a seek in the middle of the burst wins over the first position', async () => {
    const { engine, video, hls, instrument } = await start(true)
    episodeControls.selectServer(second.id)
    instrument()
    await new Promise((resolve) => setTimeout(resolve, 0))
    engine.seek(700)
    episodeControls.selectServer(subEn.id)
    instrument()
    await settle()
    expect(hls.instances.at(-1)?.url).toBe('/s/sub-en')
    expect(video.currentTime).toBe(700)
  })

  it('without a switch a seek only moves the element', async () => {
    const { engine, video, hls } = await start(true)
    const before = hls.instances.length
    engine.seek(900)
    expect(video.currentTime).toBe(900)
    expect(hls.instances).toHaveLength(before)
  })
})
