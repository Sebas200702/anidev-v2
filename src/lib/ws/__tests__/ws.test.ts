/**
 * @module lib/ws/__tests__/ws
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  WS_TICKET_HEADER,
  acceptUpgrade,
  refuseBadUpgrade,
  takeTicket,
} from '@lib/ws'

const handshake = (headers: Record<string, string>) =>
  new Request('http://app.test/api/party-rooms/X/ws', { headers })

describe('upgrade tickets', () => {
  afterEach(() => vi.useRealTimers())

  it('hands an attach function over exactly once', () => {
    const attach = vi.fn()
    const res = acceptUpgrade(attach)
    const id = res.headers.get(WS_TICKET_HEADER)
    expect(res.status).toBe(204)
    expect(takeTicket(id)).toBe(attach)
    expect(takeTicket(id)).toBeUndefined()
  })

  it('expires unredeemed tickets', () => {
    vi.useFakeTimers()
    const id = acceptUpgrade(vi.fn()).headers.get(WS_TICKET_HEADER)
    vi.advanceTimersByTime(10_001)
    expect(takeTicket(id)).toBeUndefined()
  })

  it('does not know an invented ticket', () => {
    expect(takeTicket('nope')).toBeUndefined()
    expect(takeTicket(null)).toBeUndefined()
  })
})

describe('refuseBadUpgrade', () => {
  it('lets a same-host upgrade through, whatever the scheme', () => {
    expect(
      refuseBadUpgrade(
        handshake({ upgrade: 'WebSocket', origin: 'https://app.test' })
      )
    ).toBeUndefined()
  })

  it('lets a handshake without Origin through (non-browser clients)', () => {
    expect(
      refuseBadUpgrade(handshake({ upgrade: 'websocket' }))
    ).toBeUndefined()
  })

  it('answers 426 when it is not an upgrade', () => {
    const res = refuseBadUpgrade(handshake({}))
    expect(res?.status).toBe(426)
    expect(res?.headers.get('upgrade')).toBe('websocket')
  })

  it.each(['https://evil.test', 'not a url', 'null'])(
    'answers 403 for Origin %s',
    (origin) => {
      expect(
        refuseBadUpgrade(handshake({ upgrade: 'websocket', origin }))?.status
      ).toBe(403)
    }
  )
})
