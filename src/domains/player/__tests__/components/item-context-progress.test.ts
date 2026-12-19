import { afterEach, describe, expect, it, vi } from 'vitest'

const loadClientShellMock = vi.fn()

vi.mock('@utils/client-session', () => ({
  loadClientShell: () => loadClientShellMock(),
}))

const { computeProgressPercent, hydrateEpisodeProgress, resetProgressCache } =
  await import('@player/components/item-context/progress-script')

const signedInShell = {
  user: {
    id: 'user-1',
    name: 'Spike',
    email: 'spike@bebop.space',
    avatar: null,
    canVerifyEmail: false,
  },
  appearance: { themeCss: '', themeMode: 'dark' as const },
}

const createProgressBar = (malId: string, episodeId: string) => {
  const fill = { style: { width: '0%' } }
  const bar = {
    isConnected: true,
    hidden: true,
    dataset: { malId, episodeId },
    querySelector: (sel: string) =>
      sel === '[data-episode-progress-fill]' ? fill : null,
  } as unknown as HTMLElement
  return { bar, fill }
}

const okJson = (body: unknown) =>
  ({
    ok: true,
    status: 200,
    json: async () => body,
  }) as Response

afterEach(() => {
  loadClientShellMock.mockReset()
  resetProgressCache()
  vi.useRealTimers()
})

describe('computeProgressPercent', () => {
  it('computes rounded percentages and clamps to 0–100', () => {
    expect(computeProgressPercent(600, 1200)).toBe(50)
    expect(computeProgressPercent(1500, 1200)).toBe(100)
    expect(computeProgressPercent(-10, 1200)).toBe(0)
  })

  it('returns null when duration is missing or non-positive', () => {
    expect(computeProgressPercent(100, null)).toBeNull()
    expect(computeProgressPercent(100, undefined)).toBeNull()
    expect(computeProgressPercent(100, 0)).toBeNull()
    expect(computeProgressPercent(100, -5)).toBeNull()
  })
})

describe('hydrateEpisodeProgress', () => {
  it('skips fetching for anonymous visitors', async () => {
    loadClientShellMock.mockResolvedValue(null)
    const fetcher = vi.fn()
    const { bar, fill } = createProgressBar('1', '42')

    await hydrateEpisodeProgress([bar], () => false, fetcher)

    expect(fetcher).not.toHaveBeenCalled()
    expect(bar.hidden).toBe(true)
    expect(fill.style.width).toBe('0%')
  })

  it('sets width and unhides the bar for a watched episode', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockResolvedValue(
      okJson({
        data: [
          { episodeId: 42, progressSeconds: 720, durationSeconds: 1440 },
          { episodeId: 43, progressSeconds: 100, durationSeconds: 1440 },
        ],
        status: 200,
      })
    )
    const { bar, fill } = createProgressBar('1', '42')

    await hydrateEpisodeProgress([bar], () => false, fetcher)

    expect(fetcher).toHaveBeenCalledWith('/api/user/watch-progress?animeId=1', {
      credentials: 'same-origin',
    })
    expect(fill.style.width).toBe('50%')
    expect(bar.hidden).toBe(false)
  })

  it('keeps the bar hidden when the episode has no progress row', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockResolvedValue(okJson({ data: [], status: 200 }))
    const { bar, fill } = createProgressBar('1', '42')

    await hydrateEpisodeProgress([bar], () => false, fetcher)

    expect(bar.hidden).toBe(true)
    expect(fill.style.width).toBe('0%')
  })

  it('aborts without mutating the bar when cancelled', async () => {
    let cancelled = false
    loadClientShellMock.mockImplementation(async () => {
      cancelled = true
      return signedInShell
    })
    const fetcher = vi.fn()
    const { bar } = createProgressBar('1', '42')

    await hydrateEpisodeProgress([bar], () => cancelled, fetcher)

    expect(fetcher).not.toHaveBeenCalled()
    expect(bar.hidden).toBe(true)
  })

  it('leaves the bar hidden when the API request fails', async () => {
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockRejectedValue(new Error('offline'))
    const { bar } = createProgressBar('1', '42')

    await hydrateEpisodeProgress([bar], () => false, fetcher)

    expect(bar.hidden).toBe(true)
  })

  it('caches watch progress per animeId for 60s across episode navigations', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(1_700_000_000_000)
    loadClientShellMock.mockResolvedValue(signedInShell)
    const fetcher = vi.fn().mockResolvedValue(
      okJson({
        data: [
          { episodeId: 42, progressSeconds: 720, durationSeconds: 1440 },
          { episodeId: 43, progressSeconds: 360, durationSeconds: 1440 },
        ],
        status: 200,
      })
    )

    const first = createProgressBar('1', '42')
    await hydrateEpisodeProgress([first.bar], () => false, fetcher)
    expect(first.fill.style.width).toBe('50%')
    expect(fetcher).toHaveBeenCalledTimes(1)

    // Navigating to episode 43 of the same anime hits the in-memory Map cache.
    const second = createProgressBar('1', '43')
    await hydrateEpisodeProgress([second.bar], () => false, fetcher)
    expect(second.fill.style.width).toBe('25%')
    expect(second.bar.hidden).toBe(false)
    expect(fetcher).toHaveBeenCalledTimes(1)

    // After 60s TTL expires, it refetches.
    vi.advanceTimersByTime(60_001)
    const third = createProgressBar('1', '42')
    await hydrateEpisodeProgress([third.bar], () => false, fetcher)
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})
