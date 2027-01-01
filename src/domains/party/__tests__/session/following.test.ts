/**
 * @module domains/party/__tests__/session/following.test
 */
import { fetchFollowing } from '@party/session/following'
import type { MediaItem } from '@player/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createItem } from './support'

const m = vi.hoisted(() => ({
  fetchEpisodesAfter: vi.fn(),
  pickUpcoming: vi.fn(),
  pickChapters: vi.fn(),
  listChapters: vi.fn(),
}))

vi.mock('@player/utils/next-episode', () => ({
  fetchEpisodesAfter: m.fetchEpisodesAfter,
  pickUpcomingEpisodesToEnqueue: m.pickUpcoming,
}))
vi.mock('@player/utils/next-chapter', () => ({
  pickNextChaptersToEnqueue: m.pickChapters,
}))
vi.mock('@player/manga-sources/api', () => ({
  ApiMangaSource: class {
    listReadingOrder = m.listChapters
  },
}))

const episode = (malId: number, number: number) =>
  ({
    uid: `e${malId}-${number}`,
    kind: 'episode',
    payload: { malId, number },
  }) as unknown as MediaItem
const queuedEpisode = (uid: string, malId: number, number: unknown) =>
  createItem(uid, {
    kind: 'episode',
    payload: { malId, number },
  } as never)

beforeEach(() => {
  vi.clearAllMocks()
  m.fetchEpisodesAfter.mockResolvedValue({ episodes: [{ number: 4 }] })
  m.pickUpcoming.mockReturnValue(['next'])
})

describe('fetchFollowing', () => {
  it('asks for episodes after the highest one queued of the same anime', async () => {
    const queued = [
      queuedEpisode('q1', 1, 5),
      queuedEpisode('q2', 1, 3),
      queuedEpisode('q3', 2, 99),
      queuedEpisode('q4', 1, 'x'),
      createItem('t'),
    ]
    await expect(fetchFollowing(episode(1, 2), queued)).resolves.toEqual([
      'next',
    ])
    expect(m.fetchEpisodesAfter).toHaveBeenCalledWith(1, 5)
    expect(m.pickUpcoming).toHaveBeenCalledWith({
      isEnabled: true,
      current: expect.objectContaining({ uid: 'e1-2' }),
      upcoming: [{ number: 4 }],
      order: ['q1', 'q2', 'q3', 'q4', 't'],
    })
  })

  it('starts after the current episode when nothing is queued', async () => {
    await fetchFollowing(episode(7, 2), [])
    expect(m.fetchEpisodesAfter).toHaveBeenCalledWith(7, 2)
  })

  it('lists the chapters of the manga source for manga', async () => {
    m.listChapters.mockResolvedValue(['c1'])
    m.pickChapters.mockReturnValue(['c2'])
    const current = {
      kind: 'manga',
      payload: { mangaId: 'm1', language: 'es' },
    } as unknown as MediaItem
    const queued = [createItem('q', { resourceId: 'chapter:9' })]
    await expect(fetchFollowing(current, queued)).resolves.toEqual(['c2'])
    expect(m.listChapters).toHaveBeenCalledWith('m1', 'es')
    expect(m.pickChapters).toHaveBeenCalledWith({
      current,
      chapters: ['c1'],
      queuedResourceIds: ['chapter:9'],
    })
  })

  it('has nothing following for other kinds', async () => {
    const song = { kind: 'music', payload: {} } as unknown as MediaItem
    await expect(fetchFollowing(song, [])).resolves.toEqual([])
    expect(m.fetchEpisodesAfter).not.toHaveBeenCalled()
  })
})
