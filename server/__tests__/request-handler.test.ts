/**
 * @module server/__tests__/request-handler
 */
import { describe, expect, it, vi } from 'vitest'
import { createRequestHandler } from '../request-handler'

const bunServer = { requestIP: () => ({ address: '10.0.0.9' }) } as never

const setup = (overrides: { match?: unknown; static?: Response } = {}) => {
  const render = vi.fn(async () => new Response('astro'))
  const match = vi.fn(() => overrides.match)
  const serveStatic = vi.fn(async () => overrides.static)
  const handle = createRequestHandler({
    app: { match, render } as never,
    serveStatic,
    clientDir: '/nowhere',
  })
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
})
