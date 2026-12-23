/**
 * @module server/__tests__/websocket
 */
import { describe, expect, it, vi } from 'vitest'
import { acceptUpgrade, WS_TICKET_HEADER } from '@lib/ws'
import { closeAllSockets, upgradeFromTicket, websocket } from '../websocket'

const fakeSocket = (attach: (c: never) => unknown) => {
  const ws = {
    data: { attach, isClosed: false } as Record<string, unknown>,
    readyState: 1,
    send: vi.fn(() => 5),
    close: vi.fn(),
  }
  return ws as typeof ws & Parameters<NonNullable<typeof websocket.open>>[0]
}

describe('upgradeFromTicket', () => {
  it('passes a response without a ticket through', () => {
    const response = new Response('x')
    expect(
      upgradeFromTicket(new Request('http://a.test'), response, {} as never)
    ).toBe(response)
  })

  it('upgrades with the attach function the route registered', () => {
    const attach = vi.fn()
    const upgrade = vi.fn((_request: Request, _options: unknown) => true)
    const result = upgradeFromTicket(
      new Request('http://a.test'),
      acceptUpgrade(attach),
      { upgrade } as never
    )
    expect(result).toBe(true)
    expect(upgrade.mock.calls[0][1]).toMatchObject({ data: { attach } })
  })

  it('refuses an unknown ticket with 410 and never upgrades', () => {
    const upgrade = vi.fn()
    const result = upgradeFromTicket(
      new Request('http://a.test'),
      new Response(null, { status: 204, headers: { [WS_TICKET_HEADER]: 'x' } }),
      { upgrade } as never
    ) as Response
    expect(result.status).toBe(410)
    expect(upgrade).not.toHaveBeenCalled()
  })
})

describe('websocket handlers', () => {
  it('runs the attached session: messages in, close out', async () => {
    const session = { onMessage: vi.fn(), onClose: vi.fn() }
    const ws = fakeSocket(async () => session)
    await websocket.open?.(ws)
    websocket.message?.(ws, 'hello')
    expect(session.onMessage).toHaveBeenCalledWith('hello')
    websocket.close?.(ws, 1000, 'bye')
    expect(session.onClose).toHaveBeenCalledTimes(1)
  })

  it('releases a session whose socket closed while it was attaching', async () => {
    const session = { onClose: vi.fn() }
    let finish: () => void = () => {}
    const ws = fakeSocket(
      () => new Promise((resolve) => (finish = () => resolve(session)))
    )
    const opening = websocket.open?.(ws)
    websocket.close?.(ws, 1006, '')
    finish()
    await opening
    expect(session.onClose).toHaveBeenCalledTimes(1)
  })

  it('maps send results for the session', async () => {
    let connection: { send: (t: string) => string } | undefined
    const ws = fakeSocket(async (c) => {
      connection = c
      return { onClose: () => {} }
    })
    await websocket.open?.(ws)
    expect(connection?.send('a')).toBe('sent')
    ws.send.mockReturnValueOnce(-1)
    expect(connection?.send('a')).toBe('backpressure')
    ws.send.mockReturnValueOnce(0)
    expect(connection?.send('a')).toBe('dropped')
    ws.readyState = 3
    expect(connection?.send('a')).toBe('closed')
  })

  it('closes every open socket with the given code on shutdown', async () => {
    const a = fakeSocket(async () => ({ onClose: () => {} }))
    const b = fakeSocket(async () => ({ onClose: () => {} }))
    await websocket.open?.(a)
    await websocket.open?.(b)
    closeAllSockets(1012, 'service restart')
    expect(a.close).toHaveBeenCalledWith(1012, 'service restart')
    expect(b.close).toHaveBeenCalledWith(1012, 'service restart')
    websocket.close?.(a, 1012, '')
    websocket.close?.(b, 1012, '')
    closeAllSockets(1012, 'again')
    expect(a.close).toHaveBeenCalledTimes(1)
  })

  it('closes with 1011 on an error', () => {
    const ws = fakeSocket(async () => ({ onClose: () => {} }))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    websocket.error?.(new Error('x'), ws)
    expect(ws.close).toHaveBeenCalledWith(1011, 'error')
    spy.mockRestore()
  })
})
