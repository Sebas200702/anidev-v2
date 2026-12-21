/**
 * Rapid "Next" clicks each advance one track, bounded by the queue end.
 *
 * @module domains/player/__tests__/services/coordinator/rapid-next
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { patchMusicExtras } from '@player/services/music-extras'
import { getCurrentUid } from '@player/services/queue'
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
})

afterEach(() => {
  stop?.()
  vi.useRealTimers()
})

const boot = (count: number) => {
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
  for (const id of ['a', 'b', 'c', 'd'].slice(0, count))
    dispatch({ type: 'enqueue', item: makeItem(id) })
}

const currentTitle = () => {
  const { queue } = playerStore.getState()
  const uid = getCurrentUid(queue)
  return uid ? queue.items[uid]?.title : undefined
}

describe('rapid next', () => {
  it('advances once per click and stops at the queue end', async () => {
    boot(4)
    await tick(0)
    for (let i = 0; i < 5; i += 1) dispatch({ type: 'next', reason: 'user' })
    await tick(0)
    expect(getCurrentUid(playerStore.getState().queue)).toBe(
      playerStore.getState().queue.playOrder[3]
    )
    expect(playerStore.getState().playback.uid).toBe(
      playerStore.getState().queue.playOrder[3]
    )
    expect(currentTitle()).toBeDefined()
  })

  it('a single click advances exactly one track', async () => {
    boot(4)
    await tick(0)
    dispatch({ type: 'next', reason: 'user' })
    await tick(0)
    const { queue } = playerStore.getState()
    expect(queue.cursor).toBe(1)
  })
})
