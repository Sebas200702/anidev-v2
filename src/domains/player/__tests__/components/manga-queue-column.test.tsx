/**
 * Tests of the manga flavour of the queue column.
 *
 * @module domains/player/__tests__/components/manga-queue-column
 */
import { getQueueRows, QueueColumnView } from '@player/components/QueueColumn'
import { createMangaItem } from '@player/utils/manga-item'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { makeItem, run } from '../helpers/queue'

const chapter = (number: number) =>
  createMangaItem({
    malId: 2,
    chapterId: `c${number}`,
    chapterNumber: number,
    language: 'en',
    title: 'Berserk',
    artworkUrl: `/cover-${number}.jpg`,
  })

const mangaQueue = () =>
  run([{ type: 'enqueueMany', items: [chapter(1), chapter(2), chapter(3)] }])

const actions = new Proxy({}, { get: () => () => {} }) as never

const render = (queue: ReturnType<typeof mangaQueue>) =>
  renderToStaticMarkup(
    <QueueColumnView
      {...getQueueRows(queue)}
      crossfadeSeconds={0}
      actions={actions}
    />
  )

describe('getQueueRows for a manga queue', () => {
  it('titles rows with the chapter and drops the Spanish label', () => {
    const rows = getQueueRows(mangaQueue())
    expect(rows.current?.title).toBe('Berserk · Ch. 1')
    expect(rows.upcoming.map((row) => row.title)).toEqual([
      'Berserk · Ch. 2',
      'Berserk · Ch. 3',
    ])
    expect(rows.upcoming[0]?.label).toBe('MANGA')
  })

  it('exposes the source manga and the next chapter card', () => {
    const rows = getQueueRows(mangaQueue())
    expect(rows.playingFrom).toBe('Berserk')
    expect(rows.upNext).toMatchObject({
      title: 'Berserk · Ch. 2',
      chapterLabel: 'CH. 2',
      artworkUrl: '/cover-2.jpg',
    })
    expect(rows.summary).toBe('3 items')
  })

  it('leaves music queues without manga extras', () => {
    const rows = getQueueRows(run([{ type: 'enqueue', item: makeItem('a') }]))
    expect(rows.playingFrom).toBeUndefined()
    expect(rows.upNext).toBeUndefined()
  })

  it('has no card on the last chapter', () => {
    const queue = run([{ type: 'enqueue', item: chapter(9) }])
    expect(getQueueRows(queue).upNext).toBeUndefined()
  })
})

describe('QueueColumnView for manga', () => {
  it('lists the chapters with the mockup structure', () => {
    const html = render(mangaQueue())
    expect(html).toContain('Up next')
    expect(html).toContain('Playing from')
    expect(html).toContain('Berserk · Ch. 3')
    expect(html).toContain('Now playing')
    expect(html).toContain('Clear')
  })

  it('shows neither the card nor the chip for music', () => {
    const html = render(run([{ type: 'enqueue', item: makeItem('a') }]))
    expect(html).not.toContain('Playing from')
  })
})
