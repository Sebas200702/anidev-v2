// @vitest-environment happy-dom
/**
 * Queue actions follow the picked item to its page.
 *
 * @module domains/player/__tests__/components/queue-follow
 */
import { dispatch } from '@player/commands'
import { useQueueActions } from '@player/components/QueueColumn/use-queue-actions'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { makeItem } from '@player/__tests__/helpers/queue'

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

let captured: ReturnType<typeof useQueueActions> | undefined
const Probe = () => {
  captured = useQueueActions()
  return null
}
const getActions = () => {
  renderToStaticMarkup(<Probe />)
  return (captured as ReturnType<typeof useQueueActions>).actions
}

beforeEach(() => {
  navigateTo.mockClear()
  playerStore.setState(createInitialState(), true)
  window.history.pushState({}, '', '/anime/7/episode/2')
})

describe('queue onSelect', () => {
  it('navigates to the episode page of the picked item', async () => {
    dispatch({ type: 'playNow', item: episode(2) })
    dispatch({ type: 'enqueue', item: episode(3) })
    getActions().onSelect('ep:7:3')
    await vi.waitFor(() =>
      expect(navigateTo).toHaveBeenCalledWith('/anime/7/episode/3')
    )
  })

  it('does not navigate for an item without a page', async () => {
    dispatch({ type: 'playNow', item: episode(2) })
    dispatch({ type: 'enqueue', item: trailerItem('song') })
    getActions().onSelect('song')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(navigateTo).not.toHaveBeenCalled()
  })

  it('does not navigate when already on that page', async () => {
    dispatch({ type: 'playNow', item: episode(2) })
    dispatch({ type: 'enqueue', item: episode(3) })
    window.history.pushState({}, '', '/anime/7/episode/3')
    getActions().onSelect('ep:7:3')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(navigateTo).not.toHaveBeenCalled()
  })
})
