/**
 * Tests for the per-request timing accumulator and its header formatting.
 *
 * @module lib/observability/__tests__/request-timing
 */
import { describe, expect, it } from 'vitest'
import {
  appendServerTiming,
  formatServerTiming,
  getRequestTiming,
  recordTiming,
  runWithRequestTiming,
} from '@lib/observability/request-timing'

describe('request timing accumulator', () => {
  it('has no context outside a request and recording is a no-op', async () => {
    expect(getRequestTiming()).toBeUndefined()
    recordTiming('db', 5)
    expect(getRequestTiming()).toBeUndefined()
  })

  it('accumulates duration and count per metric inside a context', async () => {
    await runWithRequestTiming(async () => {
      recordTiming('db', 10)
      recordTiming('db', 5.5)
      recordTiming('cache', 1)
      const timing = getRequestTiming()
      expect(timing?.db).toEqual({ ms: 15.5, count: 2 })
      expect(timing?.cache.count).toBe(1)
    })
  })

  it('isolates concurrent contexts', async () => {
    const run = (ms: number) =>
      runWithRequestTiming(async () => {
        await Promise.resolve()
        recordTiming('db', ms)
        return getRequestTiming()?.db.ms
      })
    await expect(Promise.all([run(1), run(2)])).resolves.toEqual([1, 2])
  })
})

describe('formatServerTiming', () => {
  it('formats db, cache and app with one decimal', () => {
    const value = formatServerTiming(
      {
        db: { ms: 123.44, count: 7 },
        cache: { ms: 4.1, count: 12 },
        startedAt: 0,
      },
      310.249
    )
    expect(value).toBe(
      'db;dur=123.4;desc="7 queries", cache;dur=4.1;desc="12 ops", app;dur=310.2'
    )
  })

  it('omits db and cache entries with a zero count', () => {
    const value = formatServerTiming(
      { db: { ms: 0, count: 0 }, cache: { ms: 0, count: 0 }, startedAt: 0 },
      2
    )
    expect(value).toBe('app;dur=2.0')
  })

  it('appends to an existing header instead of replacing it', () => {
    expect(appendServerTiming('edge;dur=1', 'app;dur=2.0')).toBe(
      'edge;dur=1, app;dur=2.0'
    )
    expect(appendServerTiming(null, 'app;dur=2.0')).toBe('app;dur=2.0')
  })
})
