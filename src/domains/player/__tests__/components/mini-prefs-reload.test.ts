// @vitest-environment happy-dom
/**
 * A mini player turned off stays off after a reload.
 *
 * @module domains/player/__tests__/components/mini-prefs-reload
 */
import { dispatch } from '@player/commands'
import { applyDockMode } from '@player/components/MediaShell/apply-dock-mode'
import { EMPTY } from '@player/components/MediaShell/dock-scan'
import { PREFS_STORAGE_KEY } from '@player/constants'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { beforeEach, expect, it } from 'vitest'
import { installMemoryStorage } from '@settings/__tests__/support/memory-storage'
import { makeItem } from '@player/__tests__/helpers/queue'

beforeEach(() => {
  installMemoryStorage()
  localStorage.setItem(
    PREFS_STORAGE_KEY,
    JSON.stringify({ mini: { isEnabled: false, onLeave: 'stop' } })
  )
  playerStore.setState(createInitialState(), true)
})

it('does not show the mini player after leaving the watch page', () => {
  const item = { ...makeItem('a'), resourceId: 'music:a' }
  const element = document.createElement('div')
  element.dataset.item = serializeDockItem(item)
  const dock = {
    element,
    item,
    bar: null,
    queue: null,
    peek: null,
    artwork: null,
  }
  expect(playerStore.getState().prefs.mini.isEnabled).toBe(false)
  applyDockMode(dock, true)
  playerStore.setState((s) => ({
    playback: { ...s.playback, status: 'playing' },
  }))
  applyDockMode(EMPTY, true)
  expect(playerStore.getState().ui.layerMode).not.toBe('mini')
})

it('does not show a restored, paused queue as the mini player', () => {
  playerStore.setState((state) => ({
    ...createInitialState(),
    queue: { ...state.queue },
  }))
  dispatch({ type: 'playNow', item: makeItem('b') })
  playerStore.setState((s) => ({
    playback: { ...s.playback, status: 'paused' },
    ui: { ...s.ui, layerMode: 'hidden' },
  }))
  applyDockMode(EMPTY, true)
  expect(playerStore.getState().ui.layerMode).toBe('hidden')
})

it('still shows what was started on purpose', () => {
  dispatch({ type: 'playNow', item: makeItem('c') })
  applyDockMode(EMPTY, false)
  expect(playerStore.getState().ui.layerMode).toBe('mini')
})
