/**
 * Speed, captions and engine details travelling through the coordinator.
 *
 * @module domains/player/__tests__/services/coordinator-details
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

let engine: FakeEngine
let stop: () => void
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

beforeEach(() => {
  engine = new FakeEngine()
  playerStore.setState(createInitialState(), true)
})
afterEach(() => stop?.())

const start = async () => {
  const coordinator = createCoordinator({
    registry: createEngineRegistry({
      music: async () => engine as unknown as MediaEngine,
    }),
    getSurface: () => ({}) as HTMLElement,
  })
  stop = coordinator.start()
  dispatch({ type: 'playNow', item: makeItem('a') })
  await flush()
  return coordinator
}

describe('coordinator details', () => {
  it('mirrors speeds, quality and captions on infochange', async () => {
    await start()
    engine.snapshot = {
      ...engine.snapshot,
      rates: [1, 2],
      qualityHeight: 720,
      captions: { tracks: [], active: undefined },
    }
    engine.emit({ type: 'infochange' })
    expect(playerStore.getState().playback.details).toEqual({
      rates: [1, 2],
      qualityHeight: 720,
      captions: { tracks: [], active: undefined },
    })
  })

  it('sets the speed on the engine and in the store', async () => {
    const { controls } = await start()
    controls.setRate(1.5)
    expect(engine.setRate).toHaveBeenCalledWith(1.5)
    expect(playerStore.getState().playback.rate).toBe(1.5)
  })

  it('forwards the captions choice to the engine', async () => {
    const { controls } = await start()
    controls.setCaptions('es')
    controls.setCaptions(null)
    expect(engine.setCaptions.mock.calls).toEqual([['es'], [null]])
  })

  it('forgets the details of the previous item', async () => {
    await start()
    engine.snapshot = { ...engine.snapshot, rates: [1, 2] }
    engine.emit({ type: 'infochange' })
    dispatch({ type: 'playNow', item: makeItem('b') })
    await flush()
    expect(playerStore.getState().playback.details).toBeUndefined()
  })
})
