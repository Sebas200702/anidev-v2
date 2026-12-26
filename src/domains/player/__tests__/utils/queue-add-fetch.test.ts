/**
 * Unit tests for the picker's episode reader: page 1, then the rest together.
 *
 * @module domains/player/__tests__/utils/queue-add-fetch
 */
import { fetchAnimeEpisodes, QUEUE_ADD_LIMIT } from '@player/utils/queue-add'
import { describe, expect, it, vi } from 'vitest'

const respond = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) })

describe('fetchAnimeEpisodes', () => {
  it('reads every page in order and stops at the last one', async () => {
    const fetcher = vi.fn((url: string) => {
      const page = Number(new URL(url, 'http://x').searchParams.get('page'))
      const data =
        page === 1
          ? [{ number: 1, title: 'Romance Dawn' }, { number: 2 }]
          : [{ number: 3, imageUrl: '/3.webp' }]
      return respond({ data, meta: { total: 101, hasNext: page === 1 } })
    })
    const result = await fetchAnimeEpisodes(21, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(result).toEqual({
      total: 101,
      episodes: [
        { number: 1, title: 'Romance Dawn' },
        { number: 2 },
        { number: 3, imageUrl: '/3.webp' },
      ],
    })
  })

  it(`keeps at most ${QUEUE_ADD_LIMIT} episodes`, async () => {
    const fetcher = vi.fn((url: string) => {
      const page = Number(new URL(url, 'http://x').searchParams.get('page'))
      const data = Array.from({ length: 100 }, (_, i) => ({
        number: (page - 1) * 100 + i + 1,
      }))
      return respond({ data, meta: { total: 1100, hasNext: true } })
    })
    const result = await fetchAnimeEpisodes(21, fetcher)
    expect(result?.total).toBe(1100)
    expect(result?.episodes).toHaveLength(QUEUE_ADD_LIMIT)
    expect(fetcher).toHaveBeenCalledTimes(QUEUE_ADD_LIMIT / 100)
  })

  it('asks for the remaining pages together once page 1 gives the total', async () => {
    const pending: (() => void)[] = []
    const fetcher = vi.fn((url: string) => {
      const page = Number(new URL(url, 'http://x').searchParams.get('page'))
      const body = {
        data: [{ number: page }],
        meta: { total: 350, hasNext: page < 4 },
      }
      if (page === 1) return respond(body)
      return new Promise<{ ok: boolean; json: () => Promise<unknown> }>(
        (resolve) =>
          pending.push(() =>
            resolve({ ok: true, json: () => Promise.resolve(body) })
          )
      )
    })
    const result = fetchAnimeEpisodes(21, fetcher)
    await vi.waitFor(() => expect(fetcher).toHaveBeenCalledTimes(4))
    for (const release of pending) release()
    expect((await result)?.episodes.map(({ number }) => number)).toEqual([
      1, 2, 3, 4,
    ])
  })

  it('keeps the pages that loaded when a later page fails', async () => {
    const fetcher = vi.fn((url: string) => {
      const page = Number(new URL(url, 'http://x').searchParams.get('page'))
      if (page === 2) return respond({}, false)
      return respond({ data: [{ number: page }], meta: { total: 300 } })
    })
    expect((await fetchAnimeEpisodes(21, fetcher))?.episodes).toEqual([
      { number: 1 },
      { number: 3 },
    ])
  })

  it('answers undefined when the first page fails', async () => {
    const fetcher = vi.fn(() => respond({}, false))
    expect(await fetchAnimeEpisodes(21, fetcher)).toBeUndefined()
  })
})

describe('fetchAnimeEpisodes with unreleased episodes', () => {
  it('leaves them out of the picker', async () => {
    const release = (airsAt: string | null) => ({
      airsAt,
      isEstimated: false,
      isDayKnown: true,
    })
    const data = [
      { number: 1, release: null },
      { number: 2, release: release('2020-01-01T00:00:00Z') },
      { number: 3, release: release(null) },
    ]
    const found = await fetchAnimeEpisodes(1, async () => ({
      ok: true,
      json: async () => ({ data, meta: { total: 3 } }),
    }))
    expect(found?.episodes.map(({ number }) => number)).toEqual([1, 2])
    expect(found?.total).toBe(2)
  })
})
