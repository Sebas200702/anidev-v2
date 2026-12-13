/**
 * Unit tests for the music to music crossfade of the coordinator.
 *
 * @module domains/player/__tests__/services/coordinator-crossfade
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FakeEngine } from '../helpers/engine'
import { makeItem } from '../helpers/queue'

let engines: FakeEngine[]
let stop: () => void
let failIncoming = false
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const state = () => playerStore.getState()

beforeEach(() => {
  engines = []
  failIncoming = false
  playerStore.setState(createInitialState(), true)
  playerStore.setState((current) => ({
    prefs: { ...current.prefs, crossfadeSeconds: 6 },
  }))
})

afterEach(() => stop?.())

const start = () => {
  stop = createCoordinator({
    registry: createEngineRegistry({
      music: async () => {
        const engine = new FakeEngine()
        engine.failNextLoad = failIncoming && engines.length > 0
        engines.push(engine)
        return engine as unknown as MediaEngine
      },
    }),
    getSurface: () => ({}) as HTMLElement,
  }).start()
}

const setup = async () => {
  start()
  dispatch({ type: 'enqueue', item: makeItem('a') })
  dispatch({ type: 'enqueue', item: makeItem('b') })
  await flush()
  return engines[0]
}

const nearEnd = (engine: FakeEngine) => {
  engine.snapshot = { ...engine.snapshot, position: 95 }
  engine.emit({ type: 'timeupdate' })
}

describe('coordinator crossfade', () => {
  it('fades the incoming engine in while the outgoing one fades out', async () => {
    const outgoing = await setup()
    nearEnd(outgoing)
    await flush()
    expect(engines).toHaveLength(2)
    const incoming = engines[1]
    expect(incoming.loaded.map((item) => item.uid)).toEqual(['b'])
    expect(incoming.startAts).toEqual([0])
    expect(incoming.play).toHaveBeenCalled()
    expect(incoming.fadeTo).toHaveBeenCalledWith(1, 6000)
    expect(outgoing.fadeTo).toHaveBeenCalledWith(0, 6000)
    expect(state().queue.history).toEqual(['a'])
    expect(state().playback.status).toBe('playing')
  })

  it('warms the incoming engine ahead so the fade starts on time', async () => {
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 84 }
    outgoing.emit({ type: 'timeupdate' })
    await flush()
    expect(engines).toHaveLength(2)
    const incoming = engines[1]
    expect(incoming.loaded.map((item) => item.uid)).toEqual(['b'])
    expect(incoming.play).not.toHaveBeenCalled()
    expect(outgoing.fadeTo).not.toHaveBeenCalled()
    nearEnd(outgoing)
    await flush()
    expect(engines).toHaveLength(2)
    expect(incoming.play).toHaveBeenCalled()
    expect(incoming.fadeTo).toHaveBeenCalledWith(1, 6000)
    expect(outgoing.fadeTo).toHaveBeenCalledWith(0, 6000)
  })

  it('drops the warmed engine when the track changes first', async () => {
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 84 }
    outgoing.emit({ type: 'timeupdate' })
    await flush()
    dispatch({ type: 'jumpTo', uid: 'b' })
    await flush()
    expect(engines[1].destroy).toHaveBeenCalled()
  })

  it('starts the overlap only once per track', async () => {
    const outgoing = await setup()
    nearEnd(outgoing)
    nearEnd(outgoing)
    await flush()
    expect(engines).toHaveLength(2)
  })

  it('does not load the item again when the queue reaches it', async () => {
    const outgoing = await setup()
    nearEnd(outgoing)
    await flush()
    expect(engines[1].load).toHaveBeenCalledTimes(1)
    expect(outgoing.load).toHaveBeenCalledTimes(1)
  })

  it('keeps following the new engine and retires the old one', async () => {
    playerStore.setState((current) => ({
      prefs: { ...current.prefs, crossfadeSeconds: 0.05 },
    }))
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 99.96 }
    outgoing.emit({ type: 'timeupdate' })
    await flush()
    const incoming = engines[1]
    incoming.snapshot = { ...incoming.snapshot, position: 40, duration: 80 }
    incoming.emit({ type: 'timeupdate' })
    expect(state().playback.positionAt.position).toBe(40)
    outgoing.emit({ type: 'ended' })
    expect(state().queue.history).toEqual(['a'])
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(outgoing.destroy).toHaveBeenCalled()
  })

  it('does not overlap the tracks when the crossfade is off (gapless prepares only)', async () => {
    playerStore.setState((current) => ({
      prefs: { ...current.prefs, crossfadeSeconds: 0 },
    }))
    const outgoing = await setup()
    nearEnd(outgoing)
    await flush()
    expect(engines[1]?.play).not.toHaveBeenCalled()
    expect(outgoing.fadeTo).not.toHaveBeenCalled()
  })

  it('falls back to the hard cut when the incoming track fails to load', async () => {
    failIncoming = true
    const outgoing = await setup()
    nearEnd(outgoing)
    await flush()
    expect(state().queue.history).toEqual([])
    outgoing.emit({ type: 'ended' })
    await flush()
    expect(outgoing.loaded.map((item) => item.uid)).toEqual(['a', 'b'])
  })
})
