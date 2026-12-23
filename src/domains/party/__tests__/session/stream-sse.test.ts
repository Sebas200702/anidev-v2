/**
 * @module domains/party/__tests__/session/stream-sse
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  FakeEventSource,
  installTransports,
  makeHandlers,
} from './stream-transport-support'
import { openEventSourceStream } from '@party/session/stream-sse'

beforeEach(installTransports)
afterEach(() => vi.unstubAllGlobals())

describe('openEventSourceStream', () => {
  it('reports live, parses named events and closes', () => {
    const h = makeHandlers()
    const close = openEventSourceStream('ROOM1', h)
    const source = FakeEventSource.instances[0]
    source.onopen?.()
    source.listeners.get('queue')?.({ data: '{"type":"queue","data":[]}' })
    expect(h.onLive).toHaveBeenCalled()
    expect(h.onEvent).toHaveBeenCalledWith({ type: 'queue', data: [] })
    close()
    expect(source.close).toHaveBeenCalled()
  })

  it('tells a drop from a refusal by the readyState', () => {
    const h = makeHandlers()
    openEventSourceStream('ROOM1', h)
    const source = FakeEventSource.instances[0]
    source.readyState = 0
    source.onerror?.()
    expect(h.onDropped).toHaveBeenCalledTimes(1)
    source.readyState = FakeEventSource.CLOSED
    source.onerror?.()
    expect(h.onRefused).toHaveBeenCalledTimes(1)
  })
})
