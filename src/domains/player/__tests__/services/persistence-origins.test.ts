import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  readQueueSnapshot,
  writeQueueSnapshot,
} from '@player/services/persistence'
import { QUEUE_STORAGE_KEY } from '@player/constants'
import { migrateLegacyOrigins } from '@player/services/persistence/origins'
import { queueOf, run } from '../helpers/queue'
import type { MediaItem } from '@player/types'

const createStorage = () => {
  const data = new Map<string, string>()
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}
const transition = { crossfadeSeconds: 0, autoAdvance: true }
const legacy = (uid: string, kind: 'episode' | 'manga', malId = 1) =>
  ({
    uid,
    kind,
    resourceId: `${kind}:${uid}`,
    title: uid,
    transition,
    payload:
      kind === 'episode'
        ? { malId, episodeId: '', number: 1 }
        : {
            sourceId: 's',
            mangaId: String(malId),
            chapterId: uid,
            language: 'en',
          },
  }) as MediaItem

const store = (items: MediaItem[], cursor = 0) => {
  const queue = run(
    items.map((item) => ({ type: 'enqueue' as const, item })),
    queueOf()
  )
  sessionStorage.setItem(
    QUEUE_STORAGE_KEY,
    JSON.stringify({ version: 1, queue: { ...queue, cursor }, position: 0 })
  )
}
const order = () => readQueueSnapshot()?.queue.order

describe('queue snapshot origins', () => {
  beforeEach(() => vi.stubGlobal('sessionStorage', createStorage()))
  afterEach(() => vi.unstubAllGlobals())

  it('keeps user-possible items of the current context (no stamp)', () => {
    store([legacy('cur', 'episode'), legacy('next', 'episode')])
    const { items } = readQueueSnapshot()?.queue ?? {
      items: {} as Record<string, MediaItem>,
    }
    expect(items.next.origin).toBeUndefined()
    expect(order()).toEqual(['cur', 'next'])
  })

  it('drops leftovers foreign to both the current item and the page', () => {
    store([
      legacy('cur', 'episode', 1),
      legacy('old', 'episode', 5),
      legacy('ch', 'manga', 9),
      legacy('same', 'episode', 1),
    ])
    expect(order()).toEqual(['cur', 'same'])
  })

  it('keeps items of the page context even when foreign to the current one', () => {
    store([legacy('cur', 'episode', 1), legacy('page', 'episode', 2)])
    const parsed = JSON.parse(sessionStorage.getItem(QUEUE_STORAGE_KEY) ?? '')
    const migrated = migrateLegacyOrigins(parsed, legacy('dock', 'episode', 2))
    expect(migrated.queue.order).toEqual(['cur', 'page'])
    expect(migrateLegacyOrigins(parsed).queue.order).toEqual(['cur'])
  })

  it('trusts the origins of a snapshot written by this version', () => {
    writeQueueSnapshot(queueOf('a', 'b'), 0)
    const { items } = readQueueSnapshot()?.queue ?? {
      items: {} as Record<string, MediaItem>,
    }
    expect(items.b.origin).toBeUndefined()
  })
})
