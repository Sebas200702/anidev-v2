import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchAniListList } from '@user/services/list-import/anilist-client'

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

describe('fetchAniListList edge cases', () => {
  it('keeps the newest duplicate of a media across lists', async () => {
    fetchMock.mockResolvedValue(
      reply([
        {
          entries: [
            entry({
              mediaId: 7,
              media: { idMal: 1 },
              updatedAt: 200,
              score: 9,
            }),
          ],
        },
        {
          entries: [
            entry({
              mediaId: 7,
              media: { idMal: 1 },
              updatedAt: 100,
              score: 4,
            }),
          ],
        },
        {
          entries: [
            entry({ mediaId: 8, media: { idMal: 2 }, updatedAt: 50, score: 1 }),
            entry({ mediaId: 8, media: { idMal: 2 }, updatedAt: 60, score: 2 }),
          ],
        },
      ])
    )
    const { entries } = await fetchAniListList('Kirito', 10)
    expect(entries.map((e) => [e.malId, e.score])).toEqual([
      [1, 9],
      [2, 2],
    ])
  })

  it('treats a missing or zero updatedAt as the oldest possible entry', async () => {
    fetchMock.mockResolvedValue(
      reply([
        {
          entries: [
            entry({ media: { idMal: 1 }, updatedAt: null }),
            entry({ media: { idMal: 2 }, updatedAt: 0 }),
          ],
        },
      ])
    )
    const { entries } = await fetchAniListList('Kirito', 10)
    expect(entries.map((e) => e.updatedAt.getTime())).toEqual([0, 0])
  })

  it('drops entries with an unknown status', async () => {
    fetchMock.mockResolvedValue(
      reply([
        {
          entries: [
            entry({ media: { idMal: 1 }, status: 'WEIRD' }),
            entry({ media: { idMal: 2 } }),
          ],
        },
      ])
    )
    const { entries } = await fetchAniListList('Kirito', 10)
    expect(entries.map((e) => e.malId)).toEqual([2])
  })

  it('refuses redirects and passes an abort signal to fetch', async () => {
    fetchMock.mockResolvedValue(reply([]))
    await fetchAniListList('Kirito', 10)
    const [, init] = fetchMock.mock.calls[0]
    expect(init.redirect).toBe('error')
    expect(init.signal).toBeInstanceOf(AbortSignal)
  })
})
