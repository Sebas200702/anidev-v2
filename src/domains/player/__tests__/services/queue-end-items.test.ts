/**
 * The queue items a sequel or similar answer stands for keep their metadata.
 *
 * @module domains/player/__tests__/services/queue-end-items
 */
import { toNextItems, toSimilarItems } from '@player/services/queue-end/items'
import { createEpisodeQueueItem } from '@player/utils/queue-add'
import { describe, expect, it } from 'vitest'

const episode = createEpisodeQueueItem({
  malId: 5,
  number: 25,
  animeTitle: 'Shingeki no Kyojin',
})

describe('toNextItems', () => {
  it('gives the first episode its title and thumbnail', () => {
    const [item] = toNextItems(episode, {
      data: {
        item: {
          malId: 25777,
          title: 'Season 2',
          artworkUrl: '/media/anime/25777/poster/large',
          episodeTitle: 'Beast Titan',
          episodeImageUrl: '/media/episode/900/thumbnail',
        },
      },
    })
    expect(item).toMatchObject({
      title: 'Beast Titan',
      subtitle: 'Season 2',
      artworkUrl: '/media/episode/900/thumbnail',
    })
  })

  it('falls back to the poster when the episode has no thumbnail', () => {
    const [item] = toNextItems(episode, {
      data: {
        item: {
          malId: 25777,
          title: 'Season 2',
          artworkUrl: '/media/anime/25777/poster/large',
        },
      },
    })
    expect(item).toMatchObject({
      title: 'Episode 1',
      artworkUrl: '/media/anime/25777/poster/large',
    })
  })
})

describe('toSimilarItems', () => {
  it('keeps the metadata of the similar anime', () => {
    const [item] = toSimilarItems(episode, {
      data: {
        items: [
          {
            malId: 9,
            title: 'Naruto',
            artworkUrl: '/p',
            episodeTitle: 'Homecoming',
            episodeImageUrl: '/t',
          },
        ],
      },
    })
    expect(item).toMatchObject({ title: 'Homecoming', artworkUrl: '/t' })
  })
})
