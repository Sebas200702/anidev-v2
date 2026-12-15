// @vitest-environment happy-dom
/**
 * A player page that advances to the next item (next, crossfade) goes to that
 * item's player page: the layer stays docked, never the mini.
 *
 * @module domains/player/__tests__/components/queue-follow-track
 */
import { dispatch } from '@player/commands'
import { isQueueFollowing } from '@player/components/MediaShell/use-queue-follow'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { serializeDockItem } from '@player/utils/dock-item'
import { createMusicItem } from '@player/utils/music-item'
import { resolveDockMode } from '@player/utils/dock-mode'
import { beforeEach, describe, expect, it } from 'vitest'

const track = (id: number, title: string) =>
  createMusicItem({ audioUrl: `/media/music/${id}/audio`, title }) as MediaItem

const mountDock = (item: MediaItem) => {
  const element = document.createElement('div')
  element.dataset.playerDock = ''
  element.dataset.item = serializeDockItem(item)
  document.body.append(element)
}

beforeEach(() => {
  document.body.innerHTML = ''
  playerStore.setState(createInitialState(), true)
})

describe('track page advancing to the next track', () => {
  it('counts as following, so the layer stays docked', () => {
    const first = track(1, 'Big X')
    window.history.pushState({}, '', '/music/1/big-x')
    mountDock(first)
    dispatch({ type: 'playNow', item: first })
    dispatch({ type: 'enqueue', item: track(2, 'Cyborg 009') })
    dispatch({ type: 'next', reason: 'ended' })

    expect(isQueueFollowing()).toBe(true)
    const current = playerStore.getState().queue
    const next = current.items[current.playOrder[current.cursor] ?? '']
    expect(resolveDockMode(next, first, false, false, true).layerMode).toBe(
      'docked'
    )
  })

  it('does not follow from a page without a dock', () => {
    window.history.pushState({}, '', '/anime/1/cowboy-bebop')
    dispatch({ type: 'playNow', item: track(1, 'Big X') })
    dispatch({ type: 'enqueue', item: track(2, 'Cyborg 009') })
    dispatch({ type: 'next', reason: 'ended' })
    expect(isQueueFollowing()).toBe(false)
  })
})
