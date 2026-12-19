// @vitest-environment happy-dom
/**
 * The mini player follows the settings page while it is on screen.
 *
 * @module domains/player/__tests__/components/mini-prefs-live
 */
import { dispatch } from '@player/commands'
import { applyDockMode } from '@player/components/MediaShell/apply-dock-mode'
import { startMiniPrefsWatch } from '@player/components/MediaShell/mini-prefs-watch'
import { EMPTY } from '@player/components/MediaShell/dock-scan'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { startPlayerPersistence } from '@player/stores/use-player-store/persist'
import { playerStore } from '@player/stores/use-player-store/store'
import { writeSetting } from '@settings/utils/settings-store'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'
import { makeItem } from '@player/__tests__/helpers/queue'

const state = () => playerStore.getState()
let stops: Array<() => void> = []

beforeEach(() => {
  installMemoryStorage()
  playerStore.setState(createInitialState(), true)
  stops = [
    startPlayerPersistence(),
    startMiniPrefsWatch((isRetuned) =>
      applyDockMode(EMPTY, false, false, isRetuned)
    ),
  ]
})
afterEach(() => {
  for (const stop of stops) stop()
})

const showMini = () => {
  dispatch({ type: 'playNow', item: makeItem('a') })
  applyDockMode(EMPTY, false)
  expect(state().ui.layerMode).toBe('mini')
}

describe('mini player preferences while it is open', () => {
  it('closes the mini player when it is turned off in the settings', () => {
    showMini()
    writeSetting('player.mini.isEnabled', false)
    expect(state().prefs.mini.isEnabled).toBe(false)
    expect(state().ui.layerMode).toBe('hidden')
  })

  it('leaves it open when the change keeps it allowed', () => {
    showMini()
    writeSetting('player.mini.onLeave', 'sound')
    expect(state().ui.layerMode).toBe('mini')
  })
})
