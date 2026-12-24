// @vitest-environment happy-dom
/**
 * A plain "next" requests the next page exactly once.
 *
 * @module domains/player/__tests__/components/next-single-navigation
 */
import { dispatch } from '@player/commands'
import {
  playNextEpisode,
  playPreviousEpisode,
} from '@player/components/EpisodeDockBar/next-episode'
import { startQueueFollow } from '@player/components/MediaShell/use-queue-follow'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const navigateTo = vi.hoisted(() => vi.fn(async () => undefined))
vi.mock('@player/components/MediaShell/browser', () => ({ navigateTo }))

const episode = (number: number) => ({
  uid: `ep:7:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:7:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 7, episodeId: '', number },
})
const links = { nextHref: '/anime/7/episode/3', nextNumber: 3 }
const flush = () => new Promise((resolve) => setTimeout(resolve, 20))
let stop = () => {}

beforeEach(() => {
  navigateTo.mockClear()
  document.body.innerHTML = ''
  playerStore.setState(createInitialState(), true)
  window.history.pushState({}, '', '/anime/7/episode/2')
  dispatch({ type: 'playNow', item: episode(2) })
  dispatch({ type: 'enqueue', item: episode(3) })
})
afterEach(() => stop())

describe('playNextEpisode', () => {
  it('navigates once when the queue follow rule is active', async () => {
    const dock = document.createElement('div')
    dock.dataset.playerDock = ''
    dock.dataset.item = serializeDockItem(episode(2))
    document.body.append(dock)
    stop = startQueueFollow()
    playNextEpisode(links)
    await flush()
    expect(navigateTo).toHaveBeenCalledTimes(1)
    expect(navigateTo).toHaveBeenCalledWith('/anime/7/episode/3')
  })

  it('navigates once when no follow rule is active', async () => {
    playNextEpisode(links)
    await flush()
    expect(navigateTo).toHaveBeenCalledTimes(1)
  })

  it('navigates once when nothing waits in the queue', async () => {
    playerStore.setState(createInitialState(), true)
    dispatch({ type: 'playNow', item: episode(2) })
    stop = startQueueFollow()
    playNextEpisode(links)
    await flush()
    expect(navigateTo).toHaveBeenCalledTimes(1)
  })
})

describe('episode bars and the queue', () => {
  const song = {
    uid: 'song',
    kind: 'music' as const,
    resourceId: 'music:4',
    title: 'Song',
    transition: { crossfadeSeconds: 0, autoAdvance: true },
    payload: { musicId: 4, mode: 'audio' as const },
  }
  const currentUid = () => {
    const { queue } = playerStore.getState()
    return queue.playOrder[queue.cursor]
  }

  it('plays what waits in the queue, not the episode of the page', () => {
    dispatch({ type: 'playNext', item: song })
    playNextEpisode(links)
    expect(currentUid()).toBe('song')
    expect(navigateTo).not.toHaveBeenCalledWith(links.nextHref)
  })

  it('goes back to the last item played, else to the episode before', () => {
    const before = { previousHref: '/anime/7/episode/1' }
    playPreviousEpisode(before)
    expect(navigateTo).toHaveBeenCalledWith(before.previousHref)
    dispatch({ type: 'next', reason: 'user' })
    navigateTo.mockClear()
    playPreviousEpisode(before)
    expect(currentUid()).toBe('ep:7:2')
    expect(navigateTo).not.toHaveBeenCalled()
  })
})
