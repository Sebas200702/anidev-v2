// @vitest-environment happy-dom
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')
const m = vi.hoisted(() => ({
  togglePip: vi.fn(),
  pause: vi.fn(),
  state: {
    prefs: { controls: { onTabChange: 'play' } },
    playback: { status: 'playing' },
  } as {
    prefs: { controls: { onTabChange: string } }
    playback: { status: string }
  },
  kind: 'episode' as string | undefined,
  isCasting: false,
  listeners: new Set<(s: unknown, p: unknown) => void>(),
}))
vi.mock('@player/engines/episode/session', () => ({
  episodeControls: { togglePip: m.togglePip },
}))
vi.mock('@player/cast/controller', () => ({
  castController: { store: { getState: () => ({}) } },
}))
vi.mock('@player/cast/availability', () => ({
  isCasting: () => m.isCasting,
}))
vi.mock('@player/services/coordinator/controls', () => ({
  playbackControls: { pause: m.pause },
}))
vi.mock('@player/stores/use-player-store/selectors', () => ({
  selectCurrentItem: () => (m.kind ? { kind: m.kind } : undefined),
}))
vi.mock('@player/stores/use-player-store/store', () => ({
  playerStore: {
    getState: () => m.state,
    subscribe: (listener: (s: unknown, p: unknown) => void) => {
      m.listeners.add(listener)
      return () => m.listeners.delete(listener)
    },
  },
}))

import { usePauseOnHidden } from '@player/components/MediaShell/use-pause-on-hidden'

const setHandler = vi.fn()
let root: Root
let host: HTMLElement

const Probe = () => {
  usePauseOnHidden()
  return null
}
const hide = (visible = false) => {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(
    visible ? 'visible' : 'hidden'
  )
  document.dispatchEvent(new Event('visibilitychange'))
}
const choose = (value: string) => {
  const previous = structuredClone(m.state)
  m.state.prefs.controls.onTabChange = value
  for (const listener of m.listeners) listener(m.state, previous)
}

beforeEach(async () => {
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.clearAllMocks()
  m.state.prefs.controls.onTabChange = 'play'
  m.state.playback.status = 'playing'
  m.kind = 'episode'
  m.isCasting = false
  m.listeners.clear()
  Object.defineProperty(navigator, 'mediaSession', {
    value: { setActionHandler: setHandler },
    configurable: true,
  })
  Object.defineProperty(document, 'pictureInPictureElement', {
    value: null,
    configurable: true,
  })
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.restoreAllMocks()
})
const mount = () => act(async () => root.render(<Probe />))

describe('usePauseOnHidden', () => {
  it('does nothing when the viewer chose to keep playing', async () => {
    await mount()
    hide()
    expect(m.pause).not.toHaveBeenCalled()
    expect(m.togglePip).not.toHaveBeenCalled()
  })

  it('pauses when the tab hides', async () => {
    m.state.prefs.controls.onTabChange = 'pause'
    await mount()
    hide()
    expect(m.pause).toHaveBeenCalledOnce()
  })

  it('ignores a tab that becomes visible', async () => {
    m.state.prefs.controls.onTabChange = 'pause'
    await mount()
    hide(true)
    expect(m.pause).not.toHaveBeenCalled()
  })

  it('floats an episode and registers the media session handler', async () => {
    m.state.prefs.controls.onTabChange = 'float'
    await mount()
    expect(setHandler).toHaveBeenCalledWith(
      'enterpictureinpicture',
      expect.any(Function)
    )
    hide()
    expect(m.togglePip).toHaveBeenCalledOnce()
  })

  it('does not float again while a window already floats', async () => {
    m.state.prefs.controls.onTabChange = 'float'
    Object.defineProperty(document, 'pictureInPictureElement', {
      value: document.body,
      configurable: true,
    })
    await mount()
    hide()
    expect(m.togglePip).not.toHaveBeenCalled()
  })

  it('does not float a document picture-in-picture twice', async () => {
    m.state.prefs.controls.onTabChange = 'float'
    ;(
      window as { documentPictureInPicture?: object }
    ).documentPictureInPicture = { window: {} }
    await mount()
    hide()
    expect(m.togglePip).not.toHaveBeenCalled()
    delete (window as { documentPictureInPicture?: object })
      .documentPictureInPicture
  })

  it('keeps a song playing when asked to float', async () => {
    m.state.prefs.controls.onTabChange = 'float'
    m.kind = 'music'
    await mount()
    hide()
    expect(m.togglePip).not.toHaveBeenCalled()
  })

  it('leaves what a TV plays alone', async () => {
    m.isCasting = true
    m.state.prefs.controls.onTabChange = 'float'
    await mount()
    hide()
    const float = setHandler.mock.calls.at(-1)?.[1] as () => void
    float()
    choose('pause')
    hide()
    expect(m.pause).not.toHaveBeenCalled()
    expect(m.togglePip).not.toHaveBeenCalled()
  })

  it('follows a change of the choice', async () => {
    await mount()
    expect(setHandler).toHaveBeenLastCalledWith('enterpictureinpicture', null)
    choose('float')
    expect(setHandler).toHaveBeenLastCalledWith(
      'enterpictureinpicture',
      expect.any(Function)
    )
  })

  it('leaves the handler alone when something else changes', async () => {
    await mount()
    setHandler.mockClear()
    const previous = structuredClone(m.state)
    for (const listener of m.listeners) listener(m.state, previous)
    expect(setHandler).not.toHaveBeenCalled()
  })

  it('survives a browser that rejects the action', async () => {
    setHandler.mockImplementation(() => {
      throw new TypeError('unsupported')
    })
    await expect(mount()).resolves.not.toThrow()
    setHandler.mockReset()
  })

  it('stops listening and clears the handler on unmount', async () => {
    m.state.prefs.controls.onTabChange = 'pause'
    await mount()
    await act(async () => root.unmount())
    expect(setHandler).toHaveBeenLastCalledWith('enterpictureinpicture', null)
    hide()
    expect(m.pause).not.toHaveBeenCalled()
    root = createRoot(host)
  })
})
