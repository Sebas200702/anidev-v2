// @vitest-environment happy-dom
/**
 * Unit tests for the dock wiring: layer mode and the dock's `data-state`.
 *
 * @module domains/player/__tests__/components/dock-mode-apply
 */
import { dispatch } from '@player/commands'
import { applyDockMode } from '@player/components/MediaShell/use-dock'
import {
  playbackControls,
  setActiveControls,
} from '@player/services/coordinator'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { EMPTY } from '@player/components/MediaShell/dock-scan'
import {
  NO_ROOM,
  type PlayerRoom,
  roomSessionStore,
} from '@player/services/room-state'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const dockFor = (uid: string) => {
  const item = { ...makeItem(uid), resourceId: `music:${uid}` }
  const element = document.createElement('div')
  element.dataset.item = serializeDockItem(item)
  return { element, item, bar: null, queue: null, peek: null, artwork: null }
}
const state = () => playerStore.getState()

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
})

describe('applyDockMode', () => {
  it('loads the dock item paused when nothing is current, then docks', () => {
    const dock = dockFor('a')
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.resourceId).toBe('music:a')
    expect(state().playback.status).toBe('paused')
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })

  it('replaces another current item with the page item, paused and docked', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    const dock = dockFor('a')
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.uid).toBe('a')
    expect(state().playback.uid).toBe('a')
    expect(state().playback.status).toBe('paused')
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })

  it('keeps playback untouched when the dock shows the current item', () => {
    const dock = dockFor('a')
    dispatch({ type: 'playNow', item: dock.item })
    playerStore.setState((s) => ({
      playback: {
        ...s.playback,
        status: 'playing',
        positionAt: { position: 37, wallClock: 1 },
      },
    }))
    const before = state().playback
    const revision = state().queue.revision
    applyDockMode(dock, true)
    expect(state().queue.revision).toBe(revision)
    expect(state().playback).toBe(before)
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })

  it('does not reload the dock item when loading is not allowed', () => {
    const dock = dockFor('a')
    applyDockMode(dock, false)
    expect(selectCurrentItem(state())).toBeUndefined()
    expect(dock.element.dataset.state).toBe('idle')
  })
})

describe('applyDockMode explicit play over the page dock', () => {
  it('keeps a song played from a card current, playing and in the mini', () => {
    const dock = dockFor('a')
    applyDockMode(dock, true)
    dispatch({ type: 'playNow', item: makeItem('b') })
    applyDockMode(dock, false)
    expect(selectCurrentItem(state())?.uid).toBe('b')
    expect(state().ui.layerMode).toBe('mini')
    expect(dock.element.dataset.state).toBe('idle')
  })

  it('lets the next page dock replace it on navigation', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    applyDockMode(dockFor('c'), true)
    expect(selectCurrentItem(state())?.uid).toBe('c')
    expect(state().ui.layerMode).toBe('docked')
  })
})

describe('applyDockMode trailer facade', () => {
  const trailerDock = () => {
    const item = {
      uid: 't',
      kind: 'trailer' as const,
      resourceId: 'trailer:1',
      title: 'Trailer',
      transition: { crossfadeSeconds: 0, autoAdvance: false },
      payload: { videoId: 'x' },
    } as unknown as ReturnType<typeof makeItem>
    const element = document.createElement('div')
    element.dataset.item = serializeDockItem(item)
    return { element, item, bar: null, queue: null, peek: null, artwork: null }
  }

  it('entering the page leaves the playing item and queue untouched', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    playerStore.setState((s) => ({
      playback: { ...s.playback, status: 'playing' },
    }))
    const revision = state().queue.revision
    const dock = trailerDock()
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.uid).toBe('b')
    expect(state().queue.revision).toBe(revision)
    expect(state().playback.status).toBe('playing')
    expect(state().ui.layerMode).toBe('mini')
    expect(dock.element.dataset.state).toBe('idle')
  })

  it('pressing play makes the trailer current and docks it', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    const dock = trailerDock()
    applyDockMode(dock, true)
    dispatch({ type: 'playNow', item: dock.item })
    applyDockMode(dock, false)
    expect(selectCurrentItem(state())?.uid).toBe('t')
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })

  it('never loads or shows the trailer with an empty queue, tab swaps included', () => {
    const dock = trailerDock()
    const revision = state().queue.revision
    applyDockMode(dock, true)
    applyDockMode(dock, false)
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())).toBeUndefined()
    expect(state().queue.order).toEqual([])
    expect(state().queue.revision).toBe(revision)
    expect(state().playback.status).toBe(createInitialState().playback.status)
    expect(state().ui.layerMode).toBe('hidden')
    expect(dock.element.dataset.state).toBe('idle')
  })

  it('pressing play with an empty queue makes the trailer current and docks it', () => {
    const dock = trailerDock()
    applyDockMode(dock, true)
    dispatch({ type: 'playNow', item: dock.item })
    applyDockMode(dock, false)
    expect(selectCurrentItem(state())?.uid).toBe('t')
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })
})

describe('applyDockMode floating', () => {
  it('moves the active dock item to the mini while the dock is out of view', () => {
    const dock = dockFor('a')
    applyDockMode(dock, true)
    applyDockMode(dock, false, true)
    expect(state().ui.layerMode).toBe('mini')
    expect(dock.element.dataset.state).toBe('active')
    applyDockMode(dock, false, false)
    expect(state().ui.layerMode).toBe('docked')
  })
})

describe('applyDockMode context purge', () => {
  const episode = (malId: number, number: number, origin?: 'auto') => ({
    uid: `ep:${malId}:${number}`,
    kind: 'episode' as const,
    resourceId: `episode:${malId}:${number}`,
    title: `Episode ${number}`,
    transition: { crossfadeSeconds: 0, autoAdvance: true },
    origin,
    payload: { malId, episodeId: '', number },
  })
  const dockOf = (item: ReturnType<typeof episode>) => {
    const element = document.createElement('div')
    element.dataset.item = serializeDockItem(item)
    return { element, item, bar: null, queue: null, peek: null, artwork: null }
  }

  it('drops the upcoming items of the previous anime when the page changes', () => {
    dispatch({ type: 'playNow', item: episode(1, 1) })
    dispatch({ type: 'enqueue', item: episode(1, 2, 'auto') })
    dispatch({ type: 'enqueue', item: episode(1, 3, 'auto') })
    applyDockMode(dockOf(episode(2, 2)), true)
    expect(state().queue.order).toEqual(['ep:2:2'])
    expect(selectCurrentItem(state())?.uid).toBe('ep:2:2')
  })

  it('keeps the upcoming items when another episode of the same anime loads', () => {
    dispatch({ type: 'playNow', item: episode(1, 1) })
    dispatch({ type: 'enqueue', item: episode(1, 2, 'auto') })
    dispatch({ type: 'enqueue', item: episode(1, 3, 'auto') })
    applyDockMode(dockOf(episode(1, 2)), true)
    expect(selectCurrentItem(state())?.uid).toBe('ep:1:2')
    expect(state().queue.order).toEqual(['ep:1:1', 'ep:1:2', 'ep:1:3'])
  })
})

describe('applyDockMode failed item', () => {
  const setup = () => {
    const retry = vi.fn()
    setActiveControls({ ...playbackControls, retry })
    const dock = dockFor('a')
    dispatch({ type: 'playNow', item: dock.item })
    playerStore.setState((s) => ({
      playback: { ...s.playback, status: 'error' },
    }))
    return { dock, retry }
  }

  it('asks the player to load a failed item again on page entry, paused', () => {
    const { dock, retry } = setup()
    applyDockMode(dock, true)
    expect(retry).toHaveBeenCalledTimes(1)
    expect(state().playback.status).toBe('paused')
    setActiveControls(undefined)
  })

  it('leaves a failed item alone when the page did not just appear', () => {
    const { dock, retry } = setup()
    applyDockMode(dock, false)
    expect(retry).not.toHaveBeenCalled()
    expect(state().playback.status).toBe('error')
    setActiveControls(undefined)
  })
})

describe('applyDockMode in a room', () => {
  const setAway = vi.fn()
  const take = vi.fn()
  const inRoom = () => {
    roomSessionStore.setState({
      room: { setAway, take } as unknown as PlayerRoom,
    })
  }
  beforeEach(() => {
    setAway.mockReset()
    take.mockReset()
  })
  afterEach(() => roomSessionStore.setState(NO_ROOM))

  it("never shows a second player over another item's page", () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    inRoom()
    const dock = dockFor('a')
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.uid).toBe('b')
    expect(state().ui.layerMode).toBe('hidden')
    expect(dock.element.dataset.state).toBe('idle')
    expect(setAway).toHaveBeenLastCalledWith(true)
  })

  it("offers the page's item to the room on arrival, never later", () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    inRoom()
    const dock = dockFor('a')
    applyDockMode(dock, false)
    expect(take).not.toHaveBeenCalled()
    applyDockMode(dock, true)
    expect(take).toHaveBeenCalledWith(dock.item, expect.any(Function))
  })

  it("docks once the room is on the page's item", () => {
    const dock = dockFor('a')
    dispatch({ type: 'playNow', item: dock.item })
    inRoom()
    applyDockMode(dock, false)
    expect(state().ui.layerMode).toBe('docked')
    expect(setAway).toHaveBeenLastCalledWith(false)
  })

  it('floats on pages without a player', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    inRoom()
    applyDockMode(EMPTY, true)
    expect(state().ui.layerMode).toBe('mini')
    expect(setAway).toHaveBeenLastCalledWith(false)
  })
})
