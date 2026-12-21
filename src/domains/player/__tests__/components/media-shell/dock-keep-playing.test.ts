// @vitest-environment happy-dom
/**
 * A page-driven jump keeps the play state the viewer had.
 *
 * @module domains/player/__tests__/components/media-shell/dock-keep-playing
 */
import { dispatch } from '@player/commands'
import { applyDockMode } from '@player/components/MediaShell/use-dock'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { beforeEach, describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const episode = (malId: number, number: number) => ({
  uid: `ep:${malId}:${number}`,
  kind: 'episode' as const,
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId, episodeId: '', number },
})
const dockOf = (item: ReturnType<typeof episode>) => {
  const element = document.createElement('div')
  element.dataset.item = serializeDockItem(item)
  return { element, item, bar: null, queue: null, peek: null, artwork: null }
}
const status = () => playerStore.getState().playback.status
const setStatus = (value: 'playing' | 'paused') =>
  playerStore.setState((s) => ({ playback: { ...s.playback, status: value } }))

beforeEach(() => playerStore.setState(createInitialState(), true))

describe('page-driven jump to another episode', () => {
  it('keeps playing when the viewer was playing', () => {
    dispatch({ type: 'playNow', item: episode(1, 21) })
    setStatus('playing')
    applyDockMode(dockOf(episode(1, 20)), true)
    expect(playerStore.getState().playback.uid).toBe('ep:1:20')
    expect(['playing', 'loading']).toContain(status())
  })

  it('stays paused when the viewer was paused', () => {
    dispatch({ type: 'playNow', item: episode(1, 21) })
    setStatus('paused')
    applyDockMode(dockOf(episode(1, 20)), true)
    expect(status()).toBe('paused')
  })

  it('opens paused on a first visit with nothing playing', () => {
    applyDockMode(dockOf(episode(1, 20)), true)
    expect(status()).toBe('paused')
  })

  it('does not autoplay an episode over a playing song', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    setStatus('playing')
    applyDockMode(dockOf(episode(1, 20)), true)
    expect(status()).toBe('paused')
  })
})
