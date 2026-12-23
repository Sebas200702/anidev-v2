/**
 * @module domains/party/__tests__/events/ws-attach
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: { NODE_ENV: 'test', LOG_LEVEL: 'silent' },
}))

const hub = vi.hoisted(() => ({ subscribeToRoom: vi.fn() }))
vi.mock('@party/events/hub', () => hub)

import type { WsSendResult } from '@lib/ws'
import { WS_PING_FRAME, WS_PING_MS } from '@party/constants'
import { createPartyWsAttach } from '@party/events/ws-attach'

const playback = { type: 'playback', revision: 5, data: { position: 9 } }

const setup = (options = {}) => {
  let push: (e: unknown) => void = () => undefined
  const unsubscribe = vi.fn(async () => undefined)
  hub.subscribeToRoom.mockImplementation(async (_code, handler) => {
    push = handler
    return unsubscribe
  })
  const connection = {
    send: vi.fn((_frame: string): WsSendResult => 'sent'),
    close: vi.fn(),
  }
  const attach = createPartyWsAttach({ code: 'ROOM', userId: 'me', ...options })
  return { attach, connection, unsubscribe, push: (e: unknown) => push(e) }
}

beforeEach(() => {
  hub.subscribeToRoom.mockReset()
  vi.useFakeTimers()
})
afterEach(() => vi.useRealTimers())

describe('createPartyWsAttach', () => {
  it('sends the snapshot, then live events, as the JSON the SSE stream carries', async () => {
    const s = setup({ getInitialEvents: async () => [playback] })
    await s.attach(s.connection)
    expect(s.connection.send).toHaveBeenNthCalledWith(
      1,
      JSON.stringify(playback)
    )
    s.push({ type: 'chat', data: { text: 'hi' } })
    expect(s.connection.send).toHaveBeenLastCalledWith(
      JSON.stringify({ type: 'chat', data: { text: 'hi' } })
    )
  })

  it('pings on a schedule shorter than Cloudflare idle timeout', async () => {
    expect(WS_PING_MS).toBeLessThanOrEqual(50_000)
    const s = setup()
    await s.attach(s.connection)
    await vi.advanceTimersByTimeAsync(WS_PING_MS * 2)
    const pings = s.connection.send.mock.calls.filter(
      ([frame]) => frame === WS_PING_FRAME
    )
    expect(pings).toHaveLength(2)
  })

  it('unsubscribes and stops pinging when the socket closes', async () => {
    const s = setup()
    const session = await s.attach(s.connection)
    session.onClose()
    session.onClose()
    await vi.advanceTimersByTimeAsync(WS_PING_MS * 2)
    expect(s.unsubscribe).toHaveBeenCalledTimes(1)
    expect(s.connection.send).not.toHaveBeenCalledWith(WS_PING_FRAME)
  })

  it('closes with 1013 a client that cannot keep up', async () => {
    const s = setup({ getInitialEvents: async () => [] })
    await s.attach(s.connection)
    s.connection.send.mockReturnValueOnce('dropped')
    s.push(playback)
    expect(s.connection.close).toHaveBeenCalledWith(1013, 'slow consumer')
  })

  it('closes normally when the feed ends by itself', async () => {
    const s = setup()
    await s.attach(s.connection)
    s.push({ type: 'closed', data: null })
    await vi.waitFor(() => expect(s.connection.close).toHaveBeenCalled())
    expect(s.connection.close).toHaveBeenCalledWith(1000, 'ended')
    expect(s.unsubscribe).toHaveBeenCalled()
  })

  it('closes with 1011 when the subscription fails', async () => {
    hub.subscribeToRoom.mockRejectedValue(new Error('down'))
    const connection = { send: vi.fn(), close: vi.fn() }
    createPartyWsAttach({ code: 'ROOM' })(connection as never)
    await vi.waitFor(() => expect(connection.close).toHaveBeenCalled())
    expect(connection.close).toHaveBeenCalledWith(1011, 'error')
  })
})
