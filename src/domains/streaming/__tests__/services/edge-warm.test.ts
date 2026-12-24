/**
 * Unit tests for the edge-warm service.
 *
 * @module domains/streaming/__tests__/services/edge-warm
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@config/env', () => ({
  env: {
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    APP_BASE_URL: 'https://site.test',
  },
}))
const { get, set } = vi.hoisted(() => ({ get: vi.fn(), set: vi.fn() }))
vi.mock('@lib/cache/client', () => ({ redis: { get, set } }))

const { edgeWarmService } = await import('@streaming/services/edge-warm')

const expiry = () => String(Math.floor(Date.now() / 1000) + 3 * 86_400)
const request = (sourceId = '9.sun.sub') => ({
  sourceId,
  expiry: expiry(),
  path: `/api/stream/${sourceId}/x/y/full`,
})

const flush = () => new Promise((resolve) => setTimeout(resolve, 10))
const flagWrites = () =>
  set.mock.calls.filter(([key]) => String(key).startsWith('edge-warm:'))

const fetchMock = vi.fn()
beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockReset()
  get.mockReset()
  set.mockReset()
  set.mockResolvedValue('OK')
})
afterEach(() => vi.unstubAllGlobals())

describe('edgeWarmService.startWarm', () => {
  it('fetches the full URL through the public origin and marks warm on a complete 200', async () => {
    fetchMock.mockResolvedValue(
      new Response('12345', { status: 200, headers: { 'Content-Length': '5' } })
    )
    const req = request()
    edgeWarmService.startWarm(req)
    await flush()
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://site.test${req.path}`
    )
    const [, , mode, ttl] = flagWrites()[0]
    expect(mode).toBe('EX')
    expect(ttl).toBeLessThanOrEqual(82_800)
  })

  it('marks a file that must be cached only when the CDN proves it', async () => {
    const whole = () =>
      new Response('12345', { headers: { 'Content-Length': '5' } })
    const probe = (status: string) =>
      new Response('1', { headers: { 'cf-cache-status': status } })
    for (const [status, writes] of [
      ['BYPASS', 0],
      ['HIT', 1],
    ] as const) {
      fetchMock
        .mockResolvedValueOnce(whole())
        .mockResolvedValueOnce(probe(status))
      edgeWarmService.startWarm({ ...request(status), mustBeCached: true })
      await flush()
      expect(flagWrites()).toHaveLength(writes)
    }
  })

  it('does not mark warm on a truncated body', async () => {
    fetchMock.mockResolvedValue(
      new Response('123', { status: 200, headers: { 'Content-Length': '5' } })
    )
    edgeWarmService.startWarm(request())
    await flush()
    expect(flagWrites()).toHaveLength(0)
  })

  it('does not mark warm on a 206 or on a fetch failure', async () => {
    fetchMock.mockResolvedValueOnce(new Response('12', { status: 206 }))
    edgeWarmService.startWarm(request('1.a.sub'))
    await flush()
    fetchMock.mockRejectedValueOnce(new Error('boom'))
    edgeWarmService.startWarm(request('2.a.sub'))
    await flush()
    expect(flagWrites()).toHaveLength(0)
  })

  it('does nothing when another instance holds the lock', async () => {
    set.mockResolvedValue(null)
    edgeWarmService.startWarm(request())
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('caps concurrent warms per process at 2', async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    fetchMock.mockImplementation(async () => {
      await gate
      return new Response('1', {
        status: 200,
        headers: { 'Content-Length': '1' },
      })
    })
    for (const id of ['1.a.sub', '2.a.sub', '3.a.sub']) {
      edgeWarmService.startWarm(request(id))
    }
    await flush()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    release()
    await flush()
  })

  it('never throws when the lock store fails', async () => {
    set.mockRejectedValue(new Error('down'))
    expect(() => edgeWarmService.startWarm(request())).not.toThrow()
    await flush()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('edgeWarmService.isWarm', () => {
  it('reads the flag and fails safe to false', async () => {
    get.mockResolvedValueOnce('1')
    expect(await edgeWarmService.isWarm('9.sun.sub', '1')).toBe(true)
    get.mockRejectedValueOnce(new Error('down'))
    expect(await edgeWarmService.isWarm('9.sun.sub', '1')).toBe(false)
  })
})
