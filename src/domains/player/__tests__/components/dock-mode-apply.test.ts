// @vitest-environment happy-dom
/**
 * Unit tests for the dock wiring: layer mode and the dock's `data-state`.
 *
 * @module domains/player/__tests__/components/dock-mode-apply
 */
import { dispatch } from '@player/commands'
import { applyDockMode } from '@player/components/MediaShell/use-dock'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { beforeEach, describe, expect, it } from 'vitest'
import { makeItem } from '../helpers/queue'

const dockFor = (uid: string) => {
  const item = { ...makeItem(uid), resourceId: `music:${uid}` }
  const element = document.createElement('div')
  element.dataset.item = serializeDockItem(item)
  return { element, item, bar: null, queue: null }
}
const state = () => playerStore.getState()

beforeEach(() => {
  playerStore.setState(createInitialState(), true)
})

describe('applyDockMode', () => {
  it('loads the dock item paused when nothing is current, then docks', () => {
    const dock = dockFor('a')
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.resourceId).toBe('music:a')
    expect(state().playback.status).toBe('paused')
    expect(state().ui.layerMode).toBe('docked')
    expect(dock.element.dataset.state).toBe('active')
  })

  it('keeps another current item in the mini and offers play here', () => {
    dispatch({ type: 'playNow', item: makeItem('b') })
    const dock = dockFor('a')
    applyDockMode(dock, true)
    expect(selectCurrentItem(state())?.uid).toBe('b')
    expect(state().ui.layerMode).toBe('mini')
    expect(dock.element.dataset.state).toBe('other')
  })

  it('does not reload the dock item when loading is not allowed', () => {
    const dock = dockFor('a')
    applyDockMode(dock, false)
    expect(selectCurrentItem(state())).toBeUndefined()
    expect(dock.element.dataset.state).toBe('idle')
  })
})

describe('applyDockMode floating', () => {
  it('moves the active dock item to the mini while the dock is out of view', () => {
    const dock = dockFor('a')
    applyDockMode(dock, true)
    applyDockMode(dock, false, true)
    expect(state().ui.layerMode).toBe('mini')
    expect(dock.element.dataset.state).toBe('active')
    applyDockMode(dock, false, false)
    expect(state().ui.layerMode).toBe('docked')
  })
})
