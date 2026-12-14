/**
 * The page queue column is painted by the server with content: the current
 * item and the upcoming episodes / chapters the page knows.
 *
 * @module domains/player/__tests__/components/page-queue
 */
import {
  getPageSeedItems,
  renderPageQueue,
} from '@player/components/QueueColumn/page-queue'
import type { EpisodeItem } from '@player/types'
import { createMangaItem } from '@player/utils/manga-item'
import { describe, expect, it } from 'vitest'
import { makeItem } from '../helpers/queue'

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

describe('renderPageQueue', () => {
  it('always paints the current item, even with nothing upcoming', () => {
    const html = renderPageQueue(makeItem('song'), [])
    expect(html).toContain('Now playing')
    expect(html).toContain('data-queue-prerender-row="song"')
    expect(html).not.toContain('Up next')
  })

  it('paints the upcoming rows after the current one', () => {
    const html = renderPageQueue(
      episode,
      getPageSeedItems(episode, upcoming, [])
    )
    expect(html.indexOf('Now playing')).toBeLessThan(
      html.indexOf('Up next · 2')
    )
    expect(html).toContain('Frieren the Slayer')
  })
})
