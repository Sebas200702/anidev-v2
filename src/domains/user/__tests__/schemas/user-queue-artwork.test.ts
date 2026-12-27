import { describe, expect, it } from 'vitest'
import { queueSnapshotSchema } from '@user/schemas/user-queue-schema'

const snapshot = {
  version: 1,
  position: 0,
  queue: {
    items: { a: { uid: 'a', artworkUrl: '/media/anime/1/poster?r=2' } },
    order: ['a'],
    playOrder: ['a'],
    history: [],
    cursor: 0,
    repeat: 'off',
    shuffle: { enabled: false, seed: 0 },
  },
}

describe('queueSnapshotSchema artwork', () => {
  it('stores the canonical media path', () => {
    const { queue } = queueSnapshotSchema.parse(snapshot)
    expect(queue.items.a?.artworkUrl).toBe('/media/anime/1/poster')
  })
})
