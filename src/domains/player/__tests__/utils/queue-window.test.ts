/**
 * Unit tests for the paginated auto-queue rule.
 *
 * @module domains/player/__tests__/utils/queue-window
 */
import {
  countAutoUpcoming,
  getQueueRemaining,
  isTopUpDue,
  setQueueRemaining,
} from '@player/utils/queue-window'
import type { EpisodeItem, QueueState } from '@player/types'
import { describe, expect, it } from 'vitest'

const episode = (malId: number, number: number, origin?: 'auto' | 'user') =>
  ({
    uid: `episode:${malId}:${number}`,
    kind: 'episode',
    resourceId: `episode:${malId}:${number}`,
    title: `E${number}`,
    transition: { crossfadeSeconds: 0, autoAdvance: false },
    context: { kind: 'anime', id: String(malId) },
    payload: { malId, episodeId: '', number },
    origin,
  }) as EpisodeItem

const queueOf = (items: EpisodeItem[], cursor = 0): QueueState =>
  ({
    items: Object.fromEntries(items.map((item) => [item.uid, item])),
    order: items.map((item) => item.uid),
    playOrder: items.map((item) => item.uid),
    cursor,
  }) as QueueState

describe('countAutoUpcoming', () => {
  it('counts only the auto items of the current context after the cursor', () => {
    const current = episode(1, 1)
    const queue = queueOf([
      current,
      episode(1, 2, 'auto'),
      episode(1, 3, 'user'),
      episode(2, 1, 'auto'),
      episode(1, 4, 'auto'),
    ])
    expect(countAutoUpcoming(queue, current)).toBe(2)
  })

  it('is 0 without a current item', () => {
    expect(countAutoUpcoming(queueOf([]), undefined)).toBe(0)
  })
})

describe('isTopUpDue', () => {
  it('is due at or below the low-water mark', () => {
    expect(isTopUpDue(21)).toBe(false)
    expect(isTopUpDue(20)).toBe(true)
    expect(isTopUpDue(0)).toBe(true)
  })
})

describe('queue remaining store', () => {
  it('stores and clears the count per context', () => {
    setQueueRemaining('anime:9', 40)
    expect(getQueueRemaining('anime:9')).toBe(40)
    setQueueRemaining('anime:9', 0)
    expect(getQueueRemaining('anime:9')).toBe(0)
    expect(getQueueRemaining(undefined)).toBe(0)
  })
})
