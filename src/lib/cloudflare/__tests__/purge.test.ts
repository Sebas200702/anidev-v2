import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const env = vi.hoisted(() => ({
  CLOUDFLARE_ZONE_ID: 'zone' as string | undefined,
  CLOUDFLARE_PURGE_TOKEN: 'secret-token' as string | undefined,
}))
const warn = vi.hoisted(() => vi.fn())
vi.mock('@config/env', () => ({ env }))
vi.mock('@utils/logger-util', () => ({ logger: { warn } }))

const { purgeUrls } = await import('@lib/cloudflare/purge')

const fetchMock = vi.fn()
const answer = (success: boolean, status = 200) =>
  Response.json({ success }, { status })

beforeEach(() => {
  env.CLOUDFLARE_ZONE_ID = 'zone'
  env.CLOUDFLARE_PURGE_TOKEN = 'secret-token'
  fetchMock.mockReset().mockImplementation(async () => answer(true))
  warn.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => vi.unstubAllGlobals())

describe('purgeUrls', () => {
  it('sends only the files, never everything or tags', async () => {
    expect(await purgeUrls(['https://a.test/x'])).toBe('purged')
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe(
      'https://api.cloudflare.com/client/v4/zones/zone/purge_cache'
    )
    expect(init.method).toBe('POST')
    expect(init.headers.Authorization).toBe('Bearer secret-token')
    expect(JSON.parse(init.body)).toEqual({ files: ['https://a.test/x'] })
  })

  it('splits by the limit of 100 URLs per call', async () => {
    await purgeUrls(Array.from({ length: 101 }, (_, i) => `https://a.t/${i}`))
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).files).toHaveLength(1)
  })

  it.each(['CLOUDFLARE_ZONE_ID', 'CLOUDFLARE_PURGE_TOKEN'] as const)(
    'does nothing without %s',
    async (key) => {
      env[key] = undefined
      expect(await purgeUrls(['https://a.test/x'])).toBe('skipped')
      expect(fetchMock).not.toHaveBeenCalled()
    }
  )

  it.each([
    ['a refusal', async () => answer(false)],
    ['an HTTP error', async () => answer(true, 403)],
    [
      'a network error',
      async () => {
        throw new Error('boom')
      },
    ],
  ])('reports %s without logging the token', async (_, reply) => {
    fetchMock.mockImplementation(reply)
    expect(await purgeUrls(['https://a.test/x'])).toBe('failed')
    expect(warn).toHaveBeenCalledOnce()
    expect(JSON.stringify(warn.mock.calls)).not.toContain('secret-token')
  })
})
