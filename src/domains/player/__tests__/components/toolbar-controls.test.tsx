// @vitest-environment happy-dom
/**
 * Regression tests for the site toolbar's player controls and the global
 * shortcuts of the shell.
 *
 * @module domains/player/__tests__/components/toolbar-controls
 */
import { TOOLBAR_PLAY_EVENT } from '@components/toolbar/events'
import { initToolbar } from '@components/toolbar/script'
import { useGlobalShortcuts } from '@player/components/MediaShell/use-global-shortcuts'
import { useToolbarPlay } from '@player/components/MediaShell/use-toolbar-play'
import { dispatch, resetTransport } from '@player/commands'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '../helpers/queue'

const controls = vi.hoisted(() => ({
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
}))
vi.mock('@player/services/coordinator', () => ({ playbackControls: controls }))
;(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true

let root: Root | undefined

function Probe({ hook }: { hook: () => void }) {
  hook()
  return null
}

const mountHook = (hook: () => void) => {
  const host = document.createElement('div')
  host.setAttribute('data-player-region', '')
  host.innerHTML = '<span id="inside" tabindex="0"></span>'
  document.body.append(host)
  root = createRoot(document.createElement('div'))
  act(() => root?.render(<Probe hook={hook} />))
  return host.querySelector('#inside') as HTMLElement
}

const press = (target: HTMLElement, key: string) =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))

beforeEach(() => {
  resetTransport()
  playerStore.setState(createInitialState(), true)
  vi.clearAllMocks()
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  document.body.innerHTML = ''
})

describe('toolbar buttons', () => {
  const markup = `<article data-toolbar>
    <button data-toolbar-top></button>
    <div data-toolbar-actions>
      <button data-toolbar-play aria-label="Play"></button>
      <button data-toolbar-prefs></button>
    </div>
    <button data-toolbar-toggle></button>
  </article>`

  it('Play asks the shell to toggle playback', () => {
    document.body.innerHTML = markup
    const controller = initToolbar()
    const onPlay = vi.fn()
    window.addEventListener(TOOLBAR_PLAY_EVENT, onPlay)
    document.querySelector<HTMLElement>('[data-toolbar-play]')?.click()
    expect(onPlay).toHaveBeenCalledOnce()
    window.removeEventListener(TOOLBAR_PLAY_EVENT, onPlay)
    controller?.destroy()
  })

  it('the shell toggles the current item when the toolbar asks', () => {
    mountHook(useToolbarPlay)
    dispatch({ type: 'playNow', item: makeItem('a') })
    window.dispatchEvent(new CustomEvent(TOOLBAR_PLAY_EVENT))
    expect(controls.toggle).toHaveBeenCalledOnce()
  })
})

describe('global shortcuts for music', () => {
  it('Space-less keys drive the current track from inside the player region', () => {
    const inside = mountHook(useGlobalShortcuts)
    dispatch({ type: 'playNow', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    act(() => {
      press(inside, 'k')
      press(inside, 'm')
      press(inside, 'n')
    })
    expect(controls.toggle).toHaveBeenCalledOnce()
    expect(playerStore.getState().prefs.isMuted).toBe(true)
    expect(playerStore.getState().queue.cursor).toBe(1)
  })

  it('ignores keys pressed outside the player region', () => {
    mountHook(useGlobalShortcuts)
    dispatch({ type: 'playNow', item: makeItem('a') })
    const outside = document.createElement('button')
    document.body.append(outside)
    act(() => {
      press(outside, 'k')
    })
    expect(controls.toggle).not.toHaveBeenCalled()
  })
})
