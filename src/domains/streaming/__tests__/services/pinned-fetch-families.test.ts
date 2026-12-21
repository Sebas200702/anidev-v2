/**
 * Address-family fallback of the pinned transport.
 *
 * @module domains/streaming/__tests__/services/pinned-fetch-families
 * @remarks
 * Hosts with AAAA records but no IPv6 route must not fail a request: every
 * validated address is tried in turn with its own connect budget.
 */
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import {
  preferredFamily,
  rememberFamily,
  resetFamilyMemory,
} from '@streaming/services/upstream-fetch/connect-order'
import { createPinnedFetch } from '@streaming/services/upstream-fetch/pinned-fetch'

let server: Server
let port: number

beforeAll(async () => {
  server = createServer((_req, res) => {
    res.writeHead(200)
    res.end('FAMILY-OK')
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  port = (server.address() as AddressInfo).port
})

afterAll(() => {
  server.close()
})

beforeEach(resetFamilyMemory)

// 2001:db8::/32 is the documentation range: it never connects.
const DEAD_V6 = { address: '2001:db8::1', family: 6 }
const LIVE_V4 = { address: '127.0.0.1', family: 4 }

describe('pinned transport address fallback', () => {
  it('falls through a dead IPv6 address to IPv4 and remembers IPv4', async () => {
    rememberFamily('dual.invalid', 6)
    const pinned = createPinnedFetch({
      resolve: async () => [DEAD_V6, LIVE_V4],
      isPrivate: () => false,
      connectTimeoutMs: 300,
    })

    const response = await pinned(`http://dual.invalid:${port}/`)

    expect(await response.text()).toBe('FAMILY-OK')
    expect(preferredFamily('dual.invalid')).toBe(4)
  })

  it('tries IPv4 first when nothing is remembered', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => [DEAD_V6, LIVE_V4],
      isPrivate: () => false,
      connectTimeoutMs: 5000,
    })
    const started = Date.now()

    const response = await pinned(`http://fresh.invalid:${port}/`)

    expect(response.status).toBe(200)
    expect(Date.now() - started).toBeLessThan(2000)
    expect(preferredFamily('fresh.invalid')).toBe(4)
  })

  it('rejects when every address is private, never connecting', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => [DEAD_V6, { address: '127.0.0.1', family: 4 }],
    })

    await expect(pinned(`http://priv.invalid:${port}/`)).rejects.toMatchObject({
      code: 'EUNSAFEADDR',
    })
  })

  it('fails with the last connect error when no address works', async () => {
    const pinned = createPinnedFetch({
      resolve: async () => [DEAD_V6],
      isPrivate: () => false,
      connectTimeoutMs: 200,
    })

    await expect(pinned(`http://none.invalid:${port}/`)).rejects.toBeDefined()
  })
})
