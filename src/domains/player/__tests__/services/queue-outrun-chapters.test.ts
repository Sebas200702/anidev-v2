/**
 * Jumping to another chapter never leaves the chapters of the last one next.
 *
 * @module domains/player/__tests__/services/queue-outrun-chapters
 */
import { markAuto } from '@player/services/queue'
import { enqueue, enqueueMany, playNow } from '@player/services/queue/editing'
import { createQueueState } from '@player/services/queue/helpers'
import { createMangaItem } from '@player/utils/manga-item'
import { describe, expect, it } from 'vitest'

const chapter = (number: number) =>
  createMangaItem({
    malId: 1,
    chapterId: String(number),
    chapterNumber: number,
    language: 'es',
    title: 'Manga',
  })

const start = () => {
  const reading = playNow(createQueueState(), chapter(71))
  const lined = enqueueMany(
    reading,
    [72, 73].map((number) => markAuto(chapter(number)))
  )
  return enqueue(lined, chapter(90))
}
const numbers = (state: ReturnType<typeof start>) =>
  state.playOrder.map((uid) => state.items[uid]?.subtitle)

describe('playNow on another chapter of the same manga', () => {
  it('drops the chapters lined up after the last one, keeps the added ones', () => {
    expect(numbers(playNow(start(), chapter(27)))).toEqual([
      'Ch. 71',
      'Ch. 27',
      'Ch. 90',
    ])
  })

  it('keeps the line when the chapter was in it', () => {
    expect(numbers(playNow(start(), chapter(73)))).toContain('Ch. 72')
  })
})
