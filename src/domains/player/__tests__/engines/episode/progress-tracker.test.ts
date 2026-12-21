/**
 * Unit tests for watch-progress synchronization helper.
 *
 * @module domains/player/__tests__/engines/episode
 */
import { describe, expect, it, vi } from 'vitest'

const ensureSession = vi.hoisted(() => vi.fn(async () => true))
vi.mock('@utils/ensure-session', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@utils/ensure-session')>()),
  ensureSession,
}))
import {
  buildWatchProgressPayload,
  createProgressTracker,
  saveWatchProgress,
  WATCH_PROGRESS_ENDPOINT,
  WATCH_PROGRESS_INTERVAL_MS,
} from '@player/engines/episode/progress'

describe('buildWatchProgressPayload', () => {
  it('builds a payload matching putWatchProgressRequestSchema', () => {
    expect(
      buildWatchProgressPayload({
        malId: 16498,
        episodeId: 42,
        episodeNumber: 3,
        currentTime: 123.9,
        duration: 1440.4,
      })
    ).toEqual({
      animeId: 16498,
      episodeId: 42,
      episodeNumber: 3,
      progressSeconds: 123,
      durationSeconds: 1440,
    })
  })

  it('returns null when episodeId is missing or non-positive', () => {
    expect(
      buildWatchProgressPayload({
        malId: 16498,
        episodeId: undefined,
        episodeNumber: 3,
        currentTime: 50,
        duration: 1440,
      })
    ).toBeNull()
    expect(
      buildWatchProgressPayload({
        malId: 16498,
        episodeId: 0,
        episodeNumber: 3,
        currentTime: 50,
        duration: 1440,
      })
    ).toBeNull()
  })

  it('omits durationSeconds when duration is NaN or zero', () => {
    expect(
      buildWatchProgressPayload({
        malId: 16498,
        episodeId: 42,
        episodeNumber: 1,
        currentTime: 10,
        duration: Number.NaN,
      })
    ).toEqual({
      animeId: 16498,
      episodeId: 42,
      episodeNumber: 1,
      progressSeconds: 10,
    })
  })
})

describe('saveWatchProgress', () => {
  it('sends PUT /api/user/watch-progress with JSON body and same-origin credentials', async () => {
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))
    const payload = {
      animeId: 16498,
      episodeId: 42,
      episodeNumber: 1,
      progressSeconds: 90,
      durationSeconds: 1440,
    }

    const result = await saveWatchProgress(payload, fetchMock)

    expect(result).toEqual({ ok: true, status: 200, ignored: false })
    expect(fetchMock).toHaveBeenCalledWith(WATCH_PROGRESS_ENDPOINT, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(payload),
    })
  })

  it('silently ignores 401 and 403 responses for anonymous viewers', async () => {
    const fetch401 = vi.fn(async () => new Response('', { status: 401 }))
    const fetch403 = vi.fn(async () => new Response('', { status: 403 }))
    const payload = {
      animeId: 16498,
      episodeId: 42,
      episodeNumber: 1,
      progressSeconds: 15,
    }

    await expect(saveWatchProgress(payload, fetch401)).resolves.toEqual({
      ok: false,
      status: 401,
      ignored: true,
    })
    await expect(saveWatchProgress(payload, fetch403)).resolves.toEqual({
      ok: false,
      status: 403,
      ignored: true,
    })
  })

  it('swallows network rejections without throwing', async () => {
    const fetchFail = vi.fn(async () => {
      throw new Error('offline')
    })

    await expect(
      saveWatchProgress(
        { animeId: 1, episodeId: 2, episodeNumber: 1, progressSeconds: 5 },
        fetchFail
      )
    ).resolves.toEqual({ ok: false, status: null, ignored: true })
  })
})

describe('createProgressTracker', () => {
  it('throttles timeupdate saves by interval and flushes immediately on pause and ended', async () => {
    let clock = 0
    const fetchMock = vi.fn(async () => new Response('{}', { status: 200 }))

    const tracker = createProgressTracker({
      malId: 16498,
      episodeId: 42,
      episodeNumber: 5,
      intervalMs: WATCH_PROGRESS_INTERVAL_MS,
      now: () => clock,
      fetchImpl: fetchMock,
    })

    // First timeupdate at t=0 triggers save
    await tracker.onTimeUpdate(10, 1440)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // Within 15s throttle window -> skipped
    clock = 10_000
    await tracker.onTimeUpdate(20, 1440)
    expect(fetchMock).toHaveBeenCalledTimes(1)

    // After 15s throttle window -> saved
    clock = 16_000
    await tracker.onTimeUpdate(26, 1440)
    expect(fetchMock).toHaveBeenCalledTimes(2)

    // Pause flushes immediately even inside throttle window
    clock = 18_000
    await tracker.onPause(28, 1440)
    expect(fetchMock).toHaveBeenCalledTimes(3)

    // Ended flushes immediately with full progress
    clock = 19_000
    await tracker.onEnded(1440, 1440)
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('stops sending after the first 401/403 so anonymous viewers do not spam the endpoint', async () => {
    let clock = 0
    const fetch401 = vi.fn(async () => new Response('', { status: 401 }))
    const tracker = createProgressTracker({
      malId: 16498,
      episodeId: 42,
      episodeNumber: 5,
      now: () => clock,
      fetchImpl: fetch401,
    })

    await tracker.onTimeUpdate(10, 1440)
    clock = 16_000
    await tracker.onTimeUpdate(26, 1440)
    await tracker.onPause(28, 1440)
    await tracker.onEnded(1440, 1440)

    expect(fetch401).toHaveBeenCalledTimes(1)
  })

  it('keeps retrying after a network failure (offline is not a rejection)', async () => {
    let clock = 0
    const fetchFail = vi.fn(async () => {
      throw new Error('offline')
    })
    const tracker = createProgressTracker({
      malId: 16498,
      episodeId: 42,
      episodeNumber: 5,
      now: () => clock,
      fetchImpl: fetchFail,
    })

    await tracker.onTimeUpdate(10, 1440)
    clock = 16_000
    await tracker.onTimeUpdate(26, 1440)

    expect(fetchFail).toHaveBeenCalledTimes(2)
  })
})

describe('createProgressTracker settings', () => {
  const sent = async (options: object) => {
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}'))
    const tracker = createProgressTracker({
      malId: 1,
      episodeId: 2,
      episodeNumber: 3,
      fetchImpl,
      ...options,
    })
    await tracker.onPause(10, 100)
    return JSON.parse(String(fetchImpl.mock.calls[0]?.[1]?.body))
  }

  it('sends the two chosen settings', async () => {
    const body = await sent({
      readSettings: () => ({ moveInList: true, completionThreshold: 0.8 }),
    })
    expect(body).toMatchObject({ moveInList: true, completionThreshold: 0.8 })
  })

  it('sends neither when nothing was chosen', async () => {
    const body = await sent({ readSettings: () => ({}) })
    expect(body).not.toHaveProperty('moveInList')
    expect(body).not.toHaveProperty('completionThreshold')
  })
})

describe('createProgressTracker lazy session', () => {
  it('ensures a session before the first server write', async () => {
    ensureSession.mockClear()
    const order: string[] = []
    ensureSession.mockImplementationOnce(async () => {
      order.push('ensure')
      return true
    })
    const fetchImpl = vi.fn(async () => {
      order.push('put')
      return new Response('{}')
    })
    const tracker = createProgressTracker({
      malId: 1,
      episodeId: 2,
      episodeNumber: 3,
      fetchImpl,
    })
    await tracker.onPause(10, 100)
    expect(order).toEqual(['ensure', 'put'])
  })

  it('skips the write, softly, when no session could be created', async () => {
    ensureSession.mockResolvedValueOnce(false)
    const fetchImpl = vi.fn(async () => new Response('{}'))
    const tracker = createProgressTracker({
      malId: 1,
      episodeId: 2,
      episodeNumber: 3,
      fetchImpl,
    })
    await expect(tracker.onPause(10, 100)).resolves.toBeUndefined()
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
