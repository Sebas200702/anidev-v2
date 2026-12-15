/**
 * Unit tests for the add-to-queue item builders and list readers.
 *
 * @module domains/player/__tests__/utils/queue-add
 */
import {
  createChapterQueueItem,
  createEpisodeQueueItem,
  fetchMangaChapters,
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
