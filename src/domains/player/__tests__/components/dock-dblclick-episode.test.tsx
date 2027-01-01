// @vitest-environment happy-dom
/**
 * Click on the episode picture: a single click toggles play/pause once (after
 * the double-click window), a double click toggles fullscreen and never
 * toggles playback.
 *
 * @module domains/player/__tests__/components/dock-dblclick-episode
 */
import { EpisodeOverlay } from '@player/components/EpisodeOverlay'
import { castController } from '@player/cast/controller'
import { pipStore } from '@player/engines/episode/pip'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem } from '@player/types'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { run } from '@player/__tests__/helpers/queue'

const spies = vi.hoisted(() => ({
  toggle: vi.fn(),
  fullscreen: vi.fn(),
}))

vi.mock('@player/components/MediaShell/browser', () => ({
  toggleFullscreen: spies.fullscreen,
  navigateTo: vi.fn(),
}))
vi.mock('@player/services/coordinator', () => ({
  playbackControls: {
    toggle: spies.toggle,
    seek: vi.fn(),
    retry: vi.fn(),
  },
}))

const item: MediaItem = {
  uid: 'e1',
  kind: 'episode',
  resourceId: 'episode:e1',
  title: 'Episode 1',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 1, episodeId: 'e1', number: 1 },
}

let root: Root
let host: HTMLElement

const surface = () =>
  host.querySelector<HTMLElement>('[aria-label="Play or pause"]') as HTMLElement

const click = async (detail = 1) =>
  act(async () => {
    surface().dispatchEvent(new MouseEvent('click', { bubbles: true, detail }))
  })

beforeEach(async () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.useFakeTimers()
  vi.clearAllMocks()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
  playerStore.setState({
    queue: run([{ type: 'enqueue', item }]),
  })
  await act(async () =>
    root.render(<EpisodeOverlay target={host} links={{}} />)
  )
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.useRealTimers()
})

describe('episode picture click', () => {
  it('toggles playback once after the double-click window', async () => {
    await click(1)
    expect(spies.toggle).not.toHaveBeenCalled()
    await act(async () => vi.advanceTimersByTime(300))
    expect(spies.toggle).toHaveBeenCalledOnce()
    expect(spies.fullscreen).not.toHaveBeenCalled()
  })

  it('a double click toggles fullscreen and never playback', async () => {
    await click(1)
    await act(async () => vi.advanceTimersByTime(100))
    await click(2)
    await act(async () => vi.advanceTimersByTime(500))
    expect(spies.fullscreen).toHaveBeenCalledOnce()
    expect(spies.toggle).not.toHaveBeenCalled()
  })

  it('keyboard activation toggles at once', async () => {
    await click(0)
    expect(spies.toggle).toHaveBeenCalledOnce()
  })

  it('leaves the picture free for the stage while it plays elsewhere', async () => {
    const { session } = castController.store.getState()
    await act(async () => pipStore.setState({ isOpen: true }))
    expect(surface()).toBeNull()
    expect(host.querySelector('[data-center-play]')).toBeNull()
    await act(async () => pipStore.setState({ isOpen: false }))
    expect(surface()).not.toBeNull()
    await act(async () =>
      castController.store.setState({
        session: { device: 'TV', status: 'connected' } as never,
      })
    )
    expect(surface()).toBeNull()
    await act(async () => castController.store.setState({ session }))
  })
})
