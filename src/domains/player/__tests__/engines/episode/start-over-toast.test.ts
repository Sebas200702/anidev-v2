/**
 * "Start over" offers the way back (C26).
 *
 * @module domains/player/__tests__/engines/episode/start-over-toast
 */
import {
  resetEpisodeControlsEachTest,
  setup,
} from '@player/__tests__/helpers/episode-controls'
import { describe, expect, it, vi } from 'vitest'
import {
  lastToast,
  pressAction,
  toasts,
} from '@player/__tests__/helpers/feedback'

await vi.hoisted(
  () => import('@player/__tests__/helpers/episode-controls-mocks')
)
vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

resetEpisodeControlsEachTest()

describe('restartFromStart', () => {
  it('goes to the start and Undo returns to the earlier position', async () => {
    const { video, public: controls } = setup()
    video.currentTime = 754
    controls.restartFromStart()
    expect(video.currentTime).toBe(0)
    expect(lastToast()).toMatchObject({
      title: 'Started from the beginning',
      detail: 'You were at 12:34',
    })
    await pressAction()
    expect(video.currentTime).toBe(754)
  })

  it('says nothing when it was already at the start', () => {
    const { public: controls } = setup()
    controls.restartFromStart()
    expect(toasts()).toEqual([])
  })
})
