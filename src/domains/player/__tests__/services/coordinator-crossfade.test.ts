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
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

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

/** 5 s left of 100: the 6 s fade is fitted to the time the track has left. */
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
    expect(incoming.fadeTo).toHaveBeenCalledWith(1, 5000)
    expect(outgoing.fadeTo).toHaveBeenCalledWith(0, 5000)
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
    expect(incoming.fadeTo).toHaveBeenCalledWith(1, 5000)
    expect(outgoing.fadeTo).toHaveBeenCalledWith(0, 5000)
  })

  it('drops the warmed engine when the track changes first', async () => {
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 84 }
    outgoing.emit({ type: 'timeupdate' })
    await flush()
    dispatch({ type: 'enqueue', item: makeItem('c') })
    dispatch({ type: 'jumpTo', uid: 'c' })
    await flush()
    expect(engines[1].destroy).toHaveBeenCalled()
  })

  it('goes on with the track already loading when this one is skipped', async () => {
    const outgoing = await setup()
    outgoing.snapshot = { ...outgoing.snapshot, position: 84 }
    outgoing.emit({ type: 'timeupdate' })
    await flush()
    dispatch({ type: 'next', reason: 'user' })
    await flush()
    expect(engines).toHaveLength(2)
    const [, incoming] = engines
    expect(incoming.loaded.map((item) => item.uid)).toEqual(['b'])
    expect(outgoing.loaded.map((item) => item.uid)).toEqual(['a'])
    expect(outgoing.destroy).toHaveBeenCalled()
    expect(incoming.play).toHaveBeenCalledTimes(1)
    expect(incoming.fadeTo).toHaveBeenLastCalledWith(1, 0)
    expect(state().playback.status).toBe('playing')
  })

  it('crossfades again from a track that came in by crossfade', async () => {
    playerStore.setState((current) => ({
      prefs: { ...current.prefs, crossfadeSeconds: 0.05 },
    }))
    const atEnd = (engine: FakeEngine) => {
      engine.snapshot = { ...engine.snapshot, position: 99.96 }
      engine.emit({ type: 'timeupdate' })
    }
    start()
    for (const uid of ['a', 'b', 'c'])
      dispatch({ type: 'enqueue', item: makeItem(uid) })
    await flush()
    atEnd(engines[0])
    await flush()
    expect(state().queue.history).toEqual(['a'])
    // The first overlap is over before the adopted track nears its end.
    await new Promise((resolve) => setTimeout(resolve, 100))
    atEnd(engines[1])
    await flush()
    expect(engines).toHaveLength(3)
    expect(engines[2].loaded.map((item) => item.uid)).toEqual(['c'])
    expect(engines[2].play).toHaveBeenCalled()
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

  describe('during the overlap', () => {
    const setStatus = (status: 'paused' | 'playing') =>
      playerStore.setState((current) => ({
        playback: { ...current.playback, status },
      }))
    const overlap = async () => {
      const outgoing = await setup()
      nearEnd(outgoing)
      await flush()
      return { outgoing, incoming: engines[1] }
    }

    it('pauses cleanly: the fading outgoing engine is destroyed at once', async () => {
      const { outgoing, incoming } = await overlap()
      incoming.fadeTo.mockClear()
      setStatus('paused')
      expect(incoming.pause).toHaveBeenCalled()
      expect(outgoing.destroy).toHaveBeenCalled()
      expect(incoming.fadeTo).toHaveBeenCalledWith(1, 0)
    })

    it('resumes only the incoming engine after a pause', async () => {
      const { outgoing, incoming } = await overlap()
      setStatus('paused')
      setStatus('playing')
      expect(incoming.play).toHaveBeenCalledTimes(2)
      expect(outgoing.play).toHaveBeenCalledTimes(1)
      expect(outgoing.destroy).toHaveBeenCalledTimes(1)
    })

    it('does not touch volume when no fade is running', async () => {
      const outgoing = await setup()
      setStatus('paused')
      expect(outgoing.destroy).not.toHaveBeenCalled()
      expect(outgoing.fadeTo).not.toHaveBeenCalled()
    })

    it('drops the fading engine when the queue is cleared', async () => {
      const { outgoing } = await overlap()
      dispatch({ type: 'clear' })
      expect(outgoing.destroy).toHaveBeenCalled()
    })

    it('retires the earlier outgoing engine at once on a skip', async () => {
      const { outgoing, incoming } = await overlap()
      dispatch({ type: 'enqueue', item: makeItem('c') })
      dispatch({ type: 'next', reason: 'user' })
      await flush()
      expect(outgoing.destroy).toHaveBeenCalled()
      expect(incoming.destroy).not.toHaveBeenCalled()
      expect(incoming.fadeTo).toHaveBeenLastCalledWith(1, 0)
    })
  })

  it('never crossfades under repeat one', async () => {
    dispatch({ type: 'setRepeat', mode: 'one' })
    const outgoing = await setup()
    nearEnd(outgoing)
    await flush()
    expect(engines).toHaveLength(1)
  })
})
