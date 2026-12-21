import { describe, expect, it } from 'vitest'
import { fetchAniListList } from '@user/services/list-import/anilist-client'
import { entry, reply } from '@user/__tests__/helpers/anilist-fixtures'
import { installFetchMock } from '@user/__tests__/helpers/fetch-mock'

const fetchMock = installFetchMock()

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
