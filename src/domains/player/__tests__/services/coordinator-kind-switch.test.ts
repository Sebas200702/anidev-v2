/**
 * Switching the current item to another media kind releases the old engine.
 *
 * @module domains/player/__tests__/services/coordinator-kind-switch
 */
import { dispatch } from '@player/commands'
import { createCoordinator } from '@player/services/coordinator'
import { createEngineRegistry } from '@player/services/engine-registry'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaEngine, MediaItem } from '@player/types'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { FakeEngine } from '@player/__tests__/helpers/engine'
import { makeItem } from '@player/__tests__/helpers/queue'

class FakeEpisode extends FakeEngine {
  kind = 'episode' as unknown as 'music'
}

let episode: FakeEpisode
let music: FakeEngine
let stop: () => void
let builds: Record<string, number>
const flush = () => new Promise((resolve) => setTimeout(resolve, 0))
const state = () => playerStore.getState()
const episodeItem = (uid: string): MediaItem => ({
  uid,
  kind: 'episode',
  resourceId: `episode:${uid}`,
  title: uid,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 1, episodeId: uid, number: 1 },
})

beforeEach(() => {
  builds = { episode: 0, music: 0 }
  episode = new FakeEpisode()
  music = new FakeEngine()
  playerStore.setState(createInitialState(), true)
  const registry = createEngineRegistry({
    episode: async () => {
      builds.episode += 1
      return (builds.episode === 1
        ? episode
        : new FakeEpisode()) as unknown as MediaEngine
    },
    music: async () => {
      builds.music += 1
      return (builds.music === 1
        ? music
        : new FakeEngine()) as unknown as MediaEngine
    },
  })
  stop = createCoordinator({
    registry,
    getSurface: () => ({}) as HTMLElement,
  }).start()
})

afterEach(() => stop())

describe('coordinator kind switch', () => {
  it('pauses and destroys the old engine and resets playback for the new item', async () => {
    dispatch({ type: 'playNow', item: episodeItem('e1') })
    await flush()
    expect(state().playback.status).toBe('playing')
    playerStore.setState((s) => ({
      playback: {
        ...s.playback,
        positionAt: { position: 600, wallClock: Date.now() },
      },
    }))

    dispatch({ type: 'playNow', item: makeItem('m1') })
    // Synchronous: old item state is gone before the new engine resolves.
    expect(state().playback.uid).toBe('m1')
    expect(state().playback.status).toBe('loading')
    expect(episode.pause).toHaveBeenCalled()
    expect(episode.listeners.size).toBe(0)
    await flush()
    expect(episode.destroy).toHaveBeenCalledTimes(1)
    expect(music.loaded.map((item) => item.uid)).toEqual(['m1'])
    expect(music.startAts).toEqual([0])
    expect(state().playback.status).toBe('playing')
  })

  it('ignores late events of the released engine', async () => {
    dispatch({ type: 'playNow', item: episodeItem('e1') })
    await flush()
    dispatch({ type: 'playNow', item: makeItem('m1') })
    episode.emit({ type: 'ended' })
    await flush()
    expect(state().queue.playOrder).toHaveLength(1)
    expect(state().playback.uid).toBe('m1')
  })

  it('keeps the engine when the next item has the same kind', async () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    await flush()
    dispatch({ type: 'playNow', item: makeItem('b') })
    await flush()
    expect(music.destroy).not.toHaveBeenCalled()
    expect(builds.music).toBe(1)
    expect(music.loaded.map((item) => item.uid)).toEqual(['a', 'b'])
  })

  it('builds a fresh engine when switching back to the old kind', async () => {
    dispatch({ type: 'playNow', item: episodeItem('e1') })
    await flush()
    dispatch({ type: 'playNow', item: makeItem('m1') })
    await flush()
    dispatch({ type: 'playNow', item: episodeItem('e2') })
    await flush()
    expect(builds.episode).toBe(2)
    expect(episode.loaded.map((item) => item.uid)).toEqual(['e1'])
  })
})
