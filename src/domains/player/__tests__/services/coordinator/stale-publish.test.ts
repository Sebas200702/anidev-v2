/**
 * A warm engine that finishes starting after the user skipped must not
 * publish its session and controls.
 *
 * @module domains/player/__tests__/services/coordinator/stale-publish
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { patchMusicExtras } from '@player/services/music-extras'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

let engines: FakeEngine[]
let stop: () => void
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  engines = []
  patchMusicExtras({ sleep: undefined, sleepStatus: undefined })
  playerStore.setState(createInitialState(), true)
  playerStore.setState((current) => ({
    prefs: { ...current.prefs, crossfadeSeconds: 0 },
  }))
})

afterEach(() => {
  stop?.()
  vi.useRealTimers()
})

describe('warm engine publish', () => {
  it('publishes only when the hand-over is still wanted', async () => {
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
    stop = coordinator.start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    await tick(0)
    const outgoing = engines[0]
    outgoing.snapshot = { ...outgoing.snapshot, position: 98 }
    outgoing.emit({ type: 'timeupdate' })
    await tick(0)
    const warm = engines[1] as FakeEngine & { publish: () => void }
    warm.publish = vi.fn()
    let release = () => {}
    warm.play.mockImplementationOnce(
      () => new Promise<void>((resolve) => (release = resolve))
    )
    await tick(2000)
    expect(warm.play).toHaveBeenCalled()
    dispatch({ type: 'next', reason: 'user' })
    await tick(0)
    release()
    await tick(0)
    expect(warm.publish).not.toHaveBeenCalled()
    expect(warm.destroy).toHaveBeenCalled()
  })
})
