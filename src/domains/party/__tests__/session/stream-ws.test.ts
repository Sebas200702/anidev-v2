/**
 * @module domains/party/__tests__/session/stream-ws
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FakeEventSource,
  FakeWebSocket,
  installTransports,
  lastSocket,
  makeHandlers,
} from './stream-transport-support'
import { openStream } from '@party/session/stream'
import { WS_OPENING_MS, WS_SILENCE_MS } from '@party/session/stream-ws'

beforeEach(() => {
  vi.useFakeTimers()
  installTransports()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('openStream over WebSocket', () => {
  it('connects to the room socket on the page origin and reports live', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    expect(lastSocket().url).toBe('wss://anidev.test/api/party-rooms/ROOM1/ws')
    lastSocket().open()
    expect(h.onLive).toHaveBeenCalledTimes(1)
    expect(FakeEventSource.instances).toHaveLength(0)
  })

  it('hands events over and swallows the server ping', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().open()
    lastSocket().receive({ type: 'ping' })
    lastSocket().receive({ type: 'playback', data: { position: 4 } })
    lastSocket().receive('not json')
    expect(h.onEvent).toHaveBeenCalledTimes(1)
    expect(h.onEvent).toHaveBeenCalledWith({
      type: 'playback',
      data: { position: 4 },
    })
  })

  it('falls back to SSE when the socket never opens', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().drop(1006)
    expect(FakeEventSource.instances).toHaveLength(1)
    expect(FakeEventSource.instances[0].url).toBe(
      '/api/party-rooms/ROOM1/events'
    )
    expect(h.onDropped).not.toHaveBeenCalled()
  })

  it('falls back to SSE when nobody answers the handshake', () => {
    openStream('ROOM1', makeHandlers())
    const { close } = lastSocket()
    vi.advanceTimersByTime(WS_OPENING_MS)
    expect(close).toHaveBeenCalled()
    lastSocket().drop(1006)
    expect(FakeEventSource.instances).toHaveLength(1)
  })

  it('uses SSE straight away without WebSocket support', () => {
    vi.stubGlobal('WebSocket', undefined)
    openStream('ROOM1', makeHandlers())
    expect(FakeEventSource.instances).toHaveLength(1)
  })

  it('reconnects with backoff after a drop and says it was dropped', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().open()
    lastSocket().drop(1006)
    expect(h.onDropped).toHaveBeenCalledTimes(1)
    expect(FakeWebSocket.instances).toHaveLength(1)
    vi.advanceTimersByTime(1_000)
    expect(FakeWebSocket.instances).toHaveLength(2)
    lastSocket().open()
    expect(h.onLive).toHaveBeenCalledTimes(2)
  })

  it('grows the delay while reconnects keep failing after a first success', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().open()
    lastSocket().drop(1006)
    vi.advanceTimersByTime(1_000)
    lastSocket().drop(1006)
    vi.advanceTimersByTime(1_000)
    // Second wait is at least 1 s (half of 2 s) but not guaranteed below 2 s.
    expect(FakeWebSocket.instances.length).toBeGreaterThanOrEqual(2)
    vi.advanceTimersByTime(2_000)
    expect(FakeWebSocket.instances).toHaveLength(3)
  })

  it('reconnects almost at once on close code 1012 (server restart)', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().open()
    lastSocket().drop(1012)
    vi.advanceTimersByTime(300)
    expect(FakeWebSocket.instances).toHaveLength(2)
  })

  it('lets SSE answer why after the server ended the feed on purpose (1000)', () => {
    openStream('ROOM1', makeHandlers())
    lastSocket().open()
    lastSocket().drop(1000)
    expect(FakeEventSource.instances).toHaveLength(1)
    vi.advanceTimersByTime(60_000)
    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it('switches to SSE after repeated refused handshakes following a good session', () => {
    openStream('ROOM1', makeHandlers())
    lastSocket().open()
    lastSocket().drop(1006)
    for (let i = 0; i < 3; i += 1) {
      vi.advanceTimersByTime(30_000)
      lastSocket().drop(1006)
    }
    expect(FakeEventSource.instances).toHaveLength(1)
  })

  it('closes and retries a socket that went silent', () => {
    const h = makeHandlers()
    openStream('ROOM1', h)
    lastSocket().open()
    const first = lastSocket()
    vi.advanceTimersByTime(WS_SILENCE_MS)
    expect(first.close).toHaveBeenCalled()
    first.drop(1005)
    expect(h.onDropped).toHaveBeenCalled()
  })

  it('keeps a talkative socket alive', () => {
    openStream('ROOM1', makeHandlers())
    lastSocket().open()
    const first = lastSocket()
    for (let i = 0; i < 4; i += 1) {
      vi.advanceTimersByTime(WS_SILENCE_MS - 1_000)
      first.receive({ type: 'ping' })
    }
    expect(first.close).not.toHaveBeenCalled()
  })

  it('closing stops reconnects and closes the socket', () => {
    const close = openStream('ROOM1', makeHandlers())
    lastSocket().open()
    const first = lastSocket()
    close()
    expect(first.close).toHaveBeenCalled()
    first.drop(1006)
    vi.advanceTimersByTime(60_000)
    expect(FakeWebSocket.instances).toHaveLength(1)
    expect(FakeEventSource.instances).toHaveLength(0)
  })

  it('closing after the fallback closes the event source', () => {
    const close = openStream('ROOM1', makeHandlers())
    lastSocket().drop(1006)
    close()
    expect(FakeEventSource.instances[0].close).toHaveBeenCalled()
  })
})
