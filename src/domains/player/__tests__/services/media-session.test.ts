/**
 * Unit tests for the Media Session service.
 *
 * @module domains/player/__tests__/services/media-session
 */
import { dispatch } from '@player/commands'
import { createMediaSession } from '@player/services/media-session'
import { createInitialState } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

type Handler = (details: { seekTime?: number; seekOffset?: number }) => void

const handlers = new Map<string, Handler | null>()
const session = {
  metadata: null as unknown,
  playbackState: 'none',
  setActionHandler: vi.fn((action: string, handler: Handler | null) =>
    handlers.set(action, handler)
  ),
  setPositionState: vi.fn(),
}
class FakeMetadata {
  constructor(readonly init: Record<string, unknown>) {}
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

const setStatus = (status: 'playing' | 'paused') =>
  playerStore.setState((state) => ({
    playback: { ...state.playback, status },
  }))

let stop: () => void
beforeEach(() => {
  handlers.clear()
  vi.clearAllMocks()
  stop?.()
  playerStore.setState(createInitialState(), true)
  stop = createMediaSession({
    session: session as unknown as MediaSession,
    createMetadata: (init) =>
      new FakeMetadata(
        init as Record<string, unknown>
      ) as unknown as MediaMetadata,
    controls,
  })
})

describe('media session seeking', () => {
  it('seeks 10 s back and forward from the current position', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    playerStore.setState((state) => ({
      playback: {
        ...state.playback,
        status: 'paused',
        positionAt: { position: 100, wallClock: Date.now() },
      },
    }))
    handlers.get('seekbackward')?.({})
    expect(controls.seek).toHaveBeenLastCalledWith(90)
    handlers.get('seekforward')?.({ seekOffset: 30 })
    expect(controls.seek).toHaveBeenLastCalledWith(130)
  })

  it('republishes the position when the speed changes', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    playerStore.setState((state) => ({
      playback: { ...state.playback, durationSeconds: 200, rate: 1 },
    }))
    session.setPositionState.mockClear()
    playerStore.setState((state) => ({
      playback: { ...state.playback, rate: 2 },
    }))
    expect(session.setPositionState).toHaveBeenCalledWith(
      expect.objectContaining({ playbackRate: 2 })
    )
  })
})

describe('media session', () => {
  it('publishes the current item as metadata with its artwork', () => {
    dispatch({
      type: 'playNow',
      item: { ...makeItem('a'), subtitle: 'YOASOBI', artworkUrl: '/cover.jpg' },
    })
    expect(session.metadata).toMatchObject({
      init: {
        title: 'a',
        artist: 'YOASOBI',
        artwork: [{ src: '/cover.jpg' }],
      },
    })
  })

  it('mirrors the playback status', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    setStatus('playing')
    expect(session.playbackState).toBe('playing')
    setStatus('paused')
    expect(session.playbackState).toBe('paused')
  })

  it('maps handlers to controls and queue commands', () => {
    dispatch({ type: 'enqueue', item: makeItem('a') })
    dispatch({ type: 'enqueue', item: makeItem('b') })
    handlers.get('play')?.({})
    handlers.get('pause')?.({})
    handlers.get('seekto')?.({ seekTime: 12 })
    expect(controls.play).toHaveBeenCalled()
    expect(controls.pause).toHaveBeenCalled()
    expect(controls.seek).toHaveBeenCalledWith(12)
    handlers.get('nexttrack')?.({})
    expect(playerStore.getState().queue.cursor).toBe(1)
    handlers.get('previoustrack')?.({})
    expect(playerStore.getState().queue.cursor).toBe(0)
  })

  it('clears the handlers when stopped', () => {
    stop()
    expect(handlers.get('play')).toBeNull()
  })
})

describe('media session when the player closes', () => {
  it('clears the metadata, the state and every handler', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    expect(session.metadata).not.toBeNull()
    expect(handlers.get('play')).toBeTypeOf('function')
    dispatch({ type: 'clear' })
    expect(session.metadata).toBeNull()
    expect(session.playbackState).toBe('none')
    for (const handler of handlers.values()) expect(handler).toBeNull()
  })

  it('takes the handlers again when something plays next', () => {
    dispatch({ type: 'playNow', item: makeItem('a') })
    dispatch({ type: 'clear' })
    dispatch({ type: 'playNow', item: makeItem('b') })
    expect(handlers.get('play')).toBeTypeOf('function')
    expect(session.metadata).not.toBeNull()
  })
})
