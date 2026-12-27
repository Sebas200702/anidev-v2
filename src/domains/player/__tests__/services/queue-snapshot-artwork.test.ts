import { describe, expect, it } from 'vitest'
import { createSnapshot } from '@player/services/persistence/snapshot'

describe('createSnapshot artwork', () => {
  it('keeps the canonical media path and leaves the live queue alone', () => {
    const items = { a: { uid: 'a', artworkUrl: '/media/anime/1/poster?r=2' } }
    const queue = { items } as unknown as Parameters<typeof createSnapshot>[0]
    const stored = createSnapshot(queue, 3)
    expect(stored.queue.items.a?.artworkUrl).toBe('/media/anime/1/poster')
    expect(items.a.artworkUrl).toBe('/media/anime/1/poster?r=2')
  })
})
