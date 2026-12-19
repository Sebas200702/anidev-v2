/**
 * @module domains/player/__tests__/services/queue-end
 */
import { runQueueEnd } from '@player/services/queue-end'
import { createMangaItem } from '@player/utils/manga-item'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { describe, expect, it, vi } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const setup = (body: unknown = undefined) => {
  const send = vi.fn()
  const fetchJson = vi.fn(async () => body)
  const go = vi.fn()
  const announce = vi.fn()
  return {
    send,
    fetchJson,
    go,
    announce,
    deps: { send, fetchJson, go, announce } as never,
  }
}

const episode = createEpisodeQueueItem({
  malId: 5,
  number: 12,
  animeTitle: 'Bleach',
})
const chapter = createMangaItem({
  malId: 7,
  chapterId: 'c9',
  chapterNumber: 9,
  language: 'es',
  title: 'Berserk',
})

describe('when nothing is left', () => {
  it('stops: nothing is sent', async () => {
    const { send, deps } = setup()
    expect(await runQueueEnd('stop', makeItem('a'), deps)).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })

  it('starts again by going on to the first item', async () => {
    const { send, deps } = setup()
    expect(await runQueueEnd('restart', makeItem('a'), deps)).toBe(true)
    expect(send).toHaveBeenCalledWith({
      type: 'next',
      reason: 'ended',
      wrap: true,
    })
  })

  it('queues similar songs after a song and goes on to the first', async () => {
    const { send, fetchJson, deps } = setup({
      data: { items: [{ musicId: 7, title: 'Gurenge' }] },
    })
    expect(await runQueueEnd('similar', makeItem('a'), deps)).toBe(true)
    expect(fetchJson).toHaveBeenCalledWith(
      '/api/user/queue/similar?kind=music&id=1'
    )
    const [enqueue, next] = send.mock.calls.map(([command]) => command)
    expect(enqueue.type).toBe('enqueueMany')
    expect(enqueue.items[0]).toMatchObject({
      kind: 'music',
      title: 'Gurenge',
      origin: 'auto',
      payload: { musicId: 7 },
    })
    expect(next).toEqual({ type: 'next', reason: 'user' })
  })

  it('queues the first episode of a similar anime after an episode', async () => {
    const { send, fetchJson, deps } = setup({
      data: { items: [{ malId: 9, title: 'Naruto' }] },
    })
    const episode = createEpisodeQueueItem({
      malId: 5,
      number: 12,
      animeTitle: 'Bleach',
    })
    expect(await runQueueEnd('similar', episode, deps)).toBe(true)
    expect(fetchJson).toHaveBeenCalledWith(
      '/api/user/queue/similar?kind=anime&id=5'
    )
    expect(send.mock.calls[0]?.[0].items[0]).toMatchObject({
      kind: 'episode',
      resourceId: 'episode:9:1',
      payload: { malId: 9, number: 1 },
    })
  })

  it('stops when there is nothing similar or the answer fails', async () => {
    const empty = setup({ data: { items: [] } })
    expect(await runQueueEnd('similar', makeItem('a'), empty.deps)).toBe(false)
    expect(empty.send).not.toHaveBeenCalled()
    const failing = setup()
    failing.fetchJson.mockRejectedValue(new Error('offline'))
    expect(await runQueueEnd('similar', makeItem('a'), failing.deps)).toBe(
      false
    )
  })

  it('queues chapter 1 of a similar manga after a chapter, not an episode', async () => {
    const { send, fetchJson, deps } = setup({
      data: { items: [{ malId: 11, title: 'Vagabond' }] },
    })
    expect(await runQueueEnd('similar', chapter, deps)).toBe(true)
    expect(fetchJson).toHaveBeenCalledWith(
      '/api/user/queue/similar?kind=manga&id=7'
    )
    expect(send.mock.calls[0]?.[0].items[0]).toMatchObject({
      kind: 'manga',
      origin: 'auto',
      title: 'Vagabond',
      payload: { mangaId: '11', chapterId: 'n1', language: 'es' },
    })
  })

  describe('next season', () => {
    it('announces the sequel of an anime instead of queuing it', async () => {
      const { send, fetchJson, announce, deps } = setup({
        data: { item: { malId: 9253, title: 'Season 2' } },
      })
      expect(await runQueueEnd('next', episode, deps)).toBe(true)
      expect(fetchJson).toHaveBeenCalledWith(
        '/api/user/queue/next?kind=anime&id=5'
      )
      expect(send).not.toHaveBeenCalled()
      const notice = announce.mock.calls[0]?.[0]
      expect(notice).toMatchObject({ kind: 'episode', title: 'Season 2' })
      expect(notice.items[0]).toMatchObject({
        kind: 'episode',
        payload: { malId: 9253, number: 1 },
      })
    })

    it('announces chapter 1 of the sequel of a manga', async () => {
      const { send, fetchJson, announce, deps } = setup({
        data: { item: { malId: 12, title: 'Berserk 2' } },
      })
      expect(await runQueueEnd('next', chapter, deps)).toBe(true)
      expect(fetchJson).toHaveBeenCalledWith(
        '/api/user/queue/next?kind=manga&id=7'
      )
      expect(send).not.toHaveBeenCalled()
      const notice = announce.mock.calls[0]?.[0]
      expect(notice).toMatchObject({ kind: 'manga', title: 'Berserk 2' })
      expect(notice.items[0]).toMatchObject({
        kind: 'manga',
        payload: { mangaId: '12', chapterId: 'n1', language: 'es' },
      })
    })

    it('plays something similar when there is no sequel', async () => {
      const { fetchJson, send, deps } = setup()
      fetchJson
        .mockResolvedValueOnce({ data: { item: null } })
        .mockResolvedValueOnce({
          data: { items: [{ malId: 9, title: 'Naruto' }] },
        })
      expect(await runQueueEnd('next', episode, deps)).toBe(true)
      expect(fetchJson).toHaveBeenLastCalledWith(
        '/api/user/queue/similar?kind=anime&id=5'
      )
      expect(send.mock.calls[0]?.[0].items[0].payload.malId).toBe(9)
    })

    it('plays something similar after a song: it has no season', async () => {
      const { fetchJson, deps } = setup({
        data: { items: [{ musicId: 7, title: 'Gurenge' }] },
      })
      expect(await runQueueEnd('next', makeItem('a'), deps)).toBe(true)
      expect(fetchJson).toHaveBeenCalledTimes(1)
      expect(fetchJson).toHaveBeenCalledWith(
        '/api/user/queue/similar?kind=music&id=1'
      )
    })
  })

  describe('exit', () => {
    it('closes the player and opens the page of the anime', async () => {
      const { send, go, deps } = setup()
      expect(await runQueueEnd('exit', episode, deps)).toBe(true)
      expect(send).toHaveBeenCalledWith({ type: 'clear' })
      expect(go).toHaveBeenCalledWith('/anime/5/bleach')
    })

    it('closes the player and opens the page of the manga', async () => {
      const { send, go, deps } = setup()
      expect(await runQueueEnd('exit', chapter, deps)).toBe(true)
      expect(send).toHaveBeenCalledWith({ type: 'clear' })
      expect(go).toHaveBeenCalledWith('/manga/7/berserk')
    })

    it('only closes the player after a song', async () => {
      const { send, go, deps } = setup()
      expect(await runQueueEnd('exit', makeItem('a'), deps)).toBe(true)
      expect(send).toHaveBeenCalledWith({ type: 'clear' })
      expect(go).not.toHaveBeenCalled()
    })
  })
})
