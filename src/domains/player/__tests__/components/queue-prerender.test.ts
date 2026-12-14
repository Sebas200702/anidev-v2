/**
 * The queue is painted from the saved snapshot before the shell hydrates.
 *
 * @module domains/player/__tests__/components/queue-prerender
 */
import {
  renderPagePrerender,
  renderQueuePrerender,
  renderUpcomingItems,
} from '@player/components/QueueColumn/prerender'
import { renderUpcomingRows } from '@player/components/QueueColumn/markup'
import { serializeDockItem } from '@player/utils/dock-item'
import { createMangaItem } from '@player/utils/manga-item'
import { getSeedItems } from '@player/utils/next-chapter'
import { describe, expect, it } from 'vitest'
import { makeItem, run } from '../helpers/queue'

const queueOf = (count: number) =>
  run([
    {
      type: 'enqueueMany',
      items: Array.from({ length: count }, (_, index) => ({
        ...makeItem(`u${index}`),
        title: index === 1 ? '<b>Odd</b> & "title"' : `Song ${index}`,
      })),
    },
  ])

describe('renderQueuePrerender', () => {
  it('renders every upcoming row synchronously', () => {
    const html = renderQueuePrerender(queueOf(101))
    expect(html.match(/data-queue-prerender-row/g)).toHaveLength(100)
    expect(html).toContain('Up next · 100')
  })

  it('escapes titles', () => {
    const html = renderQueuePrerender(queueOf(3))
    expect(html).not.toContain('<b>Odd</b>')
    expect(html).toContain('&lt;b&gt;Odd&lt;/b&gt; &amp; &quot;title&quot;')
  })

  it('renders nothing for an empty queue', () => {
    expect(renderQueuePrerender(queueOf(0))).toBe('')
  })
})

describe('renderPagePrerender (manga seed)', () => {
  const current = createMangaItem({
    malId: 2,
    chapterId: 'c2',
    chapterNumber: 2,
    language: 'en',
    title: 'Berserk',
  })
  const upcoming = JSON.stringify([
    { c: 'c3', n: 3 },
    { c: 'c4', n: 4 },
  ])
  const dock = {
    dataset: { item: serializeDockItem(current), upcoming },
  } as unknown as HTMLElement

  it('paints the page seed when nothing is saved', () => {
    const html = renderPagePrerender(dock, undefined)
    expect(html.match(/data-queue-prerender-row/g)).toHaveLength(2)
    expect(html).toContain('Up next · 2')
  })

  it('paints the page seed when the saved queue follows another item', () => {
    const html = renderPagePrerender(dock, queueOf(2))
    expect(html.match(/data-queue-prerender-row/g)).toHaveLength(2)
  })

  it('keeps the saved queue when it already follows this chapter', () => {
    const saved = run([
      { type: 'enqueue', item: current },
      { type: 'enqueue', item: { ...makeItem('x'), title: 'Kept' } },
    ])
    expect(renderPagePrerender(dock, saved)).toContain('Kept')
  })

  it('renders the same rows on the server', () => {
    const items = getSeedItems(dock.dataset, current)
    expect(renderUpcomingItems(items).match(/<li /g)).toHaveLength(2)
  })
})

describe('renderUpcomingRows artwork', () => {
  it('draws episode and trailer thumbnails 16:9, songs and manga square', () => {
    const html = renderUpcomingRows([
      { uid: 'e', title: 'Like a Fairy Tale', label: 'EP 7', kind: 'episode' },
      { uid: 't', title: 'Trailer', label: 'TRAILER', kind: 'trailer' },
      { uid: 'm', title: 'Idol', label: 'SONG', kind: 'music' },
      { uid: 'c', title: 'Chapter 118', label: 'MANGA', kind: 'manga' },
    ])
    const widths = [...html.matchAll(/h-\[54px\] (w-\S+)/g)].map(
      ([, width]) => width
    )
    expect(widths).toEqual(['w-24', 'w-24', 'w-[54px]', 'w-[54px]'])
  })
})
