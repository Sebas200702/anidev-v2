/**
 * Unit tests for the queue column's row mapping and index translation.
 *
 * @module domains/player/__tests__/components/queue-rows
 */
import { getQueueRows, toQueueIndex } from '@player/components/QueueColumn'
import { run } from '@player/__tests__/helpers/queue'
import { makeItem } from '@player/__tests__/helpers/queue'
import { describe, expect, it } from 'vitest'

const manga = { ...makeItem('m'), kind: 'manga' } as never

describe('getQueueRows flags', () => {
  it('offers the crossfade only when the queue holds music', () => {
    const music = run([{ type: 'enqueue', item: makeItem('a') }])
    const onlyManga = run([{ type: 'enqueue', item: manga }])
    expect(getQueueRows(music).canCrossfade).toBe(true)
    expect(getQueueRows(onlyManga).canCrossfade).toBe(false)
    expect(getQueueRows(run([])).canCrossfade).toBe(false)
  })

  it('reports shuffle and repeat', () => {
    const queue = run([
      { type: 'enqueue', item: makeItem('a') },
      { type: 'setShuffle', enabled: true, seed: 3 },
      { type: 'setRepeat', mode: 'one' },
    ])
    const rows = getQueueRows(queue)
    expect(rows.isShuffle).toBe(true)
    expect(rows.repeat).toBe('one')
  })
})

describe('toQueueIndex', () => {
  it('maps an index among the upcoming rows to a play-order index', () => {
    const queue = run([
      { type: 'enqueue', item: makeItem('a') },
      { type: 'enqueue', item: makeItem('b') },
      { type: 'enqueue', item: makeItem('c') },
      { type: 'jumpTo', uid: 'b' },
    ])
    expect(toQueueIndex(queue, 0)).toBe(2)
  })
})

describe('getQueueRows labels and kinds', () => {
  it('writes the kind and duration of an episode, in English', () => {
    const episode = {
      ...makeItem('e'),
      kind: 'episode',
      payload: { number: 2 },
      durationSeconds: 1440,
    } as never
    const { current: row } = getQueueRows(
      run([{ type: 'enqueue', item: episode }])
    )
    expect(row?.label).toBe('EP 2 · 24 MIN')
    expect(row?.kind).toBe('episode')
  })

  it('names songs with their artist and keeps the music kind', () => {
    const song = { ...makeItem('s'), subtitle: 'YOASOBI' } as never
    const { current } = getQueueRows(run([{ type: 'enqueue', item: song }]))
    expect(current?.label).toBe('SONG · YOASOBI')
    expect(current?.kind).toBe('music')
  })
})
