// @vitest-environment happy-dom
/**
 * Wiring of the docked music bar and the fullscreen music bar: every control
 * is clicked through the real components against the real stores.
 *
 * @module domains/player/__tests__/components/music-dock-wiring
 */
import { AudioDockBar } from '@player/components/AudioDockBar'
import { MusicFullscreenBar } from '@player/components/MusicFullscreenBar'
import { musicSessionStore } from '@player/engines/audio/session'
import { lyricsPrefsStore } from '@player/services/lyrics'
import { playerStore } from '@player/stores/use-player-store/store'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem, queueOf } from '../helpers/queue'

const spies = vi.hoisted(() => ({
  dispatch: vi.fn(),
  toggle: vi.fn(),
  seek: vi.fn(),
}))

vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: vi.fn(),
}))
vi.mock('@player/commands', () => ({ dispatch: spies.dispatch }))
vi.mock('@player/services/coordinator', () => ({
  playbackControls: { toggle: spies.toggle, seek: spies.seek },
}))

let root: Root
let host: HTMLElement

const seed = (status: 'playing' | 'paused' = 'playing') => {
  const queue = queueOf('a', 'b', 'c')
  playerStore.setState({
    queue,
    playback: {
      uid: 'a',
      status,
      positionAt: { position: 10, wallClock: Date.now() },
      durationSeconds: 200,
      rate: 1,
    },
  })
}

const mountBar = async (node: React.ReactNode) => {
  await act(async () => root.render(node))
}

const press = async (label: string) => {
  const button = host.querySelector<HTMLElement>(`[aria-label="${label}"]`)
  if (!button) throw new Error(`no control named ${label}`)
  await act(async () => button.click())
}

const pressText = async (text: string) => {
  const button = [...host.querySelectorAll<HTMLElement>('button')].find(
    (entry) => entry.textContent?.includes(text)
  )
  if (!button) throw new Error(`no button with text ${text}`)
  await act(async () => button.click())
}

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.clearAllMocks()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  seed()
  musicSessionStore.setState({ hasVideo: true, mode: 'audio' })
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})

describe('AudioDockBar wiring', () => {
  it('play/pause, previous and next reach the transport', async () => {
    await mountBar(<AudioDockBar />)
    await press('Pause')
    expect(spies.toggle).toHaveBeenCalledOnce()
    await press('Next')
    expect(spies.dispatch).toHaveBeenCalledWith({
      type: 'next',
      reason: 'user',
    })
    await press('Previous')
    expect(spies.dispatch).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'previous' })
    )
  })

  it('mute toggles the shared preference both ways', async () => {
    playerStore.setState((s) => ({ prefs: { ...s.prefs, isMuted: false } }))
    await mountBar(<AudioDockBar />)
    await press('Mute')
    expect(playerStore.getState().prefs.isMuted).toBe(true)
    await press('Unmute')
    expect(playerStore.getState().prefs.isMuted).toBe(false)
  })

  it('the crossfade menu writes the chosen seconds', async () => {
    await mountBar(<AudioDockBar />)
    const ticket = host.querySelector<HTMLElement>('[aria-label^="Crossfade"]')
    await act(async () => ticket?.click())
    const item = [...host.querySelectorAll<HTMLElement>('[role^="menuitem"]')]
      .filter((entry) => entry.textContent?.includes(' s'))
      .at(-1)
    await act(async () => item?.click())
    const chosen = Number(item?.textContent?.replace(/\D/g, ''))
    expect(playerStore.getState().prefs.crossfadeSeconds).toBe(chosen)
    expect(chosen).toBeGreaterThan(0)
  })

  it('the lyrics ticket toggles the lyric layer', async () => {
    lyricsPrefsStore.setState({ isVisible: true })
    await mountBar(<AudioDockBar />)
    await pressText('Lyrics')
    expect(lyricsPrefsStore.getState().isVisible).toBe(false)
  })

  it('shows the queue size including the current track', async () => {
    await mountBar(<AudioDockBar />)
    const ticket = [...host.querySelectorAll('button')].find((entry) =>
      entry.textContent?.includes('Queue')
    )
    expect(ticket?.textContent).toContain('3')
  })

  it('renders nothing without a current item', async () => {
    playerStore.setState({ queue: queueOf() })
    await mountBar(<AudioDockBar />)
    expect(host.querySelector('[data-audio-dock-bar]')).toBeNull()
  })
})

describe('MusicFullscreenBar wiring', () => {
  const target = () => host

  it('volume slider writes the volume and unmutes', async () => {
    playerStore.setState((s) => ({
      prefs: { ...s.prefs, isMuted: true, volume: 1 },
    }))
    await mountBar(<MusicFullscreenBar target={target()} />)
    const slider = host.querySelector<HTMLInputElement>(
      'input[aria-label="Volume"]'
    )
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        'value'
      )?.set
      setter?.call(slider, '0.3')
      slider?.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(playerStore.getState().prefs.volume).toBeCloseTo(0.3)
    expect(playerStore.getState().prefs.isMuted).toBe(false)
  })

  it('play, next and previous reach the transport', async () => {
    await mountBar(<MusicFullscreenBar target={target()} />)
    await press('Pause')
    expect(spies.toggle).toHaveBeenCalledOnce()
    await press('Next')
    expect(spies.dispatch).toHaveBeenCalledWith({
      type: 'next',
      reason: 'user',
    })
  })

  it('the lyrics button toggles the layer', async () => {
    lyricsPrefsStore.setState({ isVisible: true })
    await mountBar(<MusicFullscreenBar target={target()} />)
    await press('Lyrics')
    expect(lyricsPrefsStore.getState().isVisible).toBe(false)
  })
})

void makeItem
