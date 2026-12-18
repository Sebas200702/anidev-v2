/**
 * Unit tests for the lazy engine registry.
 *
 * @module domains/player/__tests__/services/engine-registry
 */
import {
  createEngineRegistry,
  defaultEngineLoaders,
} from '@player/services/engine-registry'
import type { MediaEngine } from '@player/types'
import { describe, expect, it, vi } from 'vitest'

const fakeEngine = () =>
  ({ kind: 'music', destroy: vi.fn() }) as unknown as MediaEngine

describe('createEngineRegistry', () => {
  it('loads an engine once and reuses it', async () => {
    const loader = vi.fn(async () => fakeEngine())
    const registry = createEngineRegistry({ music: loader })
    const [first, second] = await Promise.all([
      registry.get('music'),
      registry.get('music'),
    ])
    expect(first).toBe(second)
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('rejects with a player error for a kind without engine', async () => {
    const registry = createEngineRegistry({})
    await expect(registry.get('manga')).rejects.toMatchObject({
      code: 'PLAYER_UNSUPPORTED_ENGINE',
    })
  })

  it('forgets a failed load so the next call retries', async () => {
    const loader = vi
      .fn()
      .mockRejectedValueOnce(new Error('chunk'))
      .mockResolvedValueOnce(fakeEngine())
    const registry = createEngineRegistry({ music: loader })
    await expect(registry.get('music')).rejects.toThrow('chunk')
    await expect(registry.get('music')).resolves.toBeDefined()
  })

  it('ships a lazy trailer engine next to the music one', async () => {
    expect(Object.keys(defaultEngineLoaders).sort()).toEqual([
      'episode',
      'manga',
      'music',
      'trailer',
    ])
    const registry = createEngineRegistry({
      trailer: defaultEngineLoaders.trailer,
    })
    vi.stubGlobal('window', { location: { origin: 'https://anidev.test' } })
    const engine = await registry.get('trailer')
    vi.unstubAllGlobals()
    expect(engine.kind).toBe('trailer')
    expect(engine.capabilities.quality).toBe(false)
  })

  it('keeps the trailer volume on the audio preferences', async () => {
    const { playerStore } = await import(
      '@player/stores/use-player-store/store'
    )
    vi.stubGlobal('window', { location: { origin: 'https://anidev.test' } })
    const engine = (await defaultEngineLoaders.trailer?.()) as unknown as {
      refreshVolume: () => void
    }
    vi.unstubAllGlobals()
    const refresh = vi.spyOn(engine, 'refreshVolume')
    playerStore.setState((state) => ({
      prefs: { ...state.prefs, volume: 0.2 },
    }))
    expect(refresh).not.toHaveBeenCalled()
    playerStore.setState((state) => ({
      prefs: { ...state.prefs, audio: { ...state.prefs.audio, preamp: 2 } },
    }))
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('destroys every loaded engine', async () => {
    const engine = fakeEngine()
    const registry = createEngineRegistry({ music: async () => engine })
    await registry.get('music')
    await registry.destroyAll()
    expect(engine.destroy).toHaveBeenCalled()
  })
})

describe('engine registry crossfade support', () => {
  it('spawns an uncached engine for the incoming track', async () => {
    const loader = vi.fn(async () => fakeEngine())
    const registry = createEngineRegistry({ music: loader })
    const cached = await registry.get('music')
    const spawned = await registry.spawn('music')
    expect(spawned).not.toBe(cached)
    expect(await registry.get('music')).toBe(cached)
  })

  it('adopts a spawned engine as the cached one', async () => {
    const registry = createEngineRegistry({ music: async () => fakeEngine() })
    const spawned = await registry.spawn('music')
    registry.adopt('music', spawned)
    expect(await registry.get('music')).toBe(spawned)
  })
})

describe('registry release', () => {
  it('destroys the cached engine and builds a new one on the next get', async () => {
    const built: MediaEngine[] = []
    const registry = createEngineRegistry({
      music: async () => {
        const engine = fakeEngine()
        built.push(engine)
        return engine
      },
    })
    const first = await registry.get('music')
    await registry.release('music')
    expect(first.destroy).toHaveBeenCalledTimes(1)
    const second = await registry.get('music')
    expect(second).not.toBe(first)
    expect(built).toHaveLength(2)
  })

  it('ignores a kind that was never loaded', async () => {
    await expect(
      createEngineRegistry({}).release('manga')
    ).resolves.toBeUndefined()
  })
})
