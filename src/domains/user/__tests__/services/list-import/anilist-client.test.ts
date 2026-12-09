import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAniListList } from '@user/services/list-import/anilist-client'
import { ImportUserNotFoundError } from '@user/errors'
import { InfraError } from '@shared/errors/infra-error'

const fetchMock = vi.fn()

const entry = (overrides: Record<string, unknown> = {}) => ({
  status: 'CURRENT',
  score: 8.5,
  progress: 12,
  updatedAt: 1_700_000_000,
  media: { idMal: 1 },
  ...overrides,
})

const reply = (lists: unknown[], status = 200) =>
  new Response(JSON.stringify({ data: { MediaListCollection: { lists } } }), {
    status,
    headers: { 'content-type': 'application/json' },
  })

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('fetchAniListList', () => {
  it('posts the MediaListCollection query for the username', async () => {
    fetchMock.mockResolvedValue(reply([{ entries: [entry()] }]))
    await fetchAniListList('Kirito', 10)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://graphql.anilist.co')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body)
    expect(body.variables).toEqual({ userName: 'Kirito' })
    expect(body.query).toContain('MediaListCollection')
    expect(body.query).toContain('POINT_10_DECIMAL')
  })

  it('maps statuses, scores, progress and timestamps', async () => {
    fetchMock.mockResolvedValue(
      reply([
        {
          entries: [
            entry({ media: { idMal: 1 }, status: 'CURRENT' }),
            entry({ media: { idMal: 2 }, status: 'REPEATING', score: 0 }),
            entry({ media: { idMal: 3 }, status: 'COMPLETED', score: 0.5 }),
            entry({ media: { idMal: 4 }, status: 'PLANNING', progress: 0 }),
            entry({ media: { idMal: 5 }, status: 'PAUSED' }),
            entry({ media: { idMal: 6 }, status: 'DROPPED' }),
          ],
        },
      ])
    )
    const { entries, truncated } = await fetchAniListList('Kirito', 10)
    expect(truncated).toBe(false)
    expect(entries.map((e) => [e.malId, e.status, e.score])).toEqual([
      [1, 'watching', 8.5],
      [2, 'watching', null],
      [3, 'completed', 1],
      [4, 'plan_to_watch', 8.5],
      [5, 'on_hold', 8.5],
      [6, 'dropped', 8.5],
    ])
    expect(entries[3].episodesWatched).toBe(0)
    expect(entries[0].updatedAt).toEqual(new Date(1_700_000_000 * 1000))
  })

  it('dedupes entries repeated in custom lists and keeps unmatched ids', async () => {
    fetchMock.mockResolvedValue(
      reply([
        { entries: [entry({ media: { idMal: 1 } })] },
        { entries: [entry({ media: { idMal: 1 } })] },
        { entries: [entry({ media: { idMal: null } })] },
      ])
    )
    const { entries } = await fetchAniListList('Kirito', 10)
    expect(entries.map((e) => e.malId)).toEqual([1, null])
  })

  it('keeps the most recently updated entries over the cap', async () => {
    fetchMock.mockResolvedValue(
      reply([
        {
          entries: [
            entry({ media: { idMal: 1 }, updatedAt: 100 }),
            entry({ media: { idMal: 2 }, updatedAt: 300 }),
            entry({ media: { idMal: 3 }, updatedAt: 200 }),
          ],
        },
      ])
    )
    const { entries, truncated } = await fetchAniListList('Kirito', 2)
    expect(truncated).toBe(true)
    expect(entries.map((e) => e.malId)).toEqual([2, 3])
  })

  it.each([403, 404])(
    'maps a %s (unknown or private user) to IMPORT_USER_NOT_FOUND',
    async (status) => {
      fetchMock.mockResolvedValue(new Response('{}', { status }))
      await expect(fetchAniListList('ghost', 10)).rejects.toBeInstanceOf(
        ImportUserNotFoundError
      )
    }
  )

  it.each([429, 500])(
    'maps a %s to an EXTERNAL_API_ERROR infra error',
    async (status) => {
      fetchMock.mockResolvedValue(new Response('{}', { status }))
      const error = await fetchAniListList('Kirito', 10).catch((e) => e)
      expect(error).toBeInstanceOf(InfraError)
      expect(error.code).toBe('EXTERNAL_API_ERROR')
    }
  )

  it('maps network failures and malformed bodies to infra errors', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('fetch failed'))
    await expect(fetchAniListList('Kirito', 10)).rejects.toBeInstanceOf(
      InfraError
    )
    fetchMock.mockResolvedValueOnce(new Response('<html>', { status: 200 }))
    await expect(fetchAniListList('Kirito', 10)).rejects.toBeInstanceOf(
      InfraError
    )
  })
})
