// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  state: {
    prefs: { controls: { isFullscreenStart: true } },
    playback: { status: 'playing' },
  } as {
    prefs: { controls: { isFullscreenStart: boolean } }
    playback: { status: string }
  },
  item: { uid: 'e1', kind: 'episode' } as
    | { uid: string; kind: string }
    | undefined,
  listeners: new Set<() => void>(),
  isFullscreen: false,
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => m.item,
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => m.state,
    subscribe: (listener: () => void) => {
      m.listeners.add(listener)
      return () => m.listeners.delete(listener)
    },
  },
}))
vi.mock('@player/components/MediaShell/browser', () => ({
  getMediaLayer: () => document.querySelector('[data-media-layer]'),
  isLayerFullscreen: () => m.isFullscreen,
}))

import { useFullscreenStart } from '@player/components/MediaShell/fullscreen-start'

let root: Root
let host: HTMLElement
const request = vi.fn()
const Probe = () => {
  useFullscreenStart()
  return null
}
const mount = () => act(async () => root.render(<Probe />))
const notify = () => {
  for (const listener of m.listeners) listener()
}

beforeEach(() => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.clearAllMocks()
  m.state.prefs.controls.isFullscreenStart = true
  m.state.playback.status = 'playing'
  m.item = { uid: 'e1', kind: 'episode' }
  m.isFullscreen = false
  m.listeners.clear()
  document.body.innerHTML = '<div data-media-layer></div>'
  ;(
    document.querySelector('[data-media-layer]') as HTMLElement
  ).requestFullscreen = request
  request.mockResolvedValue(undefined)
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
})

describe('useFullscreenStart', () => {
  it('requests full screen once when an episode plays', async () => {
    await mount()
    expect(request).toHaveBeenCalledTimes(1)
    notify()
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('does nothing when the viewer did not ask for it', async () => {
    m.state.prefs.controls.isFullscreenStart = false
    await mount()
    expect(request).not.toHaveBeenCalled()
  })

  it('asks again for the next episode', async () => {
    await mount()
    m.item = { uid: 'e2', kind: 'episode' }
    notify()
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('waits for the episode to start playing', async () => {
    m.state.playback.status = 'loading'
    await mount()
    expect(request).not.toHaveBeenCalled()
    m.state.playback.status = 'playing'
    notify()
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('tries once more on the next press when the browser refuses', async () => {
    request.mockRejectedValueOnce(new Error('needs a gesture'))
    await mount()
    await act(async () => {})
    expect(request).toHaveBeenCalledTimes(1)
    await act(async () => {
      document.dispatchEvent(new Event('pointerdown'))
    })
    expect(request).toHaveBeenCalledTimes(2)
    await act(async () => {
      document.dispatchEvent(new Event('pointerdown'))
    })
    expect(request).toHaveBeenCalledTimes(2)
  })

  it('does not retry after the episode changed', async () => {
    request.mockRejectedValueOnce(new Error('needs a gesture'))
    await mount()
    await act(async () => {})
    m.state.playback.status = 'paused'
    m.item = { uid: 'e2', kind: 'episode' }
    notify()
    await act(async () => {
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }))
    })
    expect(request).toHaveBeenCalledTimes(1)
  })

  it('drops the retry listeners on unmount', async () => {
    request.mockRejectedValueOnce(new Error('needs a gesture'))
    await mount()
    await act(async () => {})
    await act(async () => root.unmount())
    document.dispatchEvent(new Event('pointerdown'))
    expect(request).toHaveBeenCalledTimes(1)
    root = createRoot(host)
  })

  it('tolerates a missing media layer', async () => {
    document.body.innerHTML = ''
    await expect(mount()).resolves.not.toThrow()
  })
})
