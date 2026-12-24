/**
 * Unit tests for the playback coordinator, driven by a fake engine.
 *
 * @module domains/player/__tests__/services/coordinator
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectDisplayStatus } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine } from '@player/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

let engine: FakeEngine
let stop: () => void
const logPlay = vi.fn()
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const state = () => playerStore.getState()

beforeEach(() => {
  engine = new FakeEngine()
  playerStore.setState(createInitialState(), true)
  logPlay.mockClear()
})

const start = () => {
  const coordinator = createCoordinator({
    registry: createEngineRegistry({
      music: async () => engine as unknown as MediaEngine,
    }),
    getSurface: () => ({}) as HTMLElement,
    logPlay,
  })
  stop = coordinator.start()
  return coordinator
}

afterEach(() => stop?.())

describe('coordinator activation', () => {
  it('loads the current item from the start and plays it', async () => {
    start()
    dispatch({ type: 'playNow', item: makeItem('a') })
    await flush()
    expect(engine.loaded.map((item) => item.uid)).toEqual(['a'])
    expect(engine.startAts).toEqual([0])
    expect(engine.play).toHaveBeenCalled()
    expect(state().playback.status).toBe('playing')
    expect(logPlay).toHaveBeenCalledTimes(1)
  })

  it('resumes a restored item paused at its saved position', async () => {
    dispatch({ type: 'enqueue', item: makeItem('a') })
    playerStore.setState((current) => ({
      playback: {
        ...current.playback,
        status: 'paused',
        positionAt: { position: 42, wallClock: Date.now() },
      },
    }))
    start()
    await flush()
    expect(engine.startAts).toEqual([42])
    expect(engine.play).not.toHaveBeenCalled()
  })

  it('restores a manga chapter at its page, not advanced by elapsed time', async () => {
    dispatch({
      type: 'enqueue',
      item: { ...makeItem('m'), kind: 'manga' } as never,
    })
    playerStore.setState((current) => ({
      playback: {
        ...current.playback,
        status: 'playing',
        positionAt: { position: 17, wallClock: Date.now() - 8952 },
      },
    }))
    const coordinator = createCoordinator({
      registry: createEngineRegistry({
        manga: async () => engine as unknown as MediaEngine,
      }),
      getSurface: () => ({}) as HTMLElement,
      logPlay,
    })
    stop = coordinator.start()
    await flush()
    expect(engine.startAts).toEqual([17])
  })

  it('only loads the newest item when two arrive together', async () => {
    start()
    dispatch({ type: 'playNow', item: makeItem('a') })
    dispatch({ type: 'playNow', item: makeItem('b') })
    await flush()
    expect(engine.loaded.map((item) => item.uid)).toEqual(['b'])
  })
})

describe('coordinator transitions', () => {
  it('hard-cuts to the next item when one ends', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    await flush()
    engine.emit({ type: 'ended' })
    await flush()
    expect(engine.loaded.map((item) => item.uid)).toEqual(['a', 'b'])
    expect(state().queue.history).toEqual(['a'])
  })

  it('marks the last item as ended without advancing', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    engine.emit({ type: 'ended' })
    expect(state().playback.status).toBe('ended')
  })

  it('stays on an item whose engine fails fatally while playing', async () => {
    start()
    dispatch({ type: 'setRepeat', mode: 'all' })
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    await flush()
    engine.emit({ type: 'error', message: 'x', fatal: true })
    await flush()
    expect(engine.loaded.map((item) => item.uid)).toEqual(['a'])
    expect(state().playback.uid).toBe('a')
    expect(state().playback.status).toBe('error')
  })

  it('does not skip a paused item that fails to load (page entry)', async () => {
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    playerStore.setState((current) => ({
      playback: { ...current.playback, status: 'paused' },
    }))
    engine.failNextLoad = true
    start()
    await flush()
    expect(engine.loaded.map((item) => item.uid)).not.toContain('b')
    expect(state().playback.uid).toBe('a')
    expect(state().playback.status).toBe('error')
  })

  it('marks an item unplayable when its engine cannot load', async () => {
    engine.failNextLoad = true
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.status).toBe('error')
  })
})

describe('coordinator loading and retry', () => {
  it('shows loading until the engine is ready, then plays', async () => {
    let finish = () => {}
    engine.load.mockImplementationOnce(
      () => new Promise<void>((resolve) => (finish = resolve))
    )
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.status).toBe('loading')
    finish()
    await flush()
    expect(state().playback.status).toBe('playing')
  })

  it('flags the load until the engine is ready', async () => {
    let finish = () => {}
    engine.load.mockImplementationOnce(
      () => new Promise<void>((resolve) => (finish = resolve))
    )
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.isLoading).toBe(true)
    expect(selectDisplayStatus(state())).toBe('loading')
    playerStore.setState((s) => ({
      playback: { ...s.playback, status: 'paused' },
    }))
    expect(selectDisplayStatus(state())).toBe('loading')
    finish()
    await flush()
    expect(state().playback.isLoading).toBe(false)
  })

  it('loads the current item again on retry after a failure', async () => {
    engine.failNextLoad = true
    const coordinator = start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.status).toBe('error')
    engine.failNextLoad = false
    coordinator.controls.retry()
    await flush()
    expect(engine.loaded).toHaveLength(2)
    expect(state().playback.status).toBe('playing')
  })

  it('play on an item that failed tries it again', async () => {
    engine.failNextLoad = true
    const coordinator = start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.status).toBe('error')
    engine.failNextLoad = false
    coordinator.controls.toggle()
    await flush()
    expect(state().playback.status).toBe('playing')
  })

  it('stays on the item when the retry fails too', async () => {
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    playerStore.setState((current) => ({
      playback: { ...current.playback, status: 'paused' },
    }))
    engine.failNextLoad = true
    const coordinator = start()
    await flush()
    coordinator.controls.retry()
    await flush()
    expect(state().playback.uid).toBe('a')
    expect(state().playback.status).toBe('error')
  })
})

describe('coordinator preload and controls', () => {
  it('preloads the next item once, when the end is near', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    await flush()
    engine.snapshot = { ...engine.snapshot, position: 10 }
    engine.emit({ type: 'timeupdate' })
    expect(engine.preload).not.toHaveBeenCalled()
    engine.snapshot = { ...engine.snapshot, position: 85 }
    engine.emit({ type: 'timeupdate' })
    engine.emit({ type: 'timeupdate' })
    await flush()
    expect(engine.preload).toHaveBeenCalledTimes(1)
    expect(state().playback.durationSeconds).toBe(100)
  })

  it('preloads again after a mode switch: the next file is another one', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    await flush()
    engine.snapshot = { ...engine.snapshot, position: 85 }
    engine.emit({ type: 'timeupdate' })
    engine.emit({ type: 'switching', isSwitching: true })
    engine.emit({ type: 'timeupdate' })
    await flush()
    expect(engine.preload).toHaveBeenCalledTimes(1)
    engine.emit({ type: 'switching', isSwitching: false })
    engine.emit({ type: 'timeupdate' })
    await flush()
    expect(engine.preload).toHaveBeenCalledTimes(2)
  })

  it('toggles pause and play through the engine', async () => {
    const coordinator = start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    coordinator.controls.toggle()
    expect(engine.pause).toHaveBeenCalled()
    expect(state().playback.status).toBe('paused')
    coordinator.controls.toggle()
    await flush()
    expect(state().playback.status).toBe('playing')
  })

  it('follows engine status changes made outside the player', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    engine.snapshot = { ...engine.snapshot, status: 'paused' }
    engine.emit({ type: 'statuschange' })
    expect(state().playback.status).toBe('paused')
  })

  it('shows loading while the engine swaps the source, keeping the playing intent', async () => {
    start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    expect(state().playback.status).toBe('playing')
    engine.emit({ type: 'switching', isSwitching: true })
    expect(state().playback.status).toBe('playing')
    expect(selectDisplayStatus(state())).toBe('loading')
    engine.emit({ type: 'switching', isSwitching: false })
    expect(selectDisplayStatus(state())).toBe('playing')
  })

  it('seeks and applies the volume preference', async () => {
    const coordinator = start()
    dispatch({ type: 'enqueue', item: makeItem('a') })
    await flush()
    coordinator.controls.seek(30)
    expect(engine.seek).toHaveBeenCalledWith(30)
    expect(state().playback.positionAt.position).toBe(30)
    playerStore.setState((current) => ({
      prefs: { ...current.prefs, volume: 0.3 },
    }))
    expect(engine.setVolume).toHaveBeenLastCalledWith(0.3)
  })
})

describe('coordinator close', () => {
  it('releases the engine, and a late play does not resume anything', async () => {
    const { controls } = start()
    dispatch({ type: 'playNow', item: makeItem('a') })
    await flush()
    engine.play.mockClear()
    dispatch({ type: 'clear' })
    await flush()
    expect(engine.pause).toHaveBeenCalled()
    expect(engine.destroy).toHaveBeenCalled()
    controls.play()
    await flush()
    expect(engine.play).not.toHaveBeenCalled()
    expect(state().playback.status).toBe('idle')
  })
})
