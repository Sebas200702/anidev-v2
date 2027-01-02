import { describe, expect, it } from 'vitest'

import { queuedNext } from '@player/utils/queued-next'
import type { QueueState } from '@player/types'

const manga = (uid: string, mangaId: string, subtitle: string) => ({
  uid,
  kind: 'manga',
  title: 'Frieren',
  subtitle,
  payload: { mangaId },
})
const queueOf = (...list: Array<{ uid: string }>) =>
  ({
    items: Object.fromEntries(list.map((item) => [item.uid, item])),
    playOrder: list.map((item) => item.uid),
    cursor: 0,
    history: [],
    repeat: 'off',
  }) as unknown as QueueState

describe('what the queue plays after a chapter', () => {
  it('is nothing on an empty queue', () => {
    expect(queuedNext(queueOf(manga('a', '1', 'Chapter 1')))).toBeUndefined()
  })

  it('is named by its chapter within the same manga', () => {
    const queue = queueOf(
      manga('a', '1', 'Chapter 1'),
      manga('b', '1', 'Chapter 2')
    )

    expect(queuedNext(queue)).toBe('Chapter 2')
  })

  it('is named in full when it is something else', () => {
    const song = {
      uid: 'b',
      kind: 'music',
      title: 'Yuusha',
      subtitle: 'YOASOBI',
    }

    expect(queuedNext(queueOf(manga('a', '1', 'Chapter 1'), song))).toBe(
      'Yuusha · YOASOBI'
    )
  })
})
