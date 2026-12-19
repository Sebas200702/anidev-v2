// @vitest-environment happy-dom
/**
 * The fullscreen episode bar against the real stores: volume slider, Queue
 * popover (inside the fullscreen element) and Preferences.
 *
 * @module domains/player/__tests__/components/fullscreen-episode-bar
 */
import { EpisodeFullscreenBar } from '@player/components/EpisodeFullscreenBar'
import { EpisodeOverlay } from '@player/components/EpisodeOverlay'
import { playbackControls } from '@player/services/coordinator'
import { settingsAsideStore } from '@player/services/settings-aside'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run } from '@player/__tests__/helpers/queue'

vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: vi.fn(),
  navigateTo: vi.fn(),
}))
vi.mock('@player/services/coordinator', () => ({
  playbackControls: { toggle: vi.fn(), seek: vi.fn(), retry: vi.fn() },
}))

const episode = (uid: string, number: number): MediaItem => ({
  uid,
  kind: 'episode',
  resourceId: `episode:${uid}`,
  title: `Episode ${number}`,
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 1, episodeId: uid, number },
})

let root: Root
let host: HTMLElement

const press = async (label: string) => {
  const button = host.querySelector<HTMLElement>(`[aria-label="${label}"]`)
  if (!button) throw new Error(`no control named ${label}`)
  await act(async () => button.click())
}

beforeEach(async () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  playerStore.setState((state) => ({
    queue: run([
      { type: 'enqueue', item: episode('e1', 1) },
      { type: 'enqueue', item: episode('e2', 2) },
    ]),
    prefs: { ...state.prefs, volume: 0.8, isMuted: false },
  }))
  settingsAsideStore.setState({ isOpen: false, stack: [] })
  await act(async () => root.render(<EpisodeFullscreenBar target={host} />))
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

describe('EpisodeFullscreenBar', () => {
  it('has a volume slider that writes the preference and unmutes', async () => {
    playerStore.setState((s) => ({ prefs: { ...s.prefs, isMuted: true } }))
    const input = host.querySelector<HTMLInputElement>('[aria-label="Volume"]')
    expect(input?.type).toBe('range')
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value'
    )?.set
    await act(async () => {
      setter?.call(input, '0.3')
      input?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    const { prefs } = playerStore.getState()
    expect(prefs.volume).toBe(0.3)
    expect(prefs.isMuted).toBe(false)
  })

  it('opens the queue as a popover inside the bar, and closes it', async () => {
    expect(host.querySelector('[data-fullscreen-queue]')).toBeNull()
    await press('Queue')
    const popover = host.querySelector('[data-fullscreen-queue]')
    expect(popover).not.toBeNull()
    expect(popover?.textContent).toContain('Episode 2')
    await press('Close queue')
    expect(host.querySelector('[data-fullscreen-queue]')).toBeNull()
  })

  it('Escape closes the queue popover', async () => {
    await press('Queue')
    const popover = host.querySelector<HTMLElement>('[data-fullscreen-queue]')
    await act(async () => {
      popover?.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
      )
    })
    expect(host.querySelector('[data-fullscreen-queue]')).toBeNull()
  })

  it('Settings opens the settings aside', async () => {
    await press('Settings')
    expect(settingsAsideStore.getState().isOpen).toBe(true)
  })

  it('on a phone, a tap on the picture never pauses', async () => {
    vi.spyOn(window, 'matchMedia').mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList)
    playerStore.setState((s) => ({
      playback: { ...s.playback, status: 'playing' },
    }))
    await act(async () => root.unmount())
    root = createRoot(host)
    await act(async () =>
      root.render(
        <>
          <EpisodeOverlay target={host} links={{}} isFullscreen />
          <EpisodeFullscreenBar target={host} />
        </>
      )
    )
    expect(host.querySelector('[aria-label="Play or pause"]')).toBeNull()
    await press('Hide controls')
    expect(playbackControls.toggle).not.toHaveBeenCalled()
    await press('Show controls')
    await press('Pause')
    expect(playbackControls.toggle).toHaveBeenCalledOnce()
    vi.restoreAllMocks()
  })
})
