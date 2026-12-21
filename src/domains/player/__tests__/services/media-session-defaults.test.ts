import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env')

import { createMediaSession } from '@player/services/media-session'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { applyCommand } from '@player/services/queue'
import { command, makeItem } from '@player/__tests__/helpers/queue'
import { dispatch } from '@player/commands'

vi.mock('@player/commands', () => ({ dispatch: vi.fn() }))

type Handler = (details: {
  seekTime?: number | null
  seekOffset?: number
}) => void
const handlers = new Map<string, Handler | null>()
const session = {
  metadata: null as unknown,
  playbackState: 'none',
  setActionHandler: vi.fn((action: string, handler: Handler | null) =>
    handlers.set(action, handler)
  ),
}
const controls = {
  play: vi.fn(),
  pause: vi.fn(),
  toggle: vi.fn(),
  seek: vi.fn(),
  setVolume: vi.fn(),
  setRate: vi.fn(),
  setCaptions: vi.fn(),
  retry: vi.fn(),
}
class FakeMetadata {
  constructor(readonly init: Record<string, unknown>) {}
}

let stop: () => void
beforeEach(() => {
  handlers.clear()
  vi.clearAllMocks()
  vi.stubGlobal('MediaMetadata', FakeMetadata)
  playerStore.setState(createInitialState(), true)
  // The handlers are only bound while something is current.
  playerStore.setState((state) => ({
    queue: applyCommand(
      state.queue,
      command({ type: 'playNow', item: makeItem('base') })
    ),
  }))
  stop = createMediaSession({
    session: session as unknown as MediaSession,
    controls,
  })
})
afterEach(() => {
  stop()
  vi.unstubAllGlobals()
})

describe('createMediaSession defaults', () => {
  it('builds metadata with the real constructor and the global store', () => {
    const item = {
      ...makeItem('a'),
      subtitle: 'Artist',
      artworkUrl: '/art.webp',
    }
    playerStore.setState((state) => ({
      queue: applyCommand(state.queue, command({ type: 'playNow', item })),
    }))
    // Any change of status re-renders the metadata.
    playerStore.setState((state) => ({
      playback: { ...state.playback, status: 'playing' },
    }))
    expect((session.metadata as FakeMetadata | null)?.init).toEqual({
      title: 'a',
      artist: 'Artist',
      artwork: [{ src: '/art.webp' }],
    })
    expect(session.playbackState).toBe('playing')
  })

  it('uses the jump of the preferences when the OS gives no offset', () => {
    handlers.get('seekforward')?.({})
    handlers.get('seekbackward')?.({})
    const jump = playerStore.getState().prefs.controls.jumpSeconds
    expect(controls.seek).toHaveBeenNthCalledWith(1, jump)
    expect(controls.seek).toHaveBeenNthCalledWith(2, 0)
  })

  it('prefers the offset the OS gives', () => {
    handlers.get('seekforward')?.({ seekOffset: 5 })
    expect(controls.seek).toHaveBeenCalledWith(5)
  })

  it.each([undefined, null])('ignores a seekto without a time (%s)', (time) => {
    handlers.get('seekto')?.({ seekTime: time })
    expect(controls.seek).not.toHaveBeenCalled()
    handlers.get('seekto')?.({ seekTime: 0 })
    expect(controls.seek).toHaveBeenCalledWith(0)
  })

  it('maps the media keys to queue commands', () => {
    handlers.get('nexttrack')?.({})
    expect(dispatch).toHaveBeenCalledWith({ type: 'next', reason: 'user' })
    handlers.get('previoustrack')?.({})
    expect(dispatch).toHaveBeenCalledWith({
      type: 'previous',
      positionSeconds: expect.any(Number),
    })
    handlers.get('play')?.({})
    handlers.get('pause')?.({})
    expect(controls.play).toHaveBeenCalled()
    expect(controls.pause).toHaveBeenCalled()
  })

  it('does nothing without a media session', () => {
    vi.stubGlobal('navigator', undefined)
    const off = createMediaSession({ controls })
    expect(() => off()).not.toThrow()
  })
})
