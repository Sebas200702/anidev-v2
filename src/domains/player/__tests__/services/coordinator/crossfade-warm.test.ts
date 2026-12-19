/**
 * The crossfader keeps a prepared engine from owning shared state until it
 * actually starts playing.
 *
 * @module domains/player/__tests__/services/coordinator/crossfade-warm
 */
import { createCrossfader } from '@player/services/coordinator/crossfade'
import type { MediaEngine, MediaItem } from '@player/types'
import { describe, expect, it, vi } from 'vitest'

const calls: string[] = []

const makeEngine = (play = async () => {}) =>
  ({
    kind: 'music',
    hold: vi.fn(() => calls.push('hold')),
    publish: vi.fn(() => calls.push('publish')),
    load: vi.fn(async () => void calls.push('load')),
    play: vi.fn(async () => {
      await play()
      calls.push('play')
    }),
    attach: vi.fn(),
    fadeTo: vi.fn(),
    destroy: vi.fn(),
    getSnapshot: () => ({ position: 10, duration: 200 }),
  }) as unknown as MediaEngine & {
    hold: ReturnType<typeof vi.fn>
    publish: ReturnType<typeof vi.fn>
  }

const setup = (engine: MediaEngine) => ({
  crossfader: createCrossfader({
    registry: { spawn: vi.fn(async () => engine) } as never,
    getSurface: () => null,
    getVolume: () => 1,
  }),
  upcoming: { uid: 'u2', kind: 'music' } as MediaItem,
  signal: new AbortController().signal,
})

describe('crossfader warm engine', () => {
  it('holds the engine before load and publishes it only when it plays', async () => {
    calls.length = 0
    const engine = makeEngine()
    const { crossfader, upcoming, signal } = setup(engine)
    await crossfader.prepare(upcoming, signal)
    expect(calls).toEqual(['hold', 'load'])
    await crossfader.start(engine, 'u2', makeEngine(), 4, true)
    expect(calls).toEqual(['hold', 'load', 'play', 'publish'])
  })

  it('never publishes an engine that failed to start', async () => {
    const engine = makeEngine(async () => {
      throw new Error('blocked')
    })
    const { crossfader } = setup(engine)
    expect(await crossfader.start(engine, 'u2', makeEngine(), 4, true)).toBe(
      undefined
    )
    expect(engine.publish).not.toHaveBeenCalled()
    expect(engine.destroy).toHaveBeenCalled()
  })

  it('works with engines that have no warm hooks', async () => {
    const engine = makeEngine()
    ;(engine as Partial<typeof engine>).hold = undefined
    ;(engine as Partial<typeof engine>).publish = undefined
    const { crossfader, upcoming, signal } = setup(engine)
    expect(await crossfader.prepare(upcoming, signal)).toBe(engine)
  })
})
