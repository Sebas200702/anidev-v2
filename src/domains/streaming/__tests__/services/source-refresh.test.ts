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
  setEpisodePlayback,
  getCachedEpisodePlayback,
} = vi.hoisted(() => ({
  requestEpisodeResolve: vi.fn(),
  markPlaybackPending: vi.fn(),
  clearPlaybackPending: vi.fn(),
  claimRefreshCooldown: vi.fn(),
  setEpisodePlayback: vi.fn(),
  getCachedEpisodePlayback: vi.fn(),
}))
vi.mock('@streaming/cache/episode-playback', () => ({
  setEpisodePlayback,
  getCachedEpisodePlayback,
}))
vi.mock('@streaming/services/provider-client', () => ({
  providerClient: { requestEpisodeResolve },
}))
vi.mock('@streaming/cache/source-refresh-state', () => ({
  markPlaybackPending,
  clearPlaybackPending,
  claimRefreshCooldown,
  isPlaybackPending: vi.fn(),
}))

const { sourceRefresher, resetSourceRefresher, isPlaybackPending } =
  await import('@streaming/services/source-refresh')

const target = { malId: 5114, episodeNumber: 7, episodeId: 42 }

type ResolveResult = {
  resolved: boolean
  complete: boolean
  sources: unknown[]
  subtitles: unknown[]
}
const done = (resolved: boolean, complete = true): ResolveResult => ({
  resolved,
  complete,
  sources: [],
  subtitles: [],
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
  setEpisodePlayback.mockReset()
  getCachedEpisodePlayback.mockReset()
  getCachedEpisodePlayback.mockResolvedValue(undefined)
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
      mode: 'first',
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

describe('sourceRefresher.startInBackground', () => {
  it('returns true without waiting for the resolve when the cooldown is claimed', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)

    await expect(sourceRefresher.startInBackground(target)).resolves.toBe(true)
    expect(claimRefreshCooldown).toHaveBeenCalledWith(42)
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
    pending.resolve(done(true))
  })

  it('returns false and starts nothing while the cooldown blocks', async () => {
    claimRefreshCooldown.mockResolvedValue(false)

    await expect(sourceRefresher.startInBackground(target)).resolves.toBe(false)
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('joins an in-flight refresh without touching the cooldown', async () => {
    const pending = deferred()
    requestEpisodeResolve.mockReturnValue(pending.promise)
    const lazy = sourceRefresher.refresh(target)

    await expect(sourceRefresher.startInBackground(target)).resolves.toBe(true)
    expect(claimRefreshCooldown).not.toHaveBeenCalled()
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
    pending.resolve(done(true))
    await lazy
  })

  it('swallows a failing resolve', async () => {
    requestEpisodeResolve.mockRejectedValue(new Error('down'))

    await expect(sourceRefresher.startInBackground(target)).resolves.toBe(true)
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

describe('refresh stores the resolved playback', () => {
  it('writes the sources of the answer into the cache', async () => {
    requestEpisodeResolve.mockResolvedValue({
      resolved: true,
      complete: true,
      sources: [
        {
          provider: 'sun',
          serverName: null,
          audio: 'sub',
          format: 'hls',
          quality: null,
          src: 'sealed',
          headers: null,
          priority: 10,
          audioLanguage: 'ja',
          hardsubLanguage: null,
        },
      ],
      subtitles: [],
    })
    await sourceRefresher.refresh(target)
    expect(setEpisodePlayback).toHaveBeenCalledTimes(1)
    const stored = setEpisodePlayback.mock.calls[0]?.[0]
    expect(stored).toMatchObject({
      episodeId: 42,
      malId: 5114,
      episodeNumber: 7,
      complete: true,
    })
    expect(stored.sources.map((s: { ref: string }) => s.ref)).toEqual([
      '42.sun.sub',
    ])
  })

  it('does not fail the refresh when the cache write throws', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))
    setEpisodePlayback.mockRejectedValue(new Error('down'))
    await expect(sourceRefresher.refresh(target)).resolves.toBe(true)
  })
})

describe('poll (follow a resolve the scraper is still running)', () => {
  it('asks the scraper without forcing a refresh and caches the answer', async () => {
    requestEpisodeResolve.mockResolvedValue({
      ...done(true, false),
      sources: [
        {
          provider: 'bee',
          serverName: null,
          audio: 'sub',
          format: 'hls',
          quality: null,
          src: 'sealed',
          headers: null,
          priority: 20,
          audioLanguage: 'ja',
          hardsubLanguage: null,
        },
      ],
    })
    await sourceRefresher.poll(target)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: false,
      mode: 'first',
    })
    expect(setEpisodePlayback).toHaveBeenCalledTimes(1)
    expect(setEpisodePlayback.mock.calls[0]?.[0]).toMatchObject({
      episodeId: 42,
      complete: false,
    })
  })

  it('clears the pending flag once the scraper reports completion', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true, true))
    await sourceRefresher.poll(target)
    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('keeps the pending flag while providers are still running', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true, false))
    await sourceRefresher.poll(target)
    expect(clearPlaybackPending).not.toHaveBeenCalled()
    expect(markPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('joins a refresh already in flight instead of asking twice', async () => {
    const running = deferred()
    requestEpisodeResolve.mockReturnValue(running.promise)
    const refreshing = sourceRefresher.refresh(target)
    const polling = sourceRefresher.poll(target)
    running.resolve(done(true))
    await Promise.all([refreshing, polling])
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('does not touch the page-load cooldown', async () => {
    requestEpisodeResolve.mockResolvedValue(done(true))
    await sourceRefresher.poll(target)
    expect(claimRefreshCooldown).not.toHaveBeenCalled()
  })
})

describe('refreshIfStale (silent proactive refresh)', () => {
  const entryAged = (ageMs: number) => ({
    episodeId: 42,
    malId: 5114,
    episodeNumber: 7,
    complete: true,
    storedAt: Date.now() - ageMs,
    sources: [{ ref: '42.sun.sub' }],
    subtitles: [],
  })

  it('does nothing without a cached entry', async () => {
    expect(await sourceRefresher.refreshIfStale(target)).toBe(false)
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('leaves a fresh entry alone', async () => {
    getCachedEpisodePlayback.mockResolvedValue(entryAged(60_000))
    expect(await sourceRefresher.refreshIfStale(target)).toBe(false)
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('refreshes an entry older than the stale threshold, once per cooldown', async () => {
    getCachedEpisodePlayback.mockResolvedValue(entryAged(4 * 60 * 60_000))
    requestEpisodeResolve.mockResolvedValue(done(true))
    expect(await sourceRefresher.refreshIfStale(target)).toBe(true)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: true,
      mode: 'first',
    })
    expect(claimRefreshCooldown).toHaveBeenCalledWith(42)
  })

  it('skips the refresh when another instance holds the cooldown', async () => {
    getCachedEpisodePlayback.mockResolvedValue(entryAged(4 * 60 * 60_000))
    claimRefreshCooldown.mockResolvedValue(false)
    expect(await sourceRefresher.refreshIfStale(target)).toBe(false)
    expect(requestEpisodeResolve).not.toHaveBeenCalled()
  })

  it('never throws when the cache read fails', async () => {
    getCachedEpisodePlayback.mockRejectedValue(new Error('down'))
    await expect(sourceRefresher.refreshIfStale(target)).resolves.toBe(false)
  })
})

describe('a refresh follows the scraper until it completes', () => {
  const answer = (complete: boolean, provider: string) => ({
    resolved: true,
    complete,
    sources: [
      {
        provider,
        serverName: null,
        audio: 'sub',
        format: 'hls',
        quality: null,
        src: `sealed-${provider}`,
        headers: null,
        priority: 10,
        audioLanguage: 'ja',
        hardsubLanguage: null,
      },
    ],
    subtitles: [],
  })

  it('asks again without forcing and stores the complete answer, with nobody polling', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve
      .mockResolvedValueOnce(answer(false, 'sun'))
      .mockResolvedValueOnce(answer(true, 'bee'))

    await sourceRefresher.refresh(target)
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)

    await vi.advanceTimersByTimeAsync(3_000)

    expect(requestEpisodeResolve).toHaveBeenCalledTimes(2)
    expect(requestEpisodeResolve.mock.calls[1]?.[0]).toEqual({
      ...target,
      forceRefresh: false,
      mode: 'first',
    })
    expect(setEpisodePlayback).toHaveBeenCalledTimes(2)
    expect(setEpisodePlayback.mock.calls[1]?.[0]).toMatchObject({
      complete: true,
    })
    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
  })

  it('does not follow when the first answer is already complete', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockResolvedValue(answer(true, 'sun'))
    await sourceRefresher.refresh(target)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
  })

  it('gives up after a bounded number of attempts and clears the pending flag', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockResolvedValue(answer(false, 'sun'))
    await sourceRefresher.refresh(target)
    await vi.advanceTimersByTimeAsync(120_000)
    expect(requestEpisodeResolve.mock.calls.length).toBeLessThanOrEqual(9)
    expect(requestEpisodeResolve.mock.calls.length).toBeGreaterThan(2)
    expect(clearPlaybackPending).toHaveBeenCalledWith(42)
    const callsAfterGivingUp = requestEpisodeResolve.mock.calls.length
    await vi.advanceTimersByTimeAsync(120_000)
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(callsAfterGivingUp)
  })

  it('does not start a second follower for the same episode', async () => {
    vi.useFakeTimers()
    requestEpisodeResolve.mockResolvedValue(answer(false, 'sun'))
    await sourceRefresher.refresh(target)
    await vi.advanceTimersByTimeAsync(100)
    await sourceRefresher.refresh(target)
    await vi.advanceTimersByTimeAsync(2_500)
    const followUps = requestEpisodeResolve.mock.calls.filter(
      ([input]) => input.forceRefresh === false
    )
    expect(followUps.length).toBeLessThanOrEqual(1)
  })
})

describe('resolveAll (complete resolve for a ref that is not cached)', () => {
  const full = {
    resolved: true,
    complete: true,
    sources: [
      {
        provider: 'bee',
        serverName: null,
        audio: 'sub',
        format: 'hls',
        quality: null,
        src: 'sealed-bee',
        headers: null,
        priority: 50,
        audioLanguage: 'ja',
        hardsubLanguage: null,
      },
    ],
    subtitles: [],
  }

  it('asks for mode all without forcing and stores the complete entry', async () => {
    requestEpisodeResolve.mockResolvedValue(full)
    expect(await sourceRefresher.resolveAll(target)).toBe(true)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: false,
      mode: 'all',
    })
    expect(setEpisodePlayback.mock.calls[0]?.[0]).toMatchObject({
      complete: true,
    })
  })

  it('forces the scraper when asked to, for a link the upstream refused', async () => {
    requestEpisodeResolve.mockResolvedValue(full)
    await sourceRefresher.resolveAll(target, true)
    expect(requestEpisodeResolve).toHaveBeenCalledWith({
      ...target,
      forceRefresh: true,
      mode: 'all',
    })
  })

  it('waits for a first-mode refresh in flight and then asks for all', async () => {
    let finishFirst: (v: unknown) => void = () => {}
    requestEpisodeResolve
      .mockImplementationOnce(
        () =>
          new Promise((done) => {
            finishFirst = done
          })
      )
      .mockResolvedValueOnce(full)

    const first = sourceRefresher.refresh(target)
    const all = sourceRefresher.resolveAll(target)
    await Promise.resolve()
    expect(requestEpisodeResolve).toHaveBeenCalledTimes(1)
    finishFirst({ ...full, complete: false })
    await first
    expect(await all).toBe(true)
    expect(requestEpisodeResolve.mock.calls[1]?.[0]).toMatchObject({
      mode: 'all',
    })
  })
})
