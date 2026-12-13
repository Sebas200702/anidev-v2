// @vitest-environment happy-dom
/**
 * Unit tests for how the mini-player opens the queue.
 *
 * @module domains/player/__tests__/components/queue-drawer
 */
import { openQueue } from '@player/components/QueueDrawer'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it } from 'vitest'

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
  document.body.innerHTML = ''
})

describe('openQueue', () => {
  it('toggles the drawer on a page without a queue column', () => {
    openQueue()
    expect(playerStore.getState().ui.isQueueOpen).toBe(true)
    openQueue()
    expect(playerStore.getState().ui.isQueueOpen).toBe(false)
  })

  it('focuses the page column instead of opening the drawer', () => {
    document.body.innerHTML = '<aside data-player-queue tabindex="-1"></aside>'
    openQueue()
    expect(document.activeElement).toBe(
      document.querySelector('[data-player-queue]')
    )
    expect(playerStore.getState().ui.isQueueOpen).toBe(false)
  })
})
