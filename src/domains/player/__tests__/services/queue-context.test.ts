import { describe, expect, it } from 'vitest'
import type { MediaItem } from '@player/types'
import { run, currentOf, makeItem } from '@player/__tests__/helpers/queue'

const transition = { crossfadeSeconds: 0, autoAdvance: true }
const episode = (
  malId: number,
  number: number,
  origin?: 'auto' | 'user'
): MediaItem => ({
  uid: `ep:${malId}:${number}`,
  kind: 'episode',
  resourceId: `episode:${malId}:${number}`,
  title: `Episode ${number}`,
  transition,
  origin,
  payload: { malId, episodeId: '', number },
})
const chapter = (mangaId: string, id: string, origin?: 'auto'): MediaItem => ({
  uid: `ch:${mangaId}:${id}`,
  kind: 'manga',
  resourceId: `manga:${mangaId}:${id}`,
  title: `Chapter ${id}`,
  transition,
  origin,
  payload: { sourceId: 's', mangaId, chapterId: id, language: 'en' },
})

const seed = (...items: MediaItem[]) =>
  run(items.map((item) => ({ type: 'enqueue', item })))

describe('playNow context purge', () => {
  it('drops the old anime and its auto upcoming when another anime starts', () => {
    const state = run(
      [{ type: 'playNow', item: episode(2, 1) }],
      seed(episode(1, 1), episode(1, 2, 'auto'), episode(1, 3, 'auto'))
    )
    expect(state.order).toEqual(['ep:2:1'])
    expect(currentOf(state)).toBe('ep:2:1')
    expect(Object.keys(state.items)).toEqual(['ep:2:1'])
    expect(state.history).toEqual([])
  })

  it('keeps the auto upcoming of the same anime', () => {
    const state = run(
      [{ type: 'playNow', item: episode(1, 2) }],
      seed(episode(1, 1), episode(1, 2, 'auto'), episode(1, 3, 'auto'))
    )
    expect(currentOf(state)).toBe('ep:1:2')
    expect(state.order).toEqual(['ep:1:1', 'ep:1:2', 'ep:1:3'])
  })

  it('drops auto chapters of a manga when an episode starts', () => {
    const state = run(
      [{ type: 'playNow', item: episode(1, 2) }],
      seed(episode(1, 1), chapter('9', 'a', 'auto'), chapter('9', 'b', 'auto'))
    )
    expect(state.order).toEqual(['ep:1:1', 'ep:1:2'])
  })

  it('keeps user-added items of other kinds and items without origin', () => {
    const state = run(
      [{ type: 'playNow', item: episode(2, 1) }],
      seed(episode(1, 1), makeItem('song'), episode(1, 2, 'auto'))
    )
    expect(state.order).toEqual(['ep:2:1', 'song'])
    expect(currentOf(state)).toBe('ep:2:1')
  })

  it('drops the previous current item of another context', () => {
    const state = run(
      [{ type: 'playNow', item: makeItem('song') }],
      seed(chapter('9', 'a'))
    )
    expect(state.order).toEqual(['song'])
  })

  it('is idempotent', () => {
    const once = run(
      [{ type: 'playNow', item: episode(2, 1) }],
      seed(episode(1, 1), episode(1, 2, 'auto'))
    )
    const twice = run([{ type: 'playNow', item: episode(2, 1) }], once)
    expect(twice).toBe(once)
  })

  it('purges when jumping to an already queued item of another context', () => {
    const state = run(
      [{ type: 'playNow', item: makeItem('song') }],
      seed(episode(1, 1), episode(1, 2, 'auto'), makeItem('song'))
    )
    expect(state.order).toEqual(['song'])
  })
})
