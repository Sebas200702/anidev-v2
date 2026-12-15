/**
 * Unit tests for the add-to-queue item builders and list readers.
 *
 * @module domains/player/__tests__/utils/queue-add
 */
import {
  createChapterQueueItem,
  createEpisodeQueueItem,
  fetchAnimeEpisodes,
  fetchMangaChapters,
  QUEUE_ADD_LIMIT,
} from '@player/utils/queue-add'
import { describe, expect, it, vi } from 'vitest'

const respond = (body: unknown, ok = true) =>
  Promise.resolve({ ok, json: () => Promise.resolve(body) })

describe('createEpisodeQueueItem', () => {
  it('builds a user episode item keyed like the episode page', () => {
    const item = createEpisodeQueueItem({
      malId: 21,
      number: 7,
      animeTitle: 'One Piece',
      artworkUrl: '/ep7.webp',
    })
    expect(item).toMatchObject({
      uid: 'episode:21:7',
      kind: 'episode',
      resourceId: 'episode:21:7',
      title: 'Episode 7',
      subtitle: 'One Piece',
      artworkUrl: '/ep7.webp',
      origin: 'user',
      context: { kind: 'anime', id: '21' },
      payload: { malId: 21, episodeId: '', number: 7 },
    })
  })
})

describe('createChapterQueueItem', () => {
  it('builds a user chapter item', () => {
    const item = createChapterQueueItem({
      malId: 2,
      chapterId: '118',
      number: 118,
      title: 'Berserk',
      language: 'en',
    })
    expect(item).toMatchObject({
      kind: 'manga',
      resourceId: 'manga:118',
      subtitle: 'Ch. 118',
      origin: 'user',
      payload: { mangaId: '2', chapterId: '118', language: 'en' },
    })
  })
})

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
        (resolve) => pending.push(() => resolve({ ok: true, json: () => Promise.resolve(body) }))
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

describe('fetchMangaChapters', () => {
  it('sorts chapters oldest first and passes the language', async () => {
    const fetcher = vi.fn(() =>
      respond({
        data: {
          chapters: [
            { id: 9, number: 2, language: 'en', title: null },
            { id: 8, number: 1, language: 'en', title: 'Start' },
          ],
        },
      })
    )
    const result = await fetchMangaChapters(2, 'en', fetcher)
    expect(fetcher).toHaveBeenCalledWith('/api/manga/2/chapters?lang=en')
    expect(result).toEqual([
      { id: '8', number: 1, language: 'en', title: 'Start' },
      { id: '9', number: 2, language: 'en' },
    ])
  })

  it('answers undefined on a failed request', async () => {
    const fetcher = vi.fn(() => Promise.reject(new Error('offline')))
    expect(await fetchMangaChapters(2, undefined, fetcher)).toBeUndefined()
  })
})
