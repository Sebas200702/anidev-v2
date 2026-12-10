/**
 * Unit tests for the episode source refresher (always-on refresh).
 *
 * @module domains/streaming/__tests__/services/source-refresh
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const requestEpisodeResolve = vi.hoisted(() => vi.fn())
vi.mock('../../services/provider-client', () => ({
  providerClient: { requestEpisodeResolve },
}))

const { sourceRefresher, resetSourceRefresher } = await import(
  '../../services/source-refresh'
)

const target = { malId: 5114, episodeNumber: 7, episodeId: 42 }

const deferred = () => {
  let resolve: (value: boolean) => void = () => {}
  const promise = new Promise<boolean>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

beforeEach(() => {
  requestEpisodeResolve.mockReset()
  resetSourceRefresher()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('sourceRefresher.refresh', () => {
  it('forces a provider refresh for the episode', async () => {
    requestEpisodeResolve.mockResolvedValue(true)

    await expect(sourceRefresher.refresh(target)).resolves.toBe(true)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: true,
    })
  })

  it('refreshes on every call once the previous one settled', async () => {
    requestEpisodeResolve.mockResolvedValue(true)

    await sourceRefresher.refresh(target)
    await sourceRefresher.refresh(target)

    expect(requestEpisodeResolve).toHaveBeenCalledTimes(2)
  })

  it('coalesces concurrent refreshes of one episode', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)

    const first = sourceRefresher.refresh(target)
    const second = sourceRefresher.refresh(target)
    pending.resolve(true)

    await expect(Promise.all([first, second])).resolves.toEqual([true, true])
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('resolves false when the provider service fails', async () => {
    requestEpisodeResolve.mockResolvedValue(false)
    await expect(sourceRefresher.refresh(target)).resolves.toBe(false)
  })
})

describe('sourceRefresher.waitForPending', () => {
  it('resolves at once when nothing is in flight', async () => {
    await expect(sourceRefresher.waitForPending(42)).resolves.toBeUndefined()
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('waits for the in-flight refresh of the episode', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)
    void sourceRefresher.refresh(target)

    let settled = false
    const waiting = sourceRefresher.waitForPending(42).then(() => {
      settled = true
    })
    await Promise.resolve()
    expect(settled).toBe(false)

    pending.resolve(true)
    await waiting
    expect(settled).toBe(true)
  })

  it('stops waiting after the bound so a silent service never blocks', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockReturnValue(new Promise(() => {}))
    void sourceRefresher.refresh(target)

    const waiting = sourceRefresher.waitForPending(42, 1000)
    await vi.advanceTimersByTimeAsync(1000)

    await expect(waiting).resolves.toBeUndefined()
  })
})

describe('sourceRefresher.wasRefreshedRecently', () => {
  it('is false before any attempt', () => {
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(false)
  })

  it('is true right after an attempt, even a failed one', async () => {
    requestEpisodeResolve.mockResolvedValue(false)
    await sourceRefresher.refresh(target)
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(true)
  })

  it('expires after the cooldown', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockResolvedValue(true)
    await sourceRefresher.refresh(target)

    vi.advanceTimersByTime(60_001)
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(false)
  })
})
