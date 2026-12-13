/**
 * Unit tests for the gapless hand-over (crossfade 0).
 *
 * @module domains/player/__tests__/services/coordinator-gapless
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { patchMusicExtras } from '@player/services/music-extras'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeEngine } from '../helpers/engine'
import { makeItem } from '../helpers/queue'

let engines: FakeEngine[]
let stop: () => void
let failPrepare = false
let controls: ReturnType<typeof createCoordinator>['extras']
const state = () => playerStore.getState()
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms)

beforeEach(() => {
  vi.useFakeTimers()
  engines = []
  failPrepare = false
  patchMusicExtras({ sleep: undefined, sleepStatus: undefined, loop: {} })
  playerStore.setState(createInitialState(), true)
  playerStore.setState((current) => ({
    prefs: { ...current.prefs, crossfadeSeconds: 0 },
  }))
})

afterEach(() => {
  stop?.()
  vi.useRealTimers()
})

const setup = async () => {
  const coordinator = createCoordinator({
    registry: createEngineRegistry({
      music: async () => {
        const engine = new FakeEngine()
        engine.failNextLoad = failPrepare && engines.length > 0
        engines.push(engine)
        return engine as unknown as MediaEngine
      },
    }),
    getSurface: () => ({}) as HTMLElement,
  })
  controls = coordinator.extras
  stop = coordinator.start()
  dispatch({ type: 'enqueue', item: makeItem('a') })
  dispatch({ type: 'enqueue', item: makeItem('b') })
  await tick(0)
  return engines[0]
}

const at = (engine: FakeEngine, position: number) => {
  engine.snapshot = { ...engine.snapshot, position }
  engine.emit({ type: 'timeupdate' })
}

describe('gapless hand-over', () => {
  it('prepares the next track silently in the last 10 s', async () => {
    const outgoing = await setup()
    at(outgoing, 85)
    await tick(0)
    expect(engines).toHaveLength(1)
    at(outgoing, 91)
    await tick(0)
    expect(engines).toHaveLength(2)
    expect(engines[1].loaded.map((item) => item.uid)).toEqual(['b'])
    expect(engines[1].setVolume).toHaveBeenCalledWith(0)
    expect(engines[1].play).not.toHaveBeenCalled()
  })

  it('starts the prepared engine just before the end and advances the queue', async () => {
    const outgoing = await setup()
    at(outgoing, 98)
    await tick(1800)
    expect(engines[1].play).not.toHaveBeenCalled()
    await tick(200)
    expect(engines[1].play).toHaveBeenCalledTimes(1)
    expect(state().queue.history).toEqual(['a'])
    expect(state().playback.status).toBe('playing')
    expect(outgoing.fadeTo).not.toHaveBeenCalled()
    expect(engines[1].load).toHaveBeenCalledTimes(1)
  })

  it('re-aims the start when the playhead moves', async () => {
    const outgoing = await setup()
    at(outgoing, 91)
    await tick(0)
    at(outgoing, 99)
    await tick(1000)
    expect(engines[1].play).toHaveBeenCalledTimes(1)
  })

  it('falls back to the regular end when the next track fails to prepare', async () => {
    failPrepare = true
    const outgoing = await setup()
    at(outgoing, 99)
    await tick(1000)
    expect(state().queue.history).toEqual([])
    outgoing.emit({ type: 'ended' })
    await tick(0)
    expect(state().queue.history).toEqual(['a'])
    expect(outgoing.loaded.map((item) => item.uid)).toEqual(['a', 'b'])
  })

  it('does not overlap while an A-B loop runs', async () => {
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 90 }
    controls.setLoopPoint('a')
    outgoing.snapshot = { ...outgoing.snapshot, position: 95 }
    controls.setLoopPoint('b')
    at(outgoing, 91)
    await tick(0)
    expect(engines).toHaveLength(1)
  })

  it('does not overlap when the sleep timer stops at the end of the track', async () => {
    const outgoing = await setup()
    controls.setSleep({ kind: 'track' })
    at(outgoing, 95)
    await tick(0)
    expect(engines).toHaveLength(1)
  })

  it('discards the prepared engine when the queue goes elsewhere', async () => {
    const outgoing = await setup()
    at(outgoing, 91)
    await tick(0)
    dispatch({ type: 'next', reason: 'user' })
    await tick(0)
    expect(engines[1].destroy).toHaveBeenCalled()
  })
})
