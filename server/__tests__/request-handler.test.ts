/**
 * @module server/__tests__/request-handler
 */
import { describe, expect, it, vi } from 'vitest'
import { WS_TICKET_HEADER, acceptUpgrade } from '@lib/ws'
import { createRequestHandler } from '../request-handler'

const bunServerShape = { requestIP: () => ({ address: '10.0.0.9' }) }
const bunServer = bunServerShape as never

const setup = (overrides: { match?: unknown; static?: Response } = {}) => {
  const render = vi.fn(async () => new Response('astro'))
  const match = vi.fn(() => overrides.match)
  const serveStatic = vi.fn(async () => overrides.static)
  const run = createRequestHandler({
    app: { match, render } as never,
    serveStatic,
    clientDir: '/nowhere',
  })
  const handle = async (req: Request, server: unknown) =>
    (await run(req, server as never)) as Response
  return { handle, render, match, serveStatic }
}

const request = (path = '/') => new Request(`http://localhost${path}`)

describe('createRequestHandler', () => {
  it('serves a static file without touching Astro', async () => {
    const { handle, render } = setup({ static: new Response('file') })
    expect(await (await handle(request('/a.js'), bunServer)).text()).toBe(
      'file'
    )
    expect(render).not.toHaveBeenCalled()
  })

  it('renders through Astro with cookies merged and the client address', async () => {
    const { handle, render } = setup({
      match: { type: 'page', prerender: false },
    })
    await handle(request(), bunServer)
    expect(render).toHaveBeenCalledWith(
      expect.any(Request),
      expect.objectContaining({
        addCookieHeader: true,
        clientAddress: '10.0.0.9',
        routeData: { type: 'page', prerender: false },
      })
    )
  })

  it('matches again without prerendered routes when a prerendered page matched', async () => {
    const { handle, match } = setup({
      match: { type: 'page', prerender: true },
    })
    await handle(request(), bunServer)
    expect(match).toHaveBeenNthCalledWith(1, expect.any(Request), true)
    expect(match).toHaveBeenNthCalledWith(2, expect.any(Request))
  })

  it('lets Astro render the 404 page when no route matches', async () => {
    const { handle, render } = setup()
    await handle(request('/nope'), bunServer)
    const options = (render.mock.calls[0] as unknown[])[1]
    expect(options).not.toHaveProperty('routeData')
  })

  it('answers 400 for a malformed percent-encoding', async () => {
    const { handle, render } = setup()
    const res = await handle(request('/%E0%A4%A'), bunServer)
    expect(res.status).toBe(400)
    expect(await res.text()).toBe('Bad request.')
    expect(render).not.toHaveBeenCalled()
  })

  it('answers 500 when rendering throws', async () => {
    const { handle, render } = setup()
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render.mockRejectedValueOnce(new Error('boom'))
    const res = await handle(request(), bunServer)
    expect(res.status).toBe(500)
    spy.mockRestore()
  })

  it('compresses the stream text Astro rendered', async () => {
    const { handle, render } = setup()
    render.mockResolvedValueOnce(
      new Response('WEBVTT\n'.repeat(400), {
        headers: { 'Content-Type': 'text/vtt; charset=utf-8' },
      })
    )
    const res = await handle(
      new Request('http://localhost/api/stream/1/2/abc/vtt/blob', {
        headers: { 'accept-encoding': 'br' },
      }),
      bunServer
    )
    expect(res.headers.get('content-encoding')).toBe('br')
  })

  describe('WebSocket upgrade', () => {
    const wsRequest = () =>
      new Request('http://localhost/api/party-rooms/ROOM/ws', {
        headers: { upgrade: 'websocket' },
      })

    it('upgrades the socket when Astro answers with a ticket', async () => {
      const { render, ...rest } = setup()
      render.mockResolvedValueOnce(acceptUpgrade(() => ({ onClose: () => {} })))
      const upgrade = vi.fn(() => true)
      const run = createRequestHandler({
        app: { match: () => undefined, render } as never,
        serveStatic: rest.serveStatic,
        clientDir: '/nowhere',
      })
      const result = await run(wsRequest(), {
        ...bunServerShape,
        upgrade,
      } as never)
      expect(result).toBeUndefined()
      expect(upgrade).toHaveBeenCalledWith(
        expect.any(Request),
        expect.objectContaining({
          data: expect.objectContaining({ isClosed: false }),
        })
      )
    })

    it('answers 426 when the server cannot upgrade', async () => {
      const { render } = setup()
      render.mockResolvedValueOnce(acceptUpgrade(() => ({ onClose: () => {} })))
      const run = createRequestHandler({
        app: { match: () => undefined, render } as never,
        serveStatic: async () => undefined,
        clientDir: '/nowhere',
      })
      const res = (await run(wsRequest(), {
        ...bunServerShape,
        upgrade: () => false,
      } as never)) as Response
      expect(res.status).toBe(426)
    })

    it('answers 410 for a ticket that was already used or expired', async () => {
      const { handle, render } = setup()
      render.mockResolvedValueOnce(
        new Response(null, {
          status: 204,
          headers: { [WS_TICKET_HEADER]: 'nope' },
        })
      )
      const res = await handle(wsRequest(), bunServer)
      expect(res.status).toBe(410)
    })

    it('passes a refused handshake through untouched', async () => {
      const { handle, render } = setup()
      render.mockResolvedValueOnce(new Response('no', { status: 401 }))
      const res = await handle(wsRequest(), bunServer)
      expect(res.status).toBe(401)
    })
  })
})
