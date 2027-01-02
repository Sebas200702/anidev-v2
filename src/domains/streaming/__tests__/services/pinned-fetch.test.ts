/**
 * Unit tests for the connect-time pinned transport.
 *
 * @module domains/streaming/__tests__/services/pinned-fetch
 * @remarks
 * A local HTTP server stands in for the upstream. The hostname used in the URL
 * does not resolve anywhere: the only way a request reaches the server is
 * through the validated address the transport itself connects to, which is the
 * property that closes DNS rebinding.
 */
import { createServer, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createPinnedFetch } from '@streaming/services/upstream-fetch/pinned-fetch'

let server: Server
let port: number
const seen: { headers: Record<string, string | string[] | undefined> }[] = []

/** Requests `/hold` keeps open until all of them have arrived. */
const PARALLEL = 80
const held: ServerResponse[] = []

beforeAll(async () => {
  server = createServer((req, res) => {
    seen.push({ headers: req.headers })
    if (req.url === '/redirect') {
      res.writeHead(302, { Location: 'https://example.com/next' })
      res.end()
      return
    }
    if (req.url === '/hold') {
      held.push(res)
      if (held.length === PARALLEL)
        for (const waiting of held.splice(0)) waiting.end('HELD')
      return
    }
    if (req.url === '/empty') {
      res.writeHead(204)
      res.end()
      return
    }
    res.writeHead(200, {
      'Content-Type': 'text/plain',
      'Set-Cookie': ['a=1', 'b=2'],
    })
    res.end('PINNED-OK')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = (server.address() as AddressInfo).port
})

afterAll(() => {
  server.close()
})

const LOCAL = [{ address: '127.0.0.1', family: 4 }]

describe('createPinnedFetch', () => {
  it('connects to the address returned by the resolver, never re-resolving the name', async () => {
    const resolve = vi.fn(async () => LOCAL)
    const pinned = createPinnedFetch({ resolve, isPrivate: () => false })

    const response = await pinned(`http://rebind.invalid:${port}/ok`)

    expect(await response.text()).toBe('PINNED-OK')
    expect(resolve).toHaveBeenCalledTimes(1)
  })

  it('refuses to connect when any resolved address is private', async () => {
    const before = seen.length
    const pinned = createPinnedFetch({
      resolve: async () => [
        { address: '93.184.216.34', family: 4 },
        { address: '127.0.0.1', family: 4 },
      ],
    })

    await expect(
      pinned(`http://mixed.invalid:${port}/ok`)
    ).rejects.toMatchObject({ code: 'EUNSAFEADDR' })
    expect(seen).toHaveLength(before)
  })

  it('refuses a loopback answer with the default private-range check', async () => {
    const before = seen.length
    const pinned = createPinnedFetch({ resolve: async () => LOCAL })

    await expect(
      pinned(`http://loop.invalid:${port}/ok`)
    ).rejects.toMatchObject({ code: 'EUNSAFEADDR' })
    expect(seen).toHaveLength(before)
  })

  it('surfaces resolver failures and empty answers as errors', async () => {
    await expect(
      createPinnedFetch({
        resolve: async () => {
          throw Object.assign(new Error('nxdomain'), { code: 'ENOTFOUND' })
        },
      })(`http://gone.invalid:${port}/`)
    ).rejects.toMatchObject({ code: 'ENOTFOUND' })

    await expect(
      createPinnedFetch({ resolve: async () => [] })(
        `http://empty.invalid:${port}/`
      )
    ).rejects.toMatchObject({ code: 'EUNSAFEADDR' })
  })

  it('forces identity encoding and forwards the other request headers', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => LOCAL,
      isPrivate: () => false,
    })

    await pinned(`http://h.invalid:${port}/ok`, {
      headers: {
        Referer: 'https://strm.cx/',
        'Accept-Encoding': 'gzip, deflate, br',
      },
    })

    const last = seen.at(-1)?.headers
    expect(last?.['accept-encoding']).toBe('identity')
    expect(last?.referer).toBe('https://strm.cx/')
  })

  it('returns redirects untouched so the caller can validate every hop', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => LOCAL,
      isPrivate: () => false,
    })

    const response = await pinned(`http://r.invalid:${port}/redirect`)

    expect(response.status).toBe(302)
    expect(response.headers.get('location')).toBe('https://example.com/next')
  })

  it('handles null-body statuses and multi-value headers', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => LOCAL,
      isPrivate: () => false,
    })

    const empty = await pinned(`http://n.invalid:${port}/empty`)
    expect(empty.status).toBe(204)
    expect(empty.body).toBeNull()

    const ok = await pinned(`http://m.invalid:${port}/ok`)
    expect(ok.headers.getSetCookie()).toEqual(['a=1', 'b=2'])
  })

  it('aborts when the signal fires', async () => {
    const controller = new AbortController()
    const pinned = createPinnedFetch({
      resolve: () =>
        new Promise((resolve) => setTimeout(() => resolve(LOCAL), 200)),
      isPrivate: () => false,
    })

    const pending = pinned(`http://slow.invalid:${port}/ok`, {
      signal: controller.signal,
    })
    controller.abort()

    await expect(pending).rejects.toBeDefined()
  })

  it('caches validated public DNS answers across requests within TTL', async () => {
    const resolve = vi.fn(async () => LOCAL)
    const pinned = createPinnedFetch({
      resolve,
      isPrivate: () => false,
      dnsCacheTtlMs: 60_000,
    })

    const r1 = await pinned(`http://cached.invalid:${port}/ok`)
    const r2 = await pinned(`http://cached.invalid:${port}/ok`)

    expect(await r1.text()).toBe('PINNED-OK')
    expect(await r2.text()).toBe('PINNED-OK')
    expect(resolve).toHaveBeenCalledTimes(1)
  })

  it('never queues parallel viewers of one host behind a socket cap', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => LOCAL,
      isPrivate: () => false,
    })

    const responses = await Promise.all(
      Array.from({ length: PARALLEL }, () =>
        pinned(`http://busy.invalid:${port}/hold`)
      )
    )

    expect(responses.every(({ status }) => status === 200)).toBe(true)
  })
})
