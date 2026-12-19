// @vitest-environment happy-dom
/**
 * Tab swaps of the anime page: the dock's item is reloaded only when it
 * changed, otherwise what the user played on purpose stays.
 *
 * @module domains/player/__tests__/components/use-dock-tab-swap
 */
import { dispatch } from '@player/commands'
import { useDock } from '@player/components/MediaShell/use-dock'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import { playerStore } from '@player/stores/use-player-store/store'
import { serializeDockItem } from '@player/utils/dock-item'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

// Vite cannot resolve the virtual `astro:transitions/client` that
// `navigateTo` imports lazily, and importing the real module (even through
// `importOriginal`) still transforms it, so the whole module is stubbed.
vi.mock('@player/components/MediaShell/browser', () => ({
  navigateTo: vi.fn(async () => undefined),
  getMediaLayer: vi.fn(() => null),
  isLayerFullscreen: vi.fn(() => false),
  toggleFullscreen: vi.fn(),
}))

;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

const dockItem = (uid: string) => ({
  ...makeItem(uid),
  resourceId: `music:${uid}`,
})

const setDock = (uid?: string) => {
  document.body.querySelector('[data-player-dock]')?.remove()
  if (!uid) return
  const element = document.createElement('div')
  element.dataset.playerDock = ''
  element.dataset.item = serializeDockItem(dockItem(uid))
  document.body.append(element)
}

const Probe = () => {
  useDock()
  return null
}

let root: Root
const swapTab = () =>
  act(() => {
    document.dispatchEvent(new Event('anime:tab-swapped'))
  })

beforeEach(async () => {
  document.body.innerHTML = '<div id="host"></div>'
  playerStore.setState(createInitialState(), true)
  root = createRoot(document.getElementById('host') as HTMLElement)
})
afterEach(() => act(() => root.unmount()))

const mount = () => act(() => root.render(<Probe />))
const currentUid = () => selectCurrentItem(playerStore.getState())?.uid

describe('useDock tab swap', () => {
  it('loads the dock item when a no-dock tab swaps to a dock tab', async () => {
    dispatch({ type: 'playNow', item: makeItem('user') })
    await mount()
    expect(currentUid()).toBe('user')
    setDock('a')
    await swapTab()
    expect(currentUid()).toBe('a')
  })

  it('keeps the explicit item, docked on its way to its own page', async () => {
    setDock('a')
    await mount()
    expect(currentUid()).toBe('a')
    dispatch({ type: 'playNow', item: makeItem('user') })
    await swapTab()
    expect(currentUid()).toBe('user')
    expect(playerStore.getState().ui.layerMode).toBe('docked')
  })
})
