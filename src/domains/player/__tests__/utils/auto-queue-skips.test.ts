/**
 * What the viewer removed stays out of the automatic queue.
 *
 * @module domains/player/__tests__/utils/auto-queue-skips
 */
import {
  autoQueueSkips,
  haltAutoQueue,
  isAutoQueueHalted,
  skipInAutoQueue,
} from '@player/utils/auto-queue-skips'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('auto queue skips', () => {
  it('remembers both ids of what was removed, once', () => {
    skipInAutoQueue({ uid: 'u1', resourceId: 'episode:1' })
    skipInAutoQueue({ uid: 'u1', resourceId: 'episode:1' })
    expect(autoQueueSkips()).toEqual(['u1', 'episode:1'])
  })

  it('halts only behind the item that was playing', () => {
    haltAutoQueue('u1')
    expect(isAutoQueueHalted('u1')).toBe(true)
    expect(isAutoQueueHalted('u2')).toBe(false)
    expect(isAutoQueueHalted(undefined)).toBe(false)
  })

  it('forgets quietly when storage is blocked or broken', () => {
    vi.stubGlobal('sessionStorage', {
      getItem: () => '{broken',
      setItem: () => {
        throw new Error('blocked')
      },
    })
    expect(() => haltAutoQueue('u1')).not.toThrow()
    expect(autoQueueSkips()).toEqual([])
  })
})
