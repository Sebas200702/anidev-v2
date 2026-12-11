/**
 * Unit tests for the episode source refresher (always-on refresh).
 *
 * @module domains/streaming/__tests__/services/source-refresh
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const {
  requestEpisodeResolve,
  markPlaybackPending,
  clearPlaybackPending,
  claimRefreshCooldown,
} = vi.hoisted(() => ({
  requestEpisodeResolve: vi.fn(),
  markPlaybackPending: vi.fn(),
  clearPlaybackPending: vi.fn(),
  claimRefreshCooldown: vi.fn(),
}))
vi.mock('../../services/provider-client', () => ({
  providerClient: { requestEpisodeResolve },
}))
vi.mock('../../cache/source-refresh-state', () => ({
  markPlaybackPending,
  clearPlaybackPending,
  claimRefreshCooldown,
  isPlaybackPending: vi.fn(),
}))

const { sourceRefresher, resetSourceRefresher, isPlaybackPending } =
  await import('../../services/source-refresh')

const target = { malId: 5114, episodeNumber: 7, episodeId: 42 }

type ResolveResult = { resolved: boolean; complete: boolean }
const done = (resolved: boolean, complete = true): ResolveResult => ({
  resolved,
  complete,
})

const deferred = () => {
  let resolve: (value: ResolveResult) => void = () => {}
  const promise = new Promise<ResolveResult>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}

beforeEach(() => {
  requestEpisodeResolve.mockReset()
  markPlaybackPending.mockReset()
  clearPlaybackPending.mockReset()
  claimRefreshCooldown.mockReset()
  claimRefreshCooldown.mockResolvedValue(done(true))
  resetSourceRefresher()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('sourceRefresher.refresh', () => {
  it('forces a provider refresh for the episode', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))

    await expect(sourceRefresher.refresh(target)).resolves.toBe(true)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: true,
    })
  })

  it('refreshes on every call once the previous one settled', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))

    await sourceRefresher.refresh(target)
    await sourceRefresher.refresh(target)

    expect(requestEpisodeResolve).toHaveBeenCalledTimes(2)
  })

  it('coalesces concurrent refreshes of one episode', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)

    const first = sourceRefresher.refresh(target)
    const second = sourceRefresher.refresh(target)
    pending.resolve(done(true))

    await expect(Promise.all([first, second])).resolves.toEqual([true, true])
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('resolves false when the provider service fails', async () => {
    requestEpisodeResolve.mockResolvedValue(done(false))
    await expect(sourceRefresher.refresh(target)).resolves.toBe(false)
  })
})

describe('sourceRefresher pending flag', () => {
  it('marks pending when the refresh starts, before the scraper answers', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)

    const refresh = sourceRefresher.refresh(target)
    await Promise.resolve()
    expect(markPlaybackPending).toHaveBeenCalledWith(42)
    expect(clearPlaybackPending).not.toHaveBeenCalled()

    pending.resolve(done(true))
    await refresh
  })

  it('clears the flag once the resolve completes', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)

    const refresh = sourceRefresher.refresh(target)
    pending.resolve(done(true))
    await expect(refresh).resolves.toBe(true)

    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('keeps the flag (re-marks) when the resolve is incomplete', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true, false))

    await expect(sourceRefresher.refresh(target)).resolves.toBe(true)
    expect(markPlaybackPending).toHaveBeenCalledTimes(2)
    expect(clearPlaybackPending).not.toHaveBeenCalled()
  })

  it('clears the flag when nothing resolved but the resolve completed', async () => {
    requestEpisodeResolve.mockResolvedValue(done(false))

    await sourceRefresher.refresh(target)
    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('clears the flag and resolves false when the request rejects', async () => {
    requestEpisodeResolve.mockRejectedValue(new Error('boom'))

    await expect(sourceRefresher.refresh(target)).resolves.toBe(false)
    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('re-exports isPlaybackPending from the cache unit', () => {
    expect(typeof isPlaybackPending).toBe('function')
  })
})

describe('sourceRefresher.refreshInBackground', () => {
  it('refreshes when the cooldown is claimed', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))

    await expect(sourceRefresher.refreshInBackground(target)).resolves.toBe(
      true
    )
    expect(claimRefreshCooldown).toHaveBeenCalledWith(42)
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('skips the provider call while the cooldown key exists', async () => {
    claimRefreshCooldown.mockResolvedValue(false)

    await expect(sourceRefresher.refreshInBackground(target)).resolves.toBe(
      false
    )
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('does not consult the cooldown for an in-flight refresh', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)
    const lazy = sourceRefresher.refresh(target)

    const background = sourceRefresher.refreshInBackground(target)
    pending.resolve(done(true))

    await expect(Promise.all([lazy, background])).resolves.toEqual([true, true])
    expect(claimRefreshCooldown).not.toHaveBeenCalled()
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('refresh() bypasses the cooldown', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))

    await sourceRefresher.refresh(target)
    expect(claimRefreshCooldown).not.toHaveBeenCalled()
  })
})

describe('sourceRefresher.waitForPending', () => {
  it('resolves at once when nothing is in flight', async () => {
    await expect(sourceRefresher.waitForPending(42)).resolves.toBe(false)
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('waits for the in-flight refresh of the episode', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)
    void sourceRefresher.refresh(target)

    let settled = false
    const waiting = sourceRefresher.waitForPending(42).then((waited) => {
      settled = waited
    })
    await Promise.resolve()
    expect(settled).toBe(false)

    pending.resolve(done(true))
    await waiting
    expect(settled).toBe(true)
  })

  it('stops waiting after the bound so a silent service never blocks', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockReturnValue(new Promise(() => {}))
    void sourceRefresher.refresh(target)

    const waiting = sourceRefresher.waitForPending(42, 1000)
    await vi.advanceTimersByTimeAsync(1000)

    await expect(waiting).resolves.toBe(true)
  })
})

describe('sourceRefresher.wasRefreshedRecently', () => {
  it('is false before any attempt', () => {
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(false)
  })

  it('is true right after an attempt, even a failed one', async () => {
    requestEpisodeResolve.mockResolvedValue(done(false))
    await sourceRefresher.refresh(target)
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(true)
  })

  it('expires after the cooldown', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockResolvedValue(done(true))
    await sourceRefresher.refresh(target)

    vi.advanceTimersByTime(60_001)
    expect(sourceRefresher.wasRefreshedRecently(42)).toBe(false)
  })
})
