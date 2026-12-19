/**
 * The server renders the same queue column as the shell, from the page's
 * item and the upcoming episodes / chapters it knows.
 *
 * @module domains/player/__tests__/components/page-queue
 */
import {
  getPageSeedItems,
  getPageColumnProps,
} from '@player/components/QueueColumn/page-queue'
import type { EpisodeItem } from '@player/types'
import { createMangaItem } from '@player/utils/manga-item'
import { describe, expect, it } from 'vitest'
import { makeItem } from '@player/__tests__/helpers/queue'

const episode = {
  uid: 'episode:52991:7',
  kind: 'episode',
  resourceId: 'episode:52991:7',
  title: 'Sousou no Frieren',
  subtitle: 'Episode 7',
  artworkUrl: '/e7',
  transition: { crossfadeSeconds: 0, autoAdvance: true },
  payload: { malId: 52991, number: 7 },
} as unknown as EpisodeItem

const upcoming = JSON.stringify([
  { n: 8, t: 'Frieren the Slayer', i: '/e8' },
  { n: 9, t: 'Aura the Guillotine' },
])

describe('getPageSeedItems', () => {
  it('builds the upcoming episodes from the page JSON', () => {
    const items = getPageSeedItems(episode, upcoming, [])
    expect(items.map(({ resourceId }) => resourceId)).toEqual([
      'episode:52991:8',
      'episode:52991:9',
    ])
  })

  it('keeps the chapters the manga page already resolved', () => {
    const chapter = createMangaItem({
      malId: 2,
      chapterId: '3',
      chapterNumber: 119,
      language: 'en',
      title: 'Berserk',
    })
    expect(
      getPageSeedItems(episode, upcoming, chapter ? [chapter] : [])
    ).toEqual(chapter ? [chapter] : [])
  })

  it('is empty for a song (its queue lives in the browser)', () => {
    expect(getPageSeedItems(makeItem('song'), undefined, [])).toEqual([])
  })
})

describe('getPageColumnProps', () => {
  it('builds the live column props: the page item playing, the seed next', () => {
    const props = getPageColumnProps(
      episode,
      getPageSeedItems(episode, upcoming, [])
    )
    expect(props.current?.uid).toBe('episode:52991:7')
    expect(props.upcoming.map(({ title }) => title)).toEqual([
      'Frieren the Slayer',
      'Aura the Guillotine',
    ])
    expect(props.history).toEqual([])
  })

  it('shows only the playing item when nothing follows', () => {
    const props = getPageColumnProps(makeItem('song'), [])
    expect(props.current?.uid).toBe('song')
    expect(props.upcoming).toEqual([])
  })
})
