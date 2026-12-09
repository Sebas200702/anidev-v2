import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchMalList } from '@user/services/list-import/mal-client'
import { ImportUserNotFoundError } from '@user/errors'
import { InfraError } from '@shared/errors/infra-error'

const fetchMock = vi.fn()
const BASE = 'https://api.myanimelist.net/v2'

const item = (id: number, overrides: Record<string, unknown> = {}) => ({
  node: { id, title: `Anime ${id}` },
  list_status: {
    status: 'watching',
    score: 7,
    num_episodes_watched: 3,
    updated_at: '2026-01-02T03:04:05+00:00',
    ...overrides,
  },
})

const page = (data: unknown[], next?: string) =>
  new Response(JSON.stringify({ data, paging: next ? { next } : {} }), {
    status: 200,
  })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchMalList', () => {
  it('requests the public list with the client id header', async () => {
    fetchMock.mockResolvedValue(page([item(1)]))
    await fetchMalList('some user', 'client-123', 10)
    const [url, init] = fetchMock.mock.calls[0]
    const parsed = new URL(url)
    expect(`${parsed.origin}${parsed.pathname}`).toBe(
      `${BASE}/users/some%20user/animelist`
    )
    expect(parsed.searchParams.get('fields')).toBe('list_status')
    expect(parsed.searchParams.get('limit')).toBe('1000')
    expect(parsed.searchParams.get('sort')).toBe('list_updated_at')
    expect(parsed.searchParams.get('nsfw')).toBe('true')
    expect(init.headers['X-MAL-CLIENT-ID']).toBe('client-123')
  })

  it('maps entries: score 0 is unscored, timestamps parse', async () => {
    fetchMock.mockResolvedValue(
      page([item(1), item(2, { status: 'plan_to_watch', score: 0 })])
    )
    const { entries, truncated } = await fetchMalList('u', 'c', 10)
    expect(truncated).toBe(false)
    expect(entries).toEqual([
      {
        malId: 1,
        status: 'watching',
        score: 7,
        episodesWatched: 3,
        updatedAt: new Date('2026-01-02T03:04:05Z'),
      },
      {
        malId: 2,
        status: 'plan_to_watch',
        score: null,
        episodesWatched: 3,
        updatedAt: new Date('2026-01-02T03:04:05Z'),
      },
    ])
  })

  it('follows paging.next on the MAL origin until the cap', async () => {
    fetchMock
      .mockResolvedValueOnce(
        page([item(1), item(2)], `${BASE}/users/u/animelist?offset=2`)
      )
      .mockResolvedValueOnce(
        page([item(3), item(4)], `${BASE}/users/u/animelist?offset=4`)
      )
    const { entries, truncated } = await fetchMalList('u', 'c', 3)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toBe(
      `${BASE}/users/u/animelist?offset=2`
    )
    expect(entries.map((e) => e.malId)).toEqual([1, 2, 3])
    expect(truncated).toBe(true)
  })

  it('rejects a paging.next on another origin instead of following it', async () => {
    fetchMock.mockResolvedValueOnce(
      page([item(1)], 'https://evil.example/users/u/animelist?offset=1')
    )
    const error = await fetchMalList('u', 'c', 10).catch((e) => e)
    expect(error).toBeInstanceOf(InfraError)
    expect(error.code).toBe('EXTERNAL_API_ERROR')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('refuses redirects and passes an abort signal to fetch', async () => {
    fetchMock.mockResolvedValue(page([item(1)]))
    await fetchMalList('u', 'c', 10)
    const [, init] = fetchMock.mock.calls[0]
    expect(init.redirect).toBe('error')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })

  it('creates the overall deadline once, however many pages are read', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    fetchMock
      .mockResolvedValueOnce(page([item(1)], `${BASE}/users/u/animelist?o=1`))
      .mockResolvedValueOnce(page([item(2)]))
    await fetchMalList('u', 'c', 10)
    const durations = timeout.mock.calls.map(([ms]) => ms)
    expect(durations.filter((ms) => ms === 25_000)).toHaveLength(1)
    expect(durations.filter((ms) => ms === 10_000)).toHaveLength(2)
    timeout.mockRestore()
  })

  it.each([403, 404])('maps a %s to IMPORT_USER_NOT_FOUND', async (status) => {
    fetchMock.mockResolvedValue(new Response('{}', { status }))
    await expect(fetchMalList('u', 'c', 10)).rejects.toBeInstanceOf(
      ImportUserNotFoundError
    )
  })

  it('maps upstream failures to infra errors', async () => {
    fetchMock.mockResolvedValueOnce(new Response('{}', { status: 503 }))
    await expect(fetchMalList('u', 'c', 10)).rejects.toBeInstanceOf(InfraError)
  })
})
