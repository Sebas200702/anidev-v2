/**
 * Resetting image settings and lyric style can be undone (T45, C27).
 *
 * @module domains/player/__tests__/services/reset-feedback
 */
import { DEFAULT_FILTER_SETTINGS } from '@player/filters/constants'
import {
  resetImageSettings,
  updateEnhanceSettings,
} from '@player/services/enhance/prefs'
import { lyricsPrefsStore, resetLyricsStyle } from '@player/services/lyrics'
import { playerStore } from '@player/stores/use-player-store/store'
import { describe, expect, it, vi } from 'vitest'
import { lastToast, pressAction } from '@player/__tests__/helpers/feedback'

vi.mock('@config/env')
vi.mock('@components/toaster', () => ({
  toast: vi.fn(() => 'id'),
  dismissToast: vi.fn(),
}))

describe('reset with Undo', () => {
  it('restores the image settings', async () => {
    updateEnhanceSettings((s) => ({ ...s, enabled: true }))
    const before = playerStore.getState().prefs.enhance
    resetImageSettings()
    expect(playerStore.getState().prefs.enhance).toEqual(
      DEFAULT_FILTER_SETTINGS
    )
    expect(lastToast().title).toBe('Back to default')
    await pressAction()
    expect(playerStore.getState().prefs.enhance).toEqual(before)
  })

  it('restores the lyric style', async () => {
    lyricsPrefsStore.getState().setStyle({ size: 1.4 })
    const before = lyricsPrefsStore.getState().style
    resetLyricsStyle()
    expect(lyricsPrefsStore.getState().style).not.toEqual(before)
    await pressAction()
    expect(lyricsPrefsStore.getState().style).toEqual(before)
  })
})
