// @vitest-environment happy-dom
/**
 * A store-level advance (media keys) follows the dock page's anime.
 *
 * @module domains/player/__tests__/components/use-queue-follow
 */
import { dispatch } from '@player/commands'
import { startQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { makeItem } from '../helpers/queue'

/** A trailer: the one kind with no page of its own. */
const trailerItem = (uid: string) =>
  ({
    uid,
    kind: 'trailer' as const,
    resourceId: `trailer:${uid}`,
    title: 'Trailer',
    transition: { crossfadeSeconds: 0, autoAdvance: false },
    payload: { videoId: 'x' },
  }) as unknown as ReturnType<typeof makeItem>

const episode = (malId: number, number: number) => ({
  uid: `ep:${malId}:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId, episodeId: '', number },
})

const navigate = vi.fn()
let stop = () => {}

const mountDock = (malId: number, number: number) => {
  const element = document.createElement('div')
  element.dataset.playerDock = ''
  element.dataset.item = serializeDockItem(episode(malId, number))
  document.body.append(element)
}

beforeEach(() => {
  navigate.mockClear()
  document.body.innerHTML = ''
  playerStore.setState(createInitialState(), true)
  window.history.pushState({}, '', '/anime/7/episode/2')
  dispatch({ type: 'playNow', item: episode(7, 2) })
  dispatch({ type: 'enqueue', item: episode(7, 3) })
  dispatch({ type: 'enqueue', item: trailerItem('trailer') })
  stop = startQueueFollow(navigate)
})
afterEach(() => stop())

describe('startQueueFollow', () => {
  it('opens the new episode page when next lands on one of the same anime', () => {
    mountDock(7, 2)
    dispatch({ type: 'next', reason: 'user' })
    expect(navigate).toHaveBeenCalledWith('/anime/7/episode/3')
  })

  it('stays put when the new item has no page', () => {
    mountDock(7, 2)
    dispatch({ type: 'next', reason: 'user' })
    navigate.mockClear()
    dispatch({ type: 'next', reason: 'user' })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('stays put without a dock on the page', () => {
    dispatch({ type: 'next', reason: 'user' })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('follows across works: a player page never detours through the mini', () => {
    mountDock(9, 1)
    dispatch({ type: 'next', reason: 'user' })
    expect(navigate).toHaveBeenCalledWith('/anime/7/episode/3')
  })
})
