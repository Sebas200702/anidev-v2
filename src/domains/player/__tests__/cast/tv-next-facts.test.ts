import { nextDetail, watchNextFacts } from '@player/cast/tv-link/next-facts'
import type { MediaItem } from '@player/types'
import { describe, expect, it, vi } from 'vitest'

const item = (malId: number) =>
  ({
    uid: `u${malId}`,
    kind: 'episode',
    title: 'Pilot',
    subtitle: 'Series',
    payload: { malId, number: 3, episodeId: '1' },
  }) as unknown as MediaItem

const answers: Record<string, unknown> = {
  '/api/anime/7/full': {
    score: 8.5,
    year: 2020,
    genres: [{ name: 'Action' }],
    synopsis: 'A story.',
  },
  '/api/anime/7/media?type=clearlogo&limit=1': [{ url: '/logo.png' }],
}

const fetchImpl = (async (url: string) =>
  new Response(JSON.stringify({ data: answers[url] }))) as typeof fetch

describe('what the TV says of the queued item', () => {
  it('says at once what the queue knows, then what the catalog adds', async () => {
    const told = vi.fn()
    watchNextFacts(told)

    expect(nextDetail(item(7), fetchImpl)).toEqual({
      line: 'Episode 3 · Series',
    })
    await vi.waitFor(() => expect(told).toHaveBeenCalled())
    expect(nextDetail(item(7), fetchImpl)).toMatchObject({
      score: 8.5,
      facts: '2020 · Action',
      synopsis: 'A story.',
      logoUrl: '/logo.png',
      posterUrl: '/media/anime/7/poster/large',
    })
  })
})
