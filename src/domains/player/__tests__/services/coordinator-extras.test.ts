/**
 * Unit tests for the sleep timer commands of the coordinator.
 *
 * @module domains/player/__tests__/services/coordinator-extras
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import {
  musicExtrasStore,
  patchMusicExtras,
} from '@player/services/music-extras'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

let engines: FakeEngine[]
let stop: () => void
let controls: ReturnType<typeof createCoordinator>['extras']
const state = () => playerStore.getState()
const extras = () => musicExtrasStore.getState()
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  engines = []
  patchMusicExtras({ sleep: undefined, sleepStatus: undefined })
  playerStore.setState(createInitialState(), true)
  playerStore.setState((current) => ({
    prefs: { ...current.prefs, crossfadeSeconds: 0, volume: 0.8 },
  }))
})

afterEach(() => {
  stop?.()
  vi.useRealTimers()
})

const setup = async (uids = ['a', 'b']) => {
  const coordinator = createCoordinator({
    registry: createEngineRegistry({
      music: async () => {
        const engine = new FakeEngine()
        engines.push(engine)
        return engine as unknown as MediaEngine
      },
    }),
    getSurface: () => ({}) as HTMLElement,
  })
  controls = coordinator.extras
  stop = coordinator.start()
  for (const uid of uids) dispatch({ type: 'enqueue', item: makeItem(uid) })
  await tick(0)
  return engines[0]
}

describe('sleep timer', () => {
  it('warns, fades the volume and pauses at the deadline', async () => {
    const engine = await setup()
    controls.setSleep({ kind: 'time', minutes: 15 })
    expect(extras().sleepStatus?.phase).toBe('running')
    await tick(15 * 60_000 - 25_000)
    expect(extras().sleepStatus?.phase).toBe('warning')
    await tick(15_000)
    expect(extras().sleepStatus?.phase).toBe('fading')
    const fading = engine.setVolume.mock.lastCall?.[0] as number
    expect(fading).toBeGreaterThan(0)
    expect(fading).toBeLessThan(0.8 * 0.6)
    await tick(10_000)
    expect(state().playback.status).toBe('paused')
    expect(engine.pause).toHaveBeenCalled()
    expect(extras().sleep).toBeUndefined()
    expect(engine.setVolume).toHaveBeenLastCalledWith(0.8)
  })

  it('cancelling during the warning keeps playing at full volume', async () => {
    const engine = await setup()
    controls.setSleep({ kind: 'time', minutes: 15 })
    await tick(15 * 60_000 - 10_000)
    controls.cancelSleep()
    expect(extras().sleep).toBeUndefined()
    expect(engine.setVolume).toHaveBeenLastCalledWith(0.8)
    await tick(20_000)
    expect(state().playback.status).toBe('playing')
  })

  it('stops at the end of the track instead of advancing', async () => {
    const engine = await setup()
    controls.setSleep({ kind: 'track' })
    engine.emit({ type: 'ended' })
    expect(state().playback.status).toBe('ended')
    expect(state().queue.history).toEqual([])
    expect(extras().sleep).toBeUndefined()
  })

  it('end of queue advances until the last track', async () => {
    const engine = await setup()
    controls.setSleep({ kind: 'queue' })
    engine.emit({ type: 'ended' })
    expect(state().queue.history).toEqual(['a'])
    expect(extras().sleep).toEqual({ kind: 'queue' })
    await tick(0)
    engines[0].emit({ type: 'ended' })
    expect(state().playback.status).toBe('ended')
    expect(extras().sleep).toBeUndefined()
  })
})
